"""
AdaptIA — backend de cadastro, gamificação e ranking.
Flask + PostgreSQL (psycopg2) + bcrypt.

Como funciona:
  $ pip install -r requirements.txt
  $ python server.py            # → http://localhost:5000

Sem DATABASE_URL configurada, o servidor usa um PostgreSQL embutido
(pacote `pgserver`) criado em ./pgdata — zero configuração para testar.
Em produção, defina DATABASE_URL (Neon, Supabase, Render, RDS...):
  $ DATABASE_URL=postgres://usuario:senha@host:5432/adaptia python server.py
"""
import os
import re
import json
import atexit
import secrets
from datetime import datetime, timezone
from pathlib import Path

from flask import Flask, request, jsonify, send_file, redirect
import bcrypt
import psycopg2
from psycopg2.extras import Json as PgJson

# ------------------------------------------------------------------ config
BASE_DIR = Path(__file__).resolve().parent
HTML_PATH = BASE_DIR.parent / "adaptia.html"     # plataforma (rota /app)
LOGIN_PATH = BASE_DIR.parent / "login.html"      # página de login (rota /)
SCHEMA_PATH = BASE_DIR / "schema.sql"
DATA_DIR = BASE_DIR / "pgdata"          # PostgreSQL embutido (fallback)
PORT = int(os.environ.get("PORT", "5000"))

app = Flask(__name__)


def get_pg_uri() -> str:
    """DATABASE_URL externa ou PostgreSQL embutido (pgserver)."""
    ext = os.environ.get("DATABASE_URL")
    if ext:
        return ext
    import pgserver  # só no modo embutido
    db = pgserver.get_server(str(DATA_DIR))
    return db.get_uri()

_conn = None
_ctx = {}
PG_URI = get_pg_uri()

def db():
    """Conexão com reconexão automática caso o Neon encerre por inatividade."""
    conn = _ctx.get("conn")
    if conn is None or conn.closed != 0:
        _ctx["conn"] = psycopg2.connect(PG_URI)
        return _ctx["conn"]

    try:
        # Testa se o Neon não derrubou o socket silenciosamente
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
    except psycopg2.Error:
        try:
            conn.close()
        except Exception:
            pass
        _ctx["conn"] = psycopg2.connect(PG_URI)

    return _ctx["conn"]

def _close():
    try:
        _ctx["conn"].close()
    except Exception:
        pass


# ------------------------------------------------------------------ helpers
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

def jresp(data, status=200):
    return jsonify(data), status


def auth_user():
    """Retorna (user_row, None) ou (None, resposta_de_erro)."""
    hdr = request.headers.get("Authorization", "")
    token = hdr[7:].strip() if hdr.startswith("Bearer ") else ""
    if not token:
        return None, jresp({"error": "não autenticado"}, 401)
    with db().cursor() as cur:
        cur.execute(
            "SELECT u.id, u.name, u.email, u.avatar, u.created_at "
            "FROM auth_tokens t JOIN users u ON u.id=t.user_id WHERE t.token=%s",
            (token,))
        row = cur.fetchone()
    if not row:
        return None, jresp({"error": "sessão inválida"}, 401)
    return {
        "id": row[0], "name": row[1], "email": row[2],
        "avatar": row[3],
        "created_at": row[4].astimezone(timezone.utc).isoformat(),
    }, None


def state_columns(state: dict):
    """Extrai colunas de ranking do estado do cliente."""
    xp = int(state.get("xp", 0) or 0)
    level = int(state.get("level", 1) or 1)
    streak = int((state.get("streak") or {}).get("count", 0) or 0)
    g = state.get("global") or {}
    return {
        "xp": xp, "level": level, "streak": streak,
        "questions": int(g.get("questions", 0) or 0),
        "correct": int(g.get("correct", 0) or 0),
    }


# ------------------------------------------------------------------ rotas
@app.get("/")
def index():
    """Quem abre o link cai direto na página de login."""
    return send_file(LOGIN_PATH)


@app.get("/app")
def app_page():
    """A plataforma em si (o próprio front redireciona para / se não houver conta)."""
    return send_file(HTML_PATH)


@app.get("/adaptia.html")
def legacy_html():
    return redirect("/app")


@app.get("/api/ping")
def ping():
    return jresp({"ok": True, "name": "adaptia", "time": datetime.now(timezone.utc).isoformat()})


@app.post("/api/register")
def register():
    b = request.get_json(force=True, silent=True) or {}
    name = str(b.get("name", "")).strip()
    email = str(b.get("email", "")).strip().lower()
    password = str(b.get("password", "") or "")
    avatar = str(b.get("avatar", "🦊") or "🦊")

    if not (2 <= len(name) <= 40):
        return jresp({"error": "O nome deve ter entre 2 e 40 caracteres."}, 400)
    if not EMAIL_RE.match(email):
        return jresp({"error": "E-mail inválido."}, 400)
    if len(password) < 6:
        return jresp({"error": "A senha deve ter pelo menos 6 caracteres."}, 400)
    if len(avatar) > 8:
        return jresp({"error": "Avatar inválido."}, 400)

    pw_hash = bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()
    token = secrets.token_hex(32)
    try:
        with db().cursor() as cur:
            cur.execute(
                "INSERT INTO users (name, email, password_hash, avatar) "
                "VALUES (%s,%s,%s,%s) RETURNING id, created_at",
                (name, email, pw_hash, avatar))
            uid, created = cur.fetchone()
            cur.execute("INSERT INTO auth_tokens (token, user_id) VALUES (%s,%s)",
                        (token, uid))
        db().commit()
    except psycopg2.errors.UniqueViolation:
        db().rollback()
        return jresp({"error": "Este e-mail já está cadastrado. Tente entrar."}, 409)

    return jresp({"token": token, "user": {
        "name": name, "email": email, "avatar": avatar,
        "created_at": created.astimezone(timezone.utc).isoformat()}})


@app.post("/api/login")
def login():
    b = request.get_json(force=True, silent=True) or {}
    email = str(b.get("email", "")).strip().lower()
    password = str(b.get("password", "") or "")

    with db().cursor() as cur:
        cur.execute("SELECT id, name, password_hash, avatar, created_at "
                    "FROM users WHERE LOWER(email)=%s", (email,))
        row = cur.fetchone()
    if not row or not bcrypt.checkpw(password.encode(), row[2].encode()):
        return jresp({"error": "E-mail ou senha incorretos."}, 401)

    token = secrets.token_hex(32)
    with db().cursor() as cur:
        cur.execute("INSERT INTO auth_tokens (token, user_id) VALUES (%s,%s)",
                    (token, row[0]))
    db().commit()
    return jresp({"token": token, "user": {
        "name": row[1], "email": email, "avatar": row[3],
        "created_at": row[4].astimezone(timezone.utc).isoformat()}})


@app.post("/api/logout")
def logout():
    user, err = auth_user()
    if err:
        return err
    hdr = request.headers.get("Authorization", "")
    token = hdr[7:].strip()
    with db().cursor() as cur:
        cur.execute("DELETE FROM auth_tokens WHERE token=%s", (token,))
    db().commit()
    return jresp({"ok": True})


@app.get("/api/me")
def me():
    user, err = auth_user()
    if err:
        return err
    return jresp({"user": user})


@app.patch("/api/profile")
def patch_profile():
    user, err = auth_user()
    if err:
        return err
    b = request.get_json(force=True, silent=True) or {}
    name = str(b.get("name", "")).strip()
    avatar = str(b.get("avatar", "")).strip()
    if not (2 <= len(name) <= 40):
        return jresp({"error": "O nome deve ter entre 2 e 40 caracteres."}, 400)
    if not (1 <= len(avatar) <= 8):
        return jresp({"error": "Avatar inválido."}, 400)
    with db().cursor() as cur:
        cur.execute("UPDATE users SET name=%s, avatar=%s WHERE id=%s",
                    (name, avatar, user["id"]))
    db().commit()
    user.update(name=name, avatar=avatar)
    return jresp({"ok": True, "user": user})


@app.get("/api/state")
def get_state():
    user, err = auth_user()
    if err:
        return err
    with db().cursor() as cur:
        cur.execute("SELECT state FROM user_states WHERE user_id=%s", (user["id"],))
        row = cur.fetchone()
    return jresp({"state": row[0] if row else None,
                  "user": {"name": user["name"], "avatar": user["avatar"]}})


@app.put("/api/state")
def put_state():
    user, err = auth_user()
    if err:
        return err
    b = request.get_json(force=True, silent=True) or {}
    state = b.get("state")
    if not isinstance(state, dict):
        return jresp({"error": "estado inválido"}, 400)
    # não aceita payload gigante (> 2 MB) — proteção simples
    if len(json.dumps(state)) > 2_000_000:
        return jresp({"error": "estado grande demais"}, 413)
    cols = state_columns(state)
    with db().cursor() as cur:
        cur.execute(
            "INSERT INTO user_states (user_id, state, xp, level, streak, questions, correct, updated_at) "
            "VALUES (%s,%s,%s,%s,%s,%s,%s,now()) "
            "ON CONFLICT (user_id) DO UPDATE SET "
            "state=EXCLUDED.state, xp=EXCLUDED.xp, level=EXCLUDED.level, "
            "streak=EXCLUDED.streak, questions=EXCLUDED.questions, "
            "correct=EXCLUDED.correct, updated_at=now()",
            (user["id"], PgJson(state), cols["xp"], cols["level"],
             cols["streak"], cols["questions"], cols["correct"]))
    db().commit()
    return jresp({"ok": True, **cols})


@app.get("/api/ranking")
def ranking():
    user, _err = auth_user()  # opcional: sem token não marca "você"
    with db().cursor() as cur:
        cur.execute(
            "SELECT u.name, u.avatar, s.xp, s.level, s.streak, s.questions, s.correct, s.updated_at "
            "FROM user_states s JOIN users u ON u.id=s.user_id "
            "ORDER BY s.xp DESC, s.questions DESC LIMIT 50")
        rows = cur.fetchall()
        cur.execute("SELECT COUNT(*) FROM user_states")
        total = cur.fetchone()[0]
    rk = []
    for i, (name, avatar, xp, level, streak, questions, correct, updated) in enumerate(rows, 1):
        rk.append({
            "pos": i, "name": name, "avatar": avatar, "xp": xp,
            "level": level, "streak": streak, "questions": questions,
            "accuracy": round(100 * correct / questions) if questions else 0,
        })
    me_pos = None
    if user:
        with db().cursor() as cur:
            cur.execute(
                "SELECT 1 + COUNT(*) FROM user_states s WHERE s.xp > ("
                " SELECT xp FROM user_states WHERE user_id=%s)",
                (user["id"],))
            found = cur.fetchone()
            me_pos = found[0] if found else None
    return jresp({"ranking": rk, "total": total, "me_pos": me_pos,
                  "me_name": user["name"] if user else None})


# ------------------------------------------------------------------ go!
if __name__ == "__main__":
    print(f"\n  AdaptIA server → http://0.0.0.0:{PORT}")
    print(f"  PostgreSQL: {'externo (DATABASE_URL)' if os.environ.get('DATABASE_URL') else 'embutido (./pgdata)'}")
    print("  Compartilhe com outras pessoas da sua rede: http://SEU_IP:" + str(PORT) + "\n")
    app.run(host="0.0.0.0", port=PORT, debug=False)
