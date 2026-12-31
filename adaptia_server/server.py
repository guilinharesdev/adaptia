"""
NEON — backend de cadastro, gamificação e ranking.
Flask + PostgreSQL (psycopg2) + bcrypt.

Como funciona:
  $ pip install -r requirements.txt
  $ python -m flask --app server init-db
  $ python server.py            # → http://localhost:5000

Sem DATABASE_URL configurada, o servidor usa um PostgreSQL embutido
(pacote opcional `pgserver`) criado em ./pgdata — zero configuração para testar.
Em produção, defina DATABASE_URL (Neon, Supabase, Render, RDS...):
  $ DATABASE_URL=postgres://usuario:senha@host:5432/neon_education python server.py
"""
import os
import re
import json
import hashlib
import secrets
from datetime import date, datetime, timezone
from pathlib import Path
from uuid import UUID
from urllib.request import Request, urlopen
from urllib.parse import urlsplit

from flask import Flask, abort, g, request, jsonify, send_from_directory, redirect
import bcrypt
import click
import psycopg2
from psycopg2.extras import Json as PgJson
from werkzeug.middleware.proxy_fix import ProxyFix

if __package__:
    from .competition import competition_progress, leaderboard, question_keys, record_session, season_leaderboard, verify_answers, xp_history
else:
    from competition import competition_progress, leaderboard, question_keys, record_session, season_leaderboard, verify_answers, xp_history

# ------------------------------------------------------------------ config
BASE_DIR = Path(__file__).resolve().parent
DIST_DIR = BASE_DIR.parent / "dist"
SCHEMA_PATH = BASE_DIR / "schema.sql"
DATA_DIR = BASE_DIR / "pgdata"          # PostgreSQL embutido (fallback)
PORT = int(os.environ.get("PORT", "5000"))

app = Flask(__name__, static_folder=None)


def neon_setting(name, default=""):
    return os.environ.get(f"NEON_{name}", os.environ.get(f"ADAPTIA_{name}", default))


trusted_proxies = int(neon_setting("TRUSTED_PROXIES", "0"))
if trusted_proxies > 0:
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=trusted_proxies)

SESSION_COOKIE = "adaptia_session"
SECURE_COOKIES = neon_setting("SECURE_COOKIES") == "1"
AUTH_WINDOW = 900

@app.before_request
def protect_api_writes():
    # Cross-origin browsers cannot send this header without a successful CORS preflight.
    if (request.path.startswith("/api/") and request.method in {"POST", "PUT", "PATCH", "DELETE"}
            and request.headers.get("X-NEON-Request") != "1"
            and request.headers.get("X-AdaptIA-Request") != "1"):
        return jresp({"error": "Origem da requisição não autorizada."}, 403)


@app.after_request
def prevent_api_caching(response):
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


def get_pg_uri() -> str:
    """DATABASE_URL externa ou PostgreSQL embutido (pgserver)."""
    ext = os.environ.get("DATABASE_URL")
    if ext:
        return ext
    import pgserver  # só no modo embutido
    db = pgserver.get_server(str(DATA_DIR))
    return db.get_uri()

PG_URI = get_pg_uri()


def db():
    """Abre uma conexão por requisição ou comando Flask."""
    if "connection" not in g:
        g.connection = psycopg2.connect(PG_URI)
    return g.connection


@app.teardown_appcontext
def close_db(_error):
    connection = g.pop("connection", None)
    if connection is not None:
        connection.close()


# ------------------------------------------------------------------ helpers
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

def jresp(data, status=200):
    return jsonify(data), status


def session_digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def issue_session(cursor, user, remember=False):
    lifetime = 30 * 86400 if remember else 12 * 3600
    token = secrets.token_hex(32)
    cursor.execute("DELETE FROM auth_tokens WHERE expires_at <= now()")
    previous = request.cookies.get(SESSION_COOKIE)
    if previous:
        cursor.execute("DELETE FROM auth_tokens WHERE token=%s", (session_digest(previous),))
    cursor.execute(
        "INSERT INTO auth_tokens (token, user_id, expires_at) "
        "VALUES (%s, %s, now() + %s * interval '1 second')",
        (session_digest(token), user["id"], lifetime),
    )
    cursor.execute("SELECT EXISTS (SELECT 1 FROM admin_accounts WHERE user_id=%s)", (user["id"],))
    response = jsonify(user={**user, "isAdmin": cursor.fetchone()[0]})
    response.set_cookie(
        SESSION_COOKIE, token, max_age=lifetime if remember else None, path="/api",
        httponly=True, samesite="Lax", secure=SECURE_COOKIES or request.is_secure,
    )
    return response


def consume_auth_attempt(action, limit):
    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute(
            "DELETE FROM auth_attempts WHERE window_start < now() - interval '1 day'"
        )
        cursor.execute(
            """
            INSERT INTO auth_attempts (action, client_ip, window_start, attempts)
            VALUES (%s, %s, now(), 1)
            ON CONFLICT (action, client_ip) DO UPDATE SET
              window_start = CASE WHEN auth_attempts.window_start <= now() - %s * interval '1 second'
                                  THEN now() ELSE auth_attempts.window_start END,
              attempts = CASE WHEN auth_attempts.window_start <= now() - %s * interval '1 second'
                              THEN 1 ELSE LEAST(auth_attempts.attempts + 1, %s) END
            RETURNING attempts,
                      greatest(1, ceil(extract(epoch from (window_start + %s * interval '1 second' - now()))))::int
            """,
            (action, request.remote_addr or "127.0.0.1", AUTH_WINDOW, AUTH_WINDOW, limit + 1, AUTH_WINDOW),
        )
        attempts, retry_after = cursor.fetchone()
    if attempts > limit:
        response, status = jresp({"error": "Muitas tentativas. Aguarde e tente novamente."}, 429)
        response.headers["Retry-After"] = str(retry_after)
        return response, status
    return None


def auth_user():
    """Retorna (user_row, None) ou (None, resposta_de_erro)."""
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None, jresp({"error": "não autenticado"}, 401)
    with db().cursor() as cur:
        cur.execute(
            "SELECT u.id, u.name, u.email, u.avatar, u.created_at, u.study_goal, u.daily_goal, "
            "COALESCE(u.verified_email = LOWER(u.email), false), "
            "EXISTS (SELECT 1 FROM admin_accounts a WHERE a.user_id=u.id) "
            "FROM auth_tokens t JOIN users u ON u.id=t.user_id WHERE t.token=%s AND t.expires_at > now()",
            (session_digest(token),))
        row = cur.fetchone()
    if not row:
        return None, jresp({"error": "sessão inválida"}, 401)
    return {
        "id": row[0], "name": row[1], "email": row[2],
        "avatar": row[3],
        "created_at": row[4].astimezone(timezone.utc).isoformat(),
        "studyGoal": row[5], "dailyGoal": row[6], "emailVerified": row[7], "isAdmin": row[8],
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
@app.cli.command("init-db")
def init_db():
    """Inicializa as tabelas no banco configurado."""
    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute(SCHEMA_PATH.read_text(encoding="utf-8"))
    print("Banco inicializado.")


@app.cli.command("admin-access")
@click.argument("action", type=click.Choice(["grant", "revoke"]))
@click.argument("email")
def admin_access(action, email):
    """Concede ou revoga acesso administrativo a uma conta existente."""
    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute("SELECT id FROM users WHERE LOWER(email)=%s FOR KEY SHARE", (email.strip().lower(),))
        row = cursor.fetchone()
        if row is None:
            raise click.ClickException("Conta não encontrada.")
        if action == "grant":
            cursor.execute("INSERT INTO admin_accounts (user_id) VALUES (%s) ON CONFLICT DO NOTHING", row)
        else:
            cursor.execute("DELETE FROM admin_accounts WHERE user_id=%s", row)
    click.echo("Acesso administrativo atualizado.")


@app.get("/api/admin/overview")
def admin_overview():
    user, error = auth_user()
    if error:
        return error
    if not user["isAdmin"]:
        return jresp({"error": "Acesso administrativo necessário."}, 403)
    with db().cursor() as cursor:
        cursor.execute(
            "SELECT count(*), count(*) FILTER (WHERE created_at >= now() - interval '7 days') FROM users"
        )
        accounts, new_accounts = cursor.fetchone()
        cursor.execute(
            """
            SELECT count(DISTINCT user_id), count(*),
                   COALESCE(sum(jsonb_array_length(result->'answers')), 0),
                   count(*) FILTER (WHERE result->>'type' IN ('ENEM','SAT'))
              FROM study_sessions WHERE completed_at >= now() - interval '7 days'
            """
        )
        active, sessions, answers, exams = cursor.fetchone()
        cursor.execute("SELECT count(*) FROM auth_tokens WHERE expires_at > now()")
        login_sessions = cursor.fetchone()[0]
    try:
        catalog = {bank: len(questions) for bank, questions in question_keys().items()}
    except (OSError, ValueError):
        catalog = None
        app.logger.warning("Catálogo de questões indisponível no painel administrativo.")
    return jresp({
        "accounts": accounts, "newAccounts": new_accounts, "activeStudents": active,
        "studySessions": sessions, "answers": answers, "exams": exams,
        "loginSessions": login_sessions, "catalog": catalog,
    })


@app.get("/app")
@app.get("/adaptia.html")
def legacy_app():
    return redirect("/dashboard")


@app.get("/login.html")
def legacy_login():
    return redirect("/login")


@app.get("/favicon.svg")
@app.get("/favicon.ico")
@app.get("/neon-icon.svg")
def favicon():
    return send_from_directory(DIST_DIR, "neon-icon.svg", max_age=0)


@app.get("/assets/<path:filename>")
def frontend_asset(filename):
    if filename.endswith((".br", ".gz")):
        abort(404)
    assets = DIST_DIR / "assets"
    fingerprinted = re.fullmatch(r"[\w.-]+-[A-Za-z0-9_-]{8}\.(js|css)", filename)
    if not fingerprinted:
        return send_from_directory(assets, filename)

    encodings = request.accept_encodings
    accepted = sorted(("br", "gzip", "identity"),
                      key=lambda encoding: 1 if encoding == "identity" and encoding not in encodings
                      else encodings[encoding], reverse=True)
    for encoding in accepted:
        if encoding != "identity" and encodings[encoding] <= 0:
            continue
        if encoding == "identity":
            if "identity" in encodings and encodings[encoding] <= 0:
                continue
            asset = filename
        else:
            asset = filename + (".br" if encoding == "br" else ".gz")
            if not (assets / asset).is_file():
                continue
        mimetype = "text/css" if filename.endswith(".css") else "text/javascript"
        response = send_from_directory(assets, asset, mimetype=mimetype, max_age=31536000)
        if encoding != "identity":
            response.headers["Content-Encoding"] = encoding
        response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        response.vary.add("Accept-Encoding")
        return response
    abort(406)


@app.get("/")
@app.get("/<path:page>")
def frontend(page=""):
    if page == "api" or page.startswith("api/"):
        abort(404)
    if not (DIST_DIR / "index.html").is_file():
        return "Frontend indisponível. Execute npm run build ou acesse o Vite.", 503
    response = send_from_directory(DIST_DIR, "index.html")
    response.headers["Cache-Control"] = "no-cache"
    return response


@app.get("/api/ping")
def ping():
    return jresp({"ok": True, "name": "neon", "time": datetime.now(timezone.utc).isoformat()})


@app.post("/api/register")
def register():
    limited = consume_auth_attempt("register", 10)
    if limited:
        return limited
    b = request.get_json(force=True, silent=True) or {}
    if not isinstance(b, dict):
        return jresp({"error": "Cadastro inválido."}, 400)
    name = str(b.get("name", "")).strip()
    email = str(b.get("email", "")).strip().lower()
    password = str(b.get("password", "") or "")
    avatar = str(b.get("avatar", "🦊") or "🦊")

    if not (2 <= len(name) <= 40):
        return jresp({"error": "O nome deve ter entre 2 e 40 caracteres."}, 400)
    if not EMAIL_RE.match(email):
        return jresp({"error": "E-mail inválido."}, 400)
    password_bytes = password.encode()
    if len(password) < 6:
        return jresp({"error": "A senha deve ter pelo menos 6 caracteres."}, 400)
    if len(password_bytes) > 72:
        return jresp({"error": "A senha excede o limite de 72 bytes."}, 400)
    if len(avatar) > 8:
        return jresp({"error": "Avatar inválido."}, 400)

    pw_hash = bcrypt.hashpw(password_bytes, bcrypt.gensalt()).decode()
    try:
        with db().cursor() as cur:
            cur.execute(
                "INSERT INTO users (name, email, password_hash, avatar) "
                "VALUES (%s,%s,%s,%s) RETURNING id, created_at",
                (name, email, pw_hash, avatar))
            uid, created = cur.fetchone()
            response = issue_session(cur, {
                "id": uid, "name": name, "email": email, "avatar": avatar,
                "created_at": created.astimezone(timezone.utc).isoformat(),
                "studyGoal": "ENEM", "dailyGoal": 10,
            })
        db().commit()
    except psycopg2.errors.UniqueViolation:
        db().rollback()
        return jresp({"error": "Este e-mail já está cadastrado. Tente entrar."}, 409)

    return response


@app.post("/api/account/link/<purpose>")
def request_account_link(purpose):
    if purpose not in {"reset", "verify"}:
        abort(404)
    limited = consume_auth_attempt("email-" + purpose, 5)
    if limited:
        return limited
    origin = neon_setting("PUBLIC_URL").rstrip("/")
    sender = neon_setting("MAIL_FROM")
    key = os.environ.get("RESEND_API_KEY")
    parsed = urlsplit(origin)
    if not sender or not key or parsed.scheme != "https" or not parsed.hostname or parsed.path or parsed.query or parsed.fragment:
        return jresp({"error": "Envio de e-mails temporariamente indisponível."}, 503)
    body = request.get_json(silent=True)
    email = str(body.get("email", "")).strip().lower() if isinstance(body, dict) else ""
    if purpose == "verify":
        user, err = auth_user()
        if err:
            return err
        email = user["email"]

    token = secrets.token_urlsafe(32)
    connection = db()
    with connection, connection.cursor() as cur:
        cur.execute("SELECT id FROM users WHERE LOWER(email)=%s AND (%s='reset' OR verified_email IS DISTINCT FROM LOWER(email)) FOR UPDATE",
                    (email, purpose))
        row = cur.fetchone()
        if row:
            cur.execute(
                "INSERT INTO account_links (user_id,purpose,email,digest,expires_at) "
                "VALUES (%s,%s,%s,%s,now()+interval '30 minutes') "
                "ON CONFLICT (user_id,purpose) DO UPDATE SET email=excluded.email, "
                "digest=excluded.digest, expires_at=excluded.expires_at",
                (row[0], purpose, email, session_digest(token)))
    if row:
        subject = "Redefina sua senha da NEON" if purpose == "reset" else "Confirme seu e-mail na NEON"
        link = f"{origin}/recuperar-conta#{purpose}={token}"
        payload = {"from": sender, "to": [email], "subject": subject,
                   "text": f"{subject}\n\n{link}\n\nO link expira em 30 minutos."}
        try:
            with urlopen(Request("https://api.resend.com/emails", data=json.dumps(payload).encode(),
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                          "User-Agent": "NEON/1.0"}), timeout=5):
                pass
        except (OSError, ValueError):
            app.logger.warning("Falha no envio de e-mail de conta.")
    return jresp({"ok": True})


@app.post("/api/account/confirm/<purpose>")
def confirm_account_link(purpose):
    if purpose not in {"reset", "verify"}:
        abort(404)
    limited = consume_auth_attempt("confirm-" + purpose, 10)
    if limited:
        return limited
    body = request.get_json(silent=True)
    token = body.get("token") if isinstance(body, dict) else None
    if not isinstance(token, str) or not re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
        return jresp({"error": "Link inválido ou expirado."}, 400)
    password = body.get("password")
    if purpose == "reset" and (not isinstance(password, str) or len(password) < 6 or len(password.encode()) > 72):
        return jresp({"error": "Use pelo menos 6 caracteres, com até 72 bytes."}, 400)
    digest = session_digest(token)
    connection = db()
    with connection, connection.cursor() as cur:
        cur.execute(
            "SELECT u.id FROM users u JOIN account_links l ON u.id=l.user_id "
            "WHERE l.digest=%s AND l.purpose=%s AND l.expires_at>now() AND LOWER(u.email)=l.email FOR UPDATE OF u",
            (digest, purpose))
        row = cur.fetchone()
        if not row:
            return jresp({"error": "Link inválido ou expirado."}, 400)
        cur.execute("DELETE FROM account_links WHERE user_id=%s AND digest=%s AND expires_at>clock_timestamp() RETURNING email",
                    (row[0], digest))
        email = cur.fetchone()
        if not email:
            return jresp({"error": "Link inválido ou expirado."}, 400)
        if purpose == "reset":
            cur.execute("UPDATE users SET password_hash=%s WHERE id=%s",
                        (bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(), row[0]))
            cur.execute("DELETE FROM auth_tokens WHERE user_id=%s", (row[0],))
        else:
            cur.execute("UPDATE users SET verified_email=%s WHERE id=%s", (email[0], row[0]))
    return jresp({"ok": True})


@app.post("/api/login")
def login():
    limited = consume_auth_attempt("login", 20)
    if limited:
        return limited
    b = request.get_json(force=True, silent=True) or {}
    if not isinstance(b, dict):
        return jresp({"error": "Credenciais inválidas."}, 400)
    email = str(b.get("email", "")).strip().lower()
    password = str(b.get("password", "") or "")

    with db().cursor() as cur:
        cur.execute("SELECT id, name, password_hash, avatar, created_at, study_goal, daily_goal, "
                    "COALESCE(verified_email=LOWER(email), false) "
                    "FROM users WHERE LOWER(email)=%s FOR SHARE", (email,))
        row = cur.fetchone()
    password_bytes = password.encode()
    if not row or len(password_bytes) > 72 or not bcrypt.checkpw(password_bytes, row[2].encode()):
        return jresp({"error": "E-mail ou senha incorretos."}, 401)

    with db().cursor() as cur:
        response = issue_session(cur, {
            "id": row[0], "name": row[1], "email": email, "avatar": row[3],
            "created_at": row[4].astimezone(timezone.utc).isoformat(),
            "studyGoal": row[5], "dailyGoal": row[6], "emailVerified": row[7],
        }, remember=b.get("remember") is True)
    db().commit()
    return response


@app.post("/api/logout")
def logout():
    token = request.cookies.get(SESSION_COOKIE)
    if token:
        connection = db()
        with connection, connection.cursor() as cur:
            cur.execute("DELETE FROM auth_tokens WHERE token=%s", (session_digest(token),))
    response = jsonify(ok=True)
    response.delete_cookie(
        SESSION_COOKIE, path="/api", httponly=True, samesite="Lax",
        secure=SECURE_COOKIES or request.is_secure,
    )
    return response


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
    b = request.get_json(silent=True)
    if not isinstance(b, dict):
        return jresp({"error": "Perfil inválido."}, 400)
    name = b.get("name", user["name"])
    avatar = b.get("avatar", user["avatar"])
    email = b.get("email", user["email"])
    study_goal = b.get("studyGoal", user["studyGoal"])
    daily_goal = b.get("dailyGoal", user["dailyGoal"])
    if not all(isinstance(value, str) for value in (name, avatar, email, study_goal)):
        return jresp({"error": "Perfil inválido."}, 400)
    name, avatar, email = name.strip(), avatar.strip(), email.strip().lower()
    if not (2 <= len(name) <= 40):
        return jresp({"error": "O nome deve ter entre 2 e 40 caracteres."}, 400)
    if not (1 <= len(avatar) <= 8):
        return jresp({"error": "Avatar inválido."}, 400)
    if not (len(email) <= 254 and EMAIL_RE.fullmatch(email)):
        return jresp({"error": "E-mail inválido."}, 400)
    if study_goal not in ("ENEM", "SAT", "VESTIBULAR", "GERAL"):
        return jresp({"error": "Selecione uma meta de estudo válida."}, 400)
    if type(daily_goal) is not int or not 1 <= daily_goal <= 500:
        return jresp({"error": "A meta diária deve ficar entre 1 e 500 questões."}, 400)
    if "email" in b and email != user["email"]:
        limited = consume_auth_attempt("profile-email", 10)
        if limited:
            return limited
    connection = db()
    try:
        with connection, connection.cursor() as cur:
            if "email" in b:
                cur.execute("SELECT email, password_hash FROM users WHERE id=%s FOR UPDATE", (user["id"],))
                row = cur.fetchone()
                if not row or (email != row[0] and not password_matches(b.get("currentPassword"), row[1])):
                    return jresp({"error": "Confirme sua senha atual para alterar o e-mail."}, 403)
                if email != row[0]:
                    cur.execute("DELETE FROM account_links WHERE user_id=%s", (user["id"],))
                    cur.execute("UPDATE users SET verified_email=NULL WHERE id=%s", (user["id"],))
            cur.execute(
                "UPDATE users SET name=COALESCE(%s, name), avatar=COALESCE(%s, avatar), "
                "email=COALESCE(%s, email), study_goal=COALESCE(%s, study_goal), daily_goal=COALESCE(%s, daily_goal) "
                "WHERE id=%s RETURNING name, avatar, email, study_goal, daily_goal, "
                "COALESCE(verified_email = LOWER(email), false)",
                (
                    name if "name" in b else None, avatar if "avatar" in b else None,
                    email if "email" in b else None, study_goal if "studyGoal" in b else None,
                    daily_goal if "dailyGoal" in b else None, user["id"],
                ),
            )
            row = cur.fetchone()
            if not row:
                return jresp({"error": "Conta indisponível."}, 401)
    except psycopg2.errors.UniqueViolation:
        return jresp({"error": "Este e-mail já está cadastrado."}, 409)
    user.update(name=row[0], avatar=row[1], email=row[2], studyGoal=row[3], dailyGoal=row[4], emailVerified=row[5])
    return jresp({"ok": True, "user": user})


def password_matches(password, password_hash):
    if not isinstance(password, str) or len(password) > 72:
        return False
    encoded = password.encode()
    return 0 < len(encoded) <= 72 and bcrypt.checkpw(encoded, password_hash.encode())


def confirm_current_password(cursor, user_id, password):
    cursor.execute("SELECT password_hash FROM users WHERE id=%s FOR UPDATE", (user_id,))
    row = cursor.fetchone()
    return row is not None and password_matches(password, row[0])


@app.put("/api/account/password")
def change_password():
    user, err = auth_user()
    if err:
        return err
    limited = consume_auth_attempt("change-password", 10)
    if limited:
        return limited
    b = request.get_json(silent=True)
    if not isinstance(b, dict):
        return jresp({"error": "Senha inválida."}, 400)
    password = b.get("newPassword")
    if not isinstance(password, str) or not 6 <= len(password) <= 72 or len(password.encode()) > 72:
        return jresp({"error": "Use pelo menos 6 caracteres, com até 72 bytes."}, 400)
    connection = db()
    with connection, connection.cursor() as cur:
        if not confirm_current_password(cur, user["id"], b.get("currentPassword")):
            return jresp({"error": "A senha atual está incorreta."}, 403)
        cur.execute("UPDATE users SET password_hash=%s WHERE id=%s",
                    (bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode(), user["id"]))
        cur.execute("DELETE FROM auth_tokens WHERE user_id=%s AND token<>%s",
                    (user["id"], session_digest(request.cookies[SESSION_COOKIE])))
        cur.execute("DELETE FROM account_links WHERE user_id=%s AND purpose='reset'", (user["id"],))
    return jresp({"ok": True})


@app.delete("/api/account")
def delete_account():
    user, err = auth_user()
    if err:
        return err
    limited = consume_auth_attempt("delete-account", 10)
    if limited:
        return limited
    b = request.get_json(silent=True)
    connection = db()
    with connection, connection.cursor() as cur:
        if not isinstance(b, dict) or not confirm_current_password(cur, user["id"], b.get("currentPassword")):
            return jresp({"error": "A senha atual está incorreta."}, 403)
        cur.execute("DELETE FROM users WHERE id=%s", (user["id"],))
    response = jsonify(ok=True)
    response.delete_cookie(
        SESSION_COOKIE, path="/api", httponly=True, samesite="Lax",
        secure=SECURE_COOKIES or request.is_secure,
    )
    return response


ESSAY_COMPETENCIES = ("c1", "c2", "c3", "c4", "c5")
ESSAY_FLAGS = ("anulado", "elementosGraficos", "temAssinatura", "fugaTema")
ESSAY_DISQUALIFICATIONS = (
    "fuga_tema", "elementos_graficos", "identificacao", "branco", "lingua_estrangeira", "muito_curto"
)


def essay_payload(result):
    if not isinstance(result, dict):
        return None
    scores = result.get("competencias")
    feedback = result.get("feedback")
    total = result.get("total")
    if not (
        isinstance(result.get("texto"), str) and len(result["texto"]) <= 20_000
        and isinstance(result.get("tema"), str) and 0 < len(result["tema"]) <= 500
        and isinstance(scores, dict) and isinstance(feedback, dict)
        and all(type(scores.get(key)) is int and 0 <= scores[key] <= 200 for key in ESSAY_COMPETENCIES)
        and all(isinstance(feedback.get(key), str) and len(feedback[key]) <= 4_000 for key in ESSAY_COMPETENCIES)
        and all(type(result.get(key)) is bool for key in ESSAY_FLAGS)
        and all(type(result.get(key)) is int and 0 <= result[key] <= 20_001 for key in ("palavras", "linhas"))
        and type(total) is int and total == (0 if result["anulado"] else sum(scores[key] for key in ESSAY_COMPETENCIES))
    ):
        return None
    payload = {key: result[key] for key in ("texto", "tema", "total", "palavras", "linhas", *ESSAY_FLAGS)}
    payload["competencias"] = {key: scores[key] for key in ESSAY_COMPETENCIES}
    payload["feedback"] = {key: feedback[key] for key in ESSAY_COMPETENCIES}
    if result["anulado"] and result.get("motivoAnulacao") in ESSAY_DISQUALIFICATIONS:
        payload["motivoAnulacao"] = result["motivoAnulacao"]
    return payload


def format_essay(row):
    essay_id, created_at, result = row
    return {"id": str(essay_id), "date": created_at.astimezone(timezone.utc).isoformat(), "result": result}


@app.get("/api/essays")
def essay_history():
    user, err = auth_user()
    if err:
        return err
    with db().cursor() as cur:
        cur.execute(
            "SELECT essay_id, created_at, result FROM essay_results WHERE user_id=%s "
            "ORDER BY created_at DESC, essay_id DESC LIMIT 50", (user["id"],),
        )
        essays = [format_essay(row) for row in cur]
    return jresp({"essays": essays})


@app.post("/api/essays")
def save_essay():
    user, err = auth_user()
    if err:
        return err
    if request.content_length is not None and request.content_length > 300_000:
        return jresp({"error": "A redação excede o limite de tamanho."}, 413)
    b = request.get_json(silent=True)
    if not isinstance(b, dict):
        return jresp({"error": "Redação inválida."}, 400)
    try:
        essay_id = str(UUID(str(b.get("id"))))
    except ValueError:
        return jresp({"error": "Identificador de redação inválido."}, 400)
    result = essay_payload(b.get("result"))
    if result is None:
        return jresp({"error": "Resultado de redação inválido."}, 400)
    connection = db()
    with connection, connection.cursor() as cur:
        cur.execute(
            "INSERT INTO essay_results (user_id, essay_id, result) VALUES (%s, %s, %s) "
            "ON CONFLICT (user_id, essay_id) DO NOTHING",
            (user["id"], essay_id, PgJson(result)),
        )
        cur.execute(
            "SELECT essay_id, created_at, result FROM essay_results WHERE user_id=%s AND essay_id=%s",
            (user["id"], essay_id),
        )
        essay = format_essay(cur.fetchone())
    return jresp({"essay": essay})


STUDY_SUBJECTS = {"mat", "fis", "qui", "bio", "lin", "hum", "enem", "sat"}


def format_study_session(row):
    session_id, completed_at, result = row
    return {
        **result,
        "id": str(session_id),
        "date": completed_at.astimezone(timezone.utc).isoformat(),
    }


ENEM_FORMAT_AREAS = {
    "day1": ("LC", "CH"), "day2": ("CN", "MT"),
    "LC": ("LC",), "CH": ("CH",), "CN": ("CN",), "MT": ("MT",),
    "full": ("LC", "CH", "CN", "MT"),
}
ENEM_FORMAT_LABELS = {
    "day1": "Dia 1", "day2": "Dia 2", "LC": "Linguagens", "CH": "Ciências Humanas",
    "CN": "Ciências da Natureza", "MT": "Matemática", "full": "Prova completa",
}


def summarize_study_session(row):
    session = format_study_session(row)
    answers = session.pop("answers")
    first = answers[0]
    session_type = session["type"]
    single_topic = all(
        answer["subject"] == first["subject"] and answer["topic"] == first["topic"]
        for answer in answers
    )
    if session_type in ("ENEM", "SAT"):
        subject, topic = session_type.lower(), f"Simulado {session_type}"
        format_label = ENEM_FORMAT_LABELS.get(session.get("enemFormat"))
        if format_label:
            topic = f"{topic} · {format_label}"
    else:
        subject = first["subject"]
        topic = first["topic"] if single_topic else (
            "Revisão de questões" if session_type == "REVISÃO" else "Sessão de estudo"
        )
    return {
        **session, "subject": subject, "topic": topic, "questions": len(answers),
        "correct": sum(bool(answer["correct"]) for answer in answers),
    }


def get_study_overview(cursor, user_id):
    cursor.execute(
        """
        SELECT answer->>'questionId', answer->>'subject', answer->>'topic',
               (answer->>'difficulty')::int, (answer->>'options')::int,
               count(*), count(*) FILTER (WHERE answer->'correct' = 'true'::jsonb),
               max(completed_at)
          FROM study_sessions
          CROSS JOIN LATERAL jsonb_array_elements(result->'answers') AS answers(answer)
         WHERE user_id = %s
         GROUP BY 1, 2, 3, 4, 5
        """,
        (user_id,),
    )
    items = [{**dict(zip(("questionId", "subject", "topic", "difficulty", "options", "attempts", "correct"), row[:7])),
              "date": row[7].isoformat()} for row in cursor]
    cursor.execute(
        """
        SELECT answer, completed_at FROM (
            SELECT DISTINCT ON (answer->>'bank', answer->>'questionId') answer, completed_at
              FROM study_sessions
              CROSS JOIN LATERAL jsonb_array_elements(result->'answers') WITH ORDINALITY AS answers(answer, position)
             WHERE user_id = %s
             ORDER BY answer->>'bank', answer->>'questionId', completed_at DESC, session_id DESC, position DESC
        ) AS latest
        WHERE answer->'correct' = 'false'::jsonb
        ORDER BY completed_at DESC, answer->>'bank', answer->>'questionId'
        """,
        (user_id,),
    )
    mistakes = [{"answer": answer, "date": date.isoformat()} for answer, date in cursor]
    cursor.execute(
        "SELECT count(*), COALESCE(sum((result->>'seconds')::bigint), 0) FROM study_sessions WHERE user_id = %s",
        (user_id,),
    )
    count, seconds = cursor.fetchone()
    cursor.execute(
        """
        SELECT (completed_at AT TIME ZONE 'America/Sao_Paulo')::date,
               sum(jsonb_array_length(result->'answers'))
          FROM study_sessions
         WHERE user_id = %s
           AND completed_at >= ((now() AT TIME ZONE 'America/Sao_Paulo')::date - 6)::timestamp
                               AT TIME ZONE 'America/Sao_Paulo'
         GROUP BY 1
        """,
        (user_id,),
    )
    daily_questions = {day.isoformat(): int(total) for day, total in cursor}
    cursor.execute(
        "SELECT session_id, completed_at, result FROM study_sessions WHERE user_id = %s "
        "ORDER BY completed_at DESC, session_id DESC LIMIT 5",
        (user_id,),
    )
    recent = [summarize_study_session(row) for row in cursor]
    cursor.execute(
        "SELECT session_id, completed_at, result FROM study_sessions "
        "WHERE user_id = %s AND result->>'type' IN ('ENEM', 'SAT') "
        "ORDER BY completed_at DESC, session_id DESC LIMIT 1",
        (user_id,),
    )
    latest = cursor.fetchone()
    cursor.execute(
        """
        WITH recent_sessions AS (
            SELECT session_id, completed_at, result FROM study_sessions
             WHERE user_id = %s AND result->>'type' IN ('ESTUDO', 'REVISÃO')
             ORDER BY completed_at DESC, session_id DESC LIMIT 200
        ), ranked AS (
            SELECT answer, completed_at, session_id, position,
                   row_number() OVER (
                       PARTITION BY answer->>'subject', answer->>'topic'
                       ORDER BY completed_at DESC, session_id DESC, position DESC
                   ) AS topic_position
              FROM recent_sessions
              CROSS JOIN LATERAL jsonb_array_elements(result->'answers') WITH ORDINALITY AS answers(answer, position)
        )
        SELECT answer, completed_at, session_id, position FROM ranked
         WHERE topic_position <= 80
         ORDER BY completed_at DESC, session_id DESC, position DESC LIMIT 2400
        """,
        (user_id,),
    )
    learning_events = [
        {"answer": answer, "date": date.isoformat(), "sessionId": str(session_id), "order": position}
        for answer, date, session_id, position in cursor
    ]
    return {
        "items": items, "mistakes": mistakes, "recent": recent, "learningEvents": learning_events,
        "latestExam": summarize_study_session(latest) if latest else None,
        "count": count, "seconds": int(seconds), "dailyQuestions": daily_questions,
    }


@app.get("/api/study-sessions")
def list_study_sessions():
    user, error = auth_user()
    if error:
        return error
    periods = {"7d": "7 days", "30d": "30 days", "90d": "90 days", "1a": "1 year", "Tudo": None}
    period = request.args.get("period", "Tudo")
    if period not in periods:
        return jresp({"error": "Período inválido."}, 400)
    try:
        limit = int(request.args.get("limit", 20))
        if not 1 <= limit <= 50:
            raise ValueError
        cursor = request.args.get("cursor")
        if cursor:
            date, session_id = cursor.split("|", 1)
            date = datetime.fromisoformat(date)
            if date.tzinfo is None:
                raise ValueError
            session_id = str(UUID(session_id))
    except (ValueError, OverflowError):
        return jresp({"error": "Paginação inválida."}, 400)

    conditions = ["user_id = %s"]
    params = [user["id"]]
    if periods[period]:
        conditions.append("completed_at >= now() - %s::interval")
        params.append(periods[period])
    if request.args.get("exams") == "1":
        conditions.append("result->>'type' IN ('ENEM', 'SAT')")
    if cursor:
        conditions.append("(completed_at, session_id) < (%s, %s)")
        params.extend((date, session_id))
    params.append(limit + 1)
    with db().cursor() as cur:
        cur.execute(
            "SELECT session_id, completed_at, result FROM study_sessions WHERE "
            + " AND ".join(conditions) + " ORDER BY completed_at DESC, session_id DESC LIMIT %s",
            params,
        )
        rows = cur.fetchall()
    sessions = [summarize_study_session(row) for row in rows[:limit]]
    last = sessions[-1] if len(rows) > limit else None
    return jresp({"sessions": sessions, "nextCursor": f"{last['date']}|{last['id']}" if last else None})


def valid_study_answer(answer):
    return (
        isinstance(answer, dict)
        and all(
            isinstance(answer.get(key), str) and 0 < len(answer[key]) <= 200
            for key in ("questionId", "bank", "subject", "topic")
        )
        and answer["bank"] in STUDY_SUBJECTS
        and answer["subject"] in STUDY_SUBJECTS
        and type(answer.get("difficulty")) is int and 1 <= answer["difficulty"] <= 3
        and type(answer.get("options")) is int and 2 <= answer["options"] <= 20
        and type(answer.get("selected")) is int and 0 <= answer["selected"] < answer["options"]
        and type(answer.get("correct")) is bool
        and ("responseSeconds" not in answer or (
            type(answer["responseSeconds"]) is int and 2 <= answer["responseSeconds"] <= 900
        ))
        and ("responseText" not in answer or (
            isinstance(answer["responseText"], str) and len(answer["responseText"]) <= 24
        ))
    )


@app.post("/api/study-sessions")
def save_study_session():
    user, error = auth_user()
    if error:
        return error
    body = request.get_json(silent=True)
    if not isinstance(body, dict) or len(request.get_data()) > 512_000:
        return jresp({"error": "Sessão de estudo inválida."}, 400)
    if "accountId" in body and body["accountId"] != str(user["id"]):
        return jresp({"error": "Entre novamente na conta que realizou a sessão."}, 409)
    try:
        session_id = str(UUID(str(body.get("id"))))
    except ValueError:
        return jresp({"error": "Identificador de sessão inválido."}, 400)

    answers = body.get("answers")
    seconds = body.get("seconds")
    session_type = body.get("type")
    scale = body.get("scaleScore")
    sections = body.get("sectionScores")
    enem_format = body.get("enemFormat")
    if (
        session_type not in ("ESTUDO", "REVISÃO", "ENEM", "SAT")
        or type(seconds) is not int or not 0 <= seconds <= 86_400
        or not isinstance(answers, list) or not 1 <= len(answers) <= 300
        or not all(valid_study_answer(answer) for answer in answers)
        or (scale is not None and (type(scale) is not int or not 0 <= scale <= 1600))
        or not isinstance(sections, dict) or len(sections) > 6
        or any(key not in ("LC", "CH", "CN", "MT", "RW", "MA")
               or type(score) is not int or not 0 <= score <= 1000 for key, score in sections.items())
    ):
        return jresp({"error": "Respostas ou resultado da sessão inválidos."}, 400)

    if enem_format is not None:
        if session_type != "ENEM" or not isinstance(enem_format, str) or enem_format not in ENEM_FORMAT_AREAS:
            return jresp({"error": "Formato de simulado inválido."}, 400)
        areas = ENEM_FORMAT_AREAS[enem_format]
        if not set(sections).issubset(areas) or any(
            answer["questionId"].partition("-")[2].partition("-")[0] not in areas
            for answer in answers
        ):
            return jresp({"error": "As questões não pertencem ao formato selecionado."}, 400)

    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute(
            "SELECT session_id, completed_at, result FROM study_sessions "
            "WHERE user_id=%s AND session_id=%s",
            (user["id"], session_id),
        )
        row = cursor.fetchone()
        if row is None:
            try:
                checked_answers, verified = verify_answers(answers, session_type)
            except ValueError as error:
                return jresp({"error": str(error)}, 400)
            except OSError:
                return jresp({"error": "Gabarito temporariamente indisponível. Tente novamente."}, 503)
            result = {
                "type": session_type, "seconds": seconds, "scaleScore": scale, "sectionScores": sections,
                "answers": checked_answers, "verified": verified,
            }
            if enem_format is not None:
                result["enemFormat"] = enem_format
            cursor.execute(
                "INSERT INTO study_sessions (user_id, session_id, result) VALUES (%s, %s, %s) "
                "ON CONFLICT (user_id, session_id) DO NOTHING RETURNING session_id, completed_at, result",
                (user["id"], session_id, PgJson(result)),
            )
            row = cursor.fetchone()
            if row is not None and verified:
                record_session(cursor, user["id"], row[1], session_type, checked_answers)
            if row is None:
                cursor.execute(
                    "SELECT session_id, completed_at, result FROM study_sessions WHERE user_id=%s AND session_id=%s",
                    (user["id"], session_id),
                )
                row = cursor.fetchone()
        saved = format_study_session(row)
        competition = competition_progress(cursor, user["id"])
    return jresp({"session": saved, "competition": competition})


@app.get("/api/state")
def get_state():
    user, err = auth_user()
    if err:
        return err
    with db().cursor() as cur:
        cur.execute("SELECT state FROM user_states WHERE user_id=%s", (user["id"],))
        row = cur.fetchone()
        if request.args.get("overview") == "1":
            return jresp({
                "state": row[0] if row else None,
                "studyOverview": get_study_overview(cur, user["id"]),
                "competition": competition_progress(cur, user["id"]),
            })
        cur.execute(
            "SELECT session_id, completed_at, result FROM study_sessions "
            "WHERE user_id=%s ORDER BY completed_at DESC, session_id DESC",
            (user["id"],),
        )
        sessions = [format_study_session(session) for session in cur]
    return jresp({"state": row[0] if row else None, "studySessions": sessions,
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
    user, err = auth_user()
    if err:
        return err
    period = request.args.get("period", "all")
    if period not in ("all", "week", "month"):
        return jresp({"error": "Período de ranking inválido."}, 400)
    with db().cursor() as cur:
        return jresp({**leaderboard(cur, user["id"], period), "xpHistory": xp_history(cur, user["id"])})


@app.get("/api/ranking/seasons")
def ranking_seasons():
    user, err = auth_user()
    if err:
        return err
    current = datetime.now(timezone.utc).date().replace(day=1)
    month = request.args.get("month")
    if month is None:
        season = current
    else:
        try:
            if not re.fullmatch(r"[0-9]{4}-[0-9]{2}", month):
                raise ValueError()
            season = date.fromisoformat(f"{month}-01")
        except ValueError:
            return jresp({"error": "Temporada inválida."}, 400)
        if season > current:
            return jresp({"error": "Esta temporada ainda não começou."}, 400)
    with db().cursor() as cur:
        return jresp(season_leaderboard(cur, user["id"], season, current))


@app.get("/api/competition")
def get_competition():
    user, err = auth_user()
    if err:
        return err
    with db().cursor() as cur:
        return jresp({"competition": competition_progress(cur, user["id"])})


# ------------------------------------------------------------------ go!
if __name__ == "__main__":
    print(f"\n  NEON server → http://0.0.0.0:{PORT}")
    print(f"  PostgreSQL: {'externo (DATABASE_URL)' if os.environ.get('DATABASE_URL') else 'embutido (./pgdata)'}")
    print("  Compartilhe com outras pessoas da sua rede: http://SEU_IP:" + str(PORT) + "\n")
    app.run(host="0.0.0.0", port=PORT, debug=False)
