import json
import os
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from urllib.parse import urlencode
from concurrent.futures import ThreadPoolExecutor
from http.cookies import SimpleCookie
from pathlib import Path
from uuid import uuid4


def request_api(base, path, method='GET', data=None, token=None, csrf=True):
    headers = {'Content-Type': 'application/json'}
    if csrf:
        headers['X-AdaptIA-Request'] = '1'
    if token:
        headers['Cookie'] = 'adaptia_session=' + token
    request = urllib.request.Request(base + path, method=method, headers=headers, data=json.dumps(data).encode() if data is not None else None)
    try:
        response = urllib.request.urlopen(request, timeout=10)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        result = json.load(response)
        if response.status == 429:
            assert 0 < int(response.headers['Retry-After']) <= 900
        cookie = SimpleCookie(response.headers.get('Set-Cookie', '')).get('adaptia_session')
        if cookie and cookie.value:
            assert cookie['httponly'] and cookie['samesite'] == 'Lax' and cookie['path'] == '/api'
            assert 'token' not in result
            result['session_cookie'] = cookie.value
        return response.status, result


def verify_api(base):
    assert request_api(base, '/api/ping')[1]['name'] == 'neon'
    assert request_api(base, '/api/admin/overview')[0] == 401
    credentials = {'email': 'api-etapa2@example.invalid', 'password': 'SenhaDeTeste123'}
    account = {'name': 'Teste API', **credentials}
    status, registration = request_api(base, '/api/register', 'POST', account)
    assert status == 200
    assert request_api(base, '/api/register', 'POST', account)[0] == 409
    assert request_api(base, '/api/login', 'POST', credentials, csrf=False)[0] == 403
    assert request_api(base, '/api/login', 'POST', {**credentials, 'password': 'SenhaErrada'})[0] == 401
    status, login = request_api(base, '/api/login', 'POST', credentials)
    assert status == 200
    assert login['user']['id'] == registration['user']['id']
    token = login['session_cookie']
    assert request_api(base, '/api/admin/overview', token=token)[0] == 403
    assert request_api(base, '/api/me')[0] == 401
    assert request_api(base, '/api/me', token=token)[1]['user']['id'] == login['user']['id']
    other_status, other_account = request_api(base, '/api/register', 'POST', {**account, 'email': 'outro@example.invalid'})
    assert other_status == 200
    assert request_api(base, '/api/state', token=token)[1]['studySessions'] == []
    result = {
        'id': str(uuid4()), 'type': 'ESTUDO', 'seconds': 50, 'scaleScore': None,
        'sectionScores': {},
        'answers': [{
            'questionId': 'MAT-001', 'bank': 'mat', 'subject': 'mat', 'topic': 'Porcentagem',
            'selected': 1, 'correct': False, 'difficulty': 2, 'options': 5, 'responseSeconds': 12,
        }],
    }
    assert request_api(base, '/api/study-sessions', 'POST', result)[0] == 401
    assert request_api(base, '/api/study-sessions', 'POST', {**result, 'answers': []}, token)[0] == 400
    with ThreadPoolExecutor(max_workers=2) as pool:
        saves = list(pool.map(lambda _: request_api(base, '/api/study-sessions', 'POST', result, token), range(2)))
    assert saves[0] == saves[1] and saves[0][0] == 200
    assert saves[0][1]['session']['answers'][0]['correct'] is True
    assert request_api(base, '/api/state', token=token)[1]['studySessions'] == [saves[0][1]['session']]
    other_token = other_account['session_cookie']
    assert request_api(base, '/api/state', token=other_token)[1]['studySessions'] == []
    assert request_api(base, '/api/ranking')[0] == 401
    status, leaderboard = request_api(base, '/api/ranking', token=token)
    assert status == 200
    assert [(entry['name'], entry['xp'], entry['isMe']) for entry in leaderboard['ranking']] == [
        (account['name'], 12, True),
    ]
    replay = {**result, 'id': str(uuid4())}
    assert request_api(base, '/api/study-sessions', 'POST', replay, token)[0] == 200
    ranking = request_api(base, '/api/ranking', token=token)[1]['ranking']
    assert ranking[0]['xp'] == 12
    status, season = request_api(base, '/api/ranking/seasons', token=token)
    assert status == 200 and season['season'] == season['currentSeason']
    assert season['me_pos'] == season['total'] == 1
    assert season['ranking'][0]['points'] == 10 and season['ranking'][0]['correct'] == 1
    _, other_season = request_api(base, '/api/ranking/seasons', token=other_token)
    assert other_season['me_pos'] is None
    _, archive = request_api(base, '/api/ranking/seasons?month=2000-01', token=token)
    assert archive['ranking'] == [] and archive['season'] == '2000-01'
    for period in ('week', 'month'):
        status, board = request_api(base, f'/api/ranking?period={period}', token=token)
        assert status == 200 and board['total'] == board['me_pos'] == 1
        assert board['ranking'][0]['xp'] == 12
        assert board['ranking'][0]['questions'] == 2
        assert len(board['xpHistory']) == 7 and sum(day['xp'] for day in board['xpHistory']) == 12
    status, other_board = request_api(base, '/api/ranking?period=week', token=other_token)
    assert status == 200 and other_board['me_pos'] is None
    assert sum(day['xp'] for day in other_board['xpHistory']) == 0
    assert request_api(base, '/api/ranking?period=unknown', token=token)[0] == 400
    _, competitive = request_api(base, '/api/competition', token=token)
    medals = {medal['id']: medal for medal in competitive['competition']['medals']}
    assert medals['subject-mat']['progress'] == 1 and not medals['subject-mat']['earned']
    overview = request_api(base, '/api/state?overview=1', token=token)[1]['studyOverview']
    assert sum(overview['dailyQuestions'].values()) == 2
    events = overview['learningEvents']
    assert [event['sessionId'] for event in events] == [replay['id'], result['id']]
    assert all(event['answer']['correct'] and event['answer']['responseSeconds'] == 12 for event in events)
    assert request_api(base, '/api/state?overview=1', token=other_token)[1]['studyOverview']['learningEvents'] == []
    assert request_api(base, '/api/state?overview=1', token=other_token)[1]['studyOverview']['dailyQuestions'] == {}
    status, first_page = request_api(base, '/api/study-sessions?limit=1', token=token)
    assert status == 200 and first_page['nextCursor']
    next_query = urlencode({'limit': 1, 'cursor': first_page['nextCursor']})
    status, second_page = request_api(base, f'/api/study-sessions?{next_query}', token=token)
    assert status == 200
    assert [row['id'] for row in first_page['sessions'] + second_page['sessions']] == [replay['id'], result['id']]
    assert second_page['nextCursor'] is None
    verify_account_tools(base, credentials, token, other_token)
    assert request_api(base, '/api/logout', 'POST', token=token, csrf=False)[0] == 403
    assert request_api(base, '/api/logout', 'POST', token=token)[0] == 200
    assert request_api(base, '/api/me', token=token)[0] == 401
    print('API: autenticação, revogação, isolamento por conta e reenvio sem duplicatas verificados.', flush=True)


def verify_account_tools(base, credentials, token, other_token):
    update = {'name': 'Perfil atualizado', 'avatar': 'PA', 'studyGoal': 'ENEM', 'dailyGoal': 20}
    assert request_api(base, '/api/profile', 'PATCH', update, other_token)[0] == 200
    _, profile = request_api(base, '/api/me', token=other_token)
    assert profile['user']['name'] == update['name']
    assert profile['user']['avatar'] == update['avatar']

    grades = {f'c{i}': 120 for i in range(1, 6)}
    essay = {
        'id': str(uuid4()),
        'result': {
            'texto': 'Texto de teste sobre educação e oportunidades.',
            'tema': 'Educação e oportunidades',
            'total': sum(grades.values()),
            'competencias': grades,
            'anulado': False,
            'feedback': {key: 'Feedback de teste.' for key in grades},
            'palavras': 7,
            'linhas': 1,
            'elementosGraficos': False,
            'temAssinatura': False,
            'fugaTema': False,
        },
    }
    status, saved = request_api(base, '/api/essays', 'POST', essay, other_token)
    assert status in (200, 201)
    assert request_api(base, '/api/essays', token=other_token)[1]['essays'] == [saved['essay']]
    assert request_api(base, '/api/essays', token=token)[1]['essays'] == []

    old_login = {**credentials, 'email': 'outro@example.invalid'}
    status, old_session = request_api(base, '/api/login', 'POST', old_login)
    assert status == 200
    change = {'currentPassword': credentials['password'], 'newPassword': 'NovaSenhaDeTeste456'}
    status, changed = request_api(base, '/api/account/password', 'PUT', change, other_token)
    assert status == 200
    assert request_api(base, '/api/me', token=old_session['session_cookie'])[0] == 401
    assert request_api(base, '/api/login', 'POST', old_login)[0] == 401
    delete_token = changed.get('session_cookie', other_token)
    assert request_api(base, '/api/account', 'DELETE', {'currentPassword': 'incorreta'}, delete_token)[0] in (400, 401, 403)
    assert request_api(base, '/api/account', 'DELETE', {'currentPassword': change['newPassword']}, delete_token)[0] == 200
    assert request_api(base, '/api/me', token=delete_token)[0] == 401
    assert request_api(base, '/api/login', 'POST', {**old_login, 'password': change['newPassword']})[0] == 401
    print('API: perfil, redações por conta, troca de senha e exclusão conferidos.', flush=True)


def verify_session_expiration(backend, env):
    script = """
from server import SESSION_COOKIE, app, db, session_digest

with app.test_client() as client:
    response = client.post(
        '/api/register', base_url='https://localhost',
        headers={'X-AdaptIA-Request': '1'},
        json={'name': 'Teste expiração', 'email': 'expiracao@example.invalid', 'password': 'SenhaDeTeste123'},
    )
    assert response.status_code == 200
    cookie = client.get_cookie(SESSION_COOKIE, domain='localhost', path='/api')
    assert cookie and cookie.secure and cookie.http_only
    assert client.get('/api/me', base_url='https://localhost').status_code == 200
    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute(
            "UPDATE auth_tokens SET expires_at = now() - interval '1 second' WHERE token = %s",
            (session_digest(cookie.value),),
        )
        assert cursor.rowcount == 1
    assert client.get('/api/me', base_url='https://localhost').status_code == 401
"""
    subprocess.run([sys.executable, '-c', script], cwd=backend, env=env, check=True)
    print('API: cookie seguro sob HTTPS e rejeição após expiração confirmados.', flush=True)


def verify_static_assets(base):
    import gzip

    with urllib.request.urlopen(base, timeout=10) as response:
        assert response.headers['Cache-Control'] == 'no-cache'
        html = response.read().decode()
    assert 'href="/neon-icon.svg"' in html
    with urllib.request.urlopen(base + '/neon-icon.svg', timeout=10) as icon:
        assert 'image/svg+xml' in icon.headers['Content-Type']
        new_icon = icon.read()
    with urllib.request.urlopen(base + '/favicon.svg', timeout=10) as legacy_icon:
        assert legacy_icon.read() == new_icon
    path = re.search(r'<script[^>]+src="(/assets/[^"]+\.js)"', html)[1]

    def read_asset(encoding):
        request = urllib.request.Request(base + path, headers={'Accept-Encoding': encoding})
        with urllib.request.urlopen(request, timeout=10) as response:
            assert 'immutable' in response.headers['Cache-Control']
            assert 'Accept-Encoding' in response.headers['Vary']
            assert 'javascript' in response.headers['Content-Type']
            return response.headers, response.read()

    original_headers, original = read_asset('identity')
    gzip_headers, compressed = read_asset('gzip')
    assert original_headers.get('Content-Encoding') is None
    assert gzip_headers['Content-Encoding'] == 'gzip'
    assert gzip_headers['ETag'] != original_headers['ETag']
    assert gzip.decompress(compressed) == original
    brotli_headers, brotli = read_asset('gzip, br')
    assert brotli_headers['Content-Encoding'] == 'br'
    assert len(brotli) < len(original)
    rejected_headers, uncompressed = read_asset('br;q=0, gzip;q=0')
    assert rejected_headers.get('Content-Encoding') is None and uncompressed == original
    print('HTTP: cache de arquivos versionados, Brotli, gzip e fallback verificados.', flush=True)


def verify_season_rollover(backend, env):
    script = """
from datetime import datetime, timedelta, timezone
from datetime import date
from uuid import uuid4
from psycopg2.extras import Json
from server import app, db, record_session, season_leaderboard
from competition import season_mission

now = datetime.now(timezone.utc)
current = now.date().replace(day=1)
previous = (current - timedelta(days=1)).replace(day=1)
before = datetime.combine(previous, datetime.min.time(), tzinfo=timezone.utc)
answers = [{"bank": "mat", "questionId": "MAT-001", "correct": True}]
with app.app_context():
    connection = db()
    with connection, connection.cursor() as cursor:
        cursor.execute("INSERT INTO users (name,email,password_hash) VALUES (%s,%s,%s) RETURNING id",
                       ("Teste virada", "virada@example.invalid", "unused"))
        user, = cursor.fetchone()
        record_session(cursor, user, before, "ESTUDO", answers)
        assert season_leaderboard(cursor, user, current, current)["me_pos"] is None
        record_session(cursor, user, now, "ESTUDO", answers)
        record_session(cursor, user, now, "ESTUDO", answers)
        for month in (previous, current):
            board = season_leaderboard(cursor, user, month, current)
            assert any(row["isMe"] and row["points"] == 10 for row in board["ranking"])
        cursor.execute("SELECT xp FROM competition_progress WHERE user_id=%s", (user,))
        assert cursor.fetchone()[0] == 12
        for month in range(1, 13):
            chosen = date(2000, month, 1)
            cursor.execute(
                "INSERT INTO study_sessions (user_id,session_id,completed_at,result) VALUES (%s,%s,%s,%s)",
                (user, str(uuid4()), datetime.combine(chosen, datetime.min.time(), tzinfo=timezone.utc),
                 Json({"type": "REVISÃO", "verified": True,
                       "answers": [{"bank": "mat", "questionId": "MAT-001", "subject": "mat",
                                    "topic": "Porcentagem", "difficulty": 2, "correct": True}]})),
            )
            mission = season_mission(cursor, user, chosen)
            assert 0 <= mission["progress"] <= mission["target"]
            assert mission["chapters"][-1]["target"] == mission["target"]
            assert all(chapter["complete"] == (mission["progress"] >= chapter["target"])
                       for chapter in mission["chapters"])
            if month in (2, 4, 10, 12):
                assert mission["progress"] == 1
            if month == 1:
                assert mission["progress"] == 0
            if month == 11:
                assert mission["title"] == "O Olho do Mundo"
"""
    subprocess.run([sys.executable, '-c', script], cwd=backend, env=env, check=True)
    print('API: virada zera o placar, preserva o histórico e volta a pontuar o acerto.', flush=True)


def verify_admin_access(backend, env):
    script = """
from server import app

headers = {"X-AdaptIA-Request": "1"}
email = "admin-temporario@example.invalid"
with app.test_client() as client:
    response = client.post("/api/register", headers=headers,
                           json={"name": "Admin temporário", "email": email, "password": "SenhaTeste123",
                                 "isAdmin": True})
    assert response.status_code == 200 and response.json["user"]["isAdmin"] is False
    assert client.get("/api/admin/overview").status_code == 403
    runner = app.test_cli_runner()
    grant = runner.invoke(args=["admin-access", "grant", email])
    assert grant.exit_code == 0, grant.output
    assert client.get("/api/me").json["user"]["isAdmin"] is True
    overview = client.get("/api/admin/overview")
    assert overview.status_code == 200 and overview.headers["Cache-Control"] == "no-store"
    assert overview.json["accounts"] >= 1 and overview.json["catalog"]["enem"] > 0
    revoke = runner.invoke(args=["admin-access", "revoke", email])
    assert revoke.exit_code == 0, revoke.output
    assert client.get("/api/admin/overview").status_code == 403
"""
    subprocess.run([sys.executable, '-c', script], cwd=backend, env=env, check=True)
    print('API: concessão, revogação em sessão aberta e proteção do painel confirmadas.', flush=True)


def main():
    root = Path(__file__).resolve().parents[1]
    browser = os.environ.get('CHROME_BIN') or shutil.which('google-chrome') or shutil.which('chromium')
    if not browser:
        sys.exit('Instale o Chrome ou Chromium ou defina CHROME_BIN.')
    if not (root / 'dist/index.html').is_file():
        sys.exit('Execute npm run build antes dos testes.')
    with tempfile.TemporaryDirectory(prefix='adaptia-e2e-') as temp:
        directory = Path(temp)
        backend = directory / 'adaptia_server'
        backend.mkdir()
        for name in ('server.py', 'schema.sql', 'competition.py', 'question_keys.json'):
            shutil.copyfile(root / 'adaptia_server' / name, backend / name)
        (directory / 'dist').symlink_to(root / 'dist', target_is_directory=True)
        env = {
            key: value for key, value in os.environ.items()
            if key not in {'DATABASE_URL', 'ADAPTIA_SECURE_COOKIES', 'ADAPTIA_TRUSTED_PROXIES',
                           'NEON_SECURE_COOKIES', 'NEON_TRUSTED_PROXIES'}
        }
        subprocess.run([sys.executable, '-m', 'flask', '--app', 'server', 'init-db'], cwd=backend, env=env, check=True)
        with socket.socket() as listener:
            listener.bind(('127.0.0.1', 0))
            chrome_port = listener.getsockname()[1]
        with (directory / 'flask.log').open('w+') as flask_log, (directory / 'chrome.log').open('w+') as chrome_log:
            server = subprocess.Popen([sys.executable, '-m', 'flask', '--app', 'server', 'run', '--port', '0'], cwd=backend, env=env, stdout=flask_log, stderr=subprocess.STDOUT)
            chrome = subprocess.Popen([browser, '--headless', '--disable-background-networking', '--disable-gpu', '--disable-dev-shm-usage', '--no-first-run', '--remote-debugging-address=127.0.0.1', f'--remote-debugging-port={chrome_port}', f'--user-data-dir={directory / "chrome"}', 'about:blank'], stdout=chrome_log, stderr=subprocess.STDOUT)
            try:
                for _ in range(100):
                    flask_log.seek(0)
                    address = re.search(r'Running on (http://127\.0\.0\.1:\d+)', flask_log.read())
                    if address:
                        break
                    if server.poll() is not None:
                        raise RuntimeError('Flask encerrou antes de iniciar.')
                    time.sleep(.1)
                else:
                    raise RuntimeError('Flask não iniciou a tempo.')

                base = address[1]
                verify_static_assets(base)
                verify_api(base)
                subprocess.run(
                    ['node', str(root / 'tests/browser.cjs'), base, f'http://127.0.0.1:{chrome_port}'],
                    check=True,
                    timeout=180,
                )
                for _ in range(20):
                    status, _ = request_api(base, '/api/login', 'POST', {'email': 'limite@example.invalid'})
                    if status == 429:
                        break
                    assert status == 401
                assert status == 429
                print('API: limite de tentativas confirmado.', flush=True)
                verify_session_expiration(backend, env)
                verify_season_rollover(backend, env)
                verify_admin_access(backend, env)
            except Exception:
                flask_log.seek(0)
                chrome_log.seek(0)
                print(flask_log.read()[-6000:])
                print(chrome_log.read()[-2000:])
                raise
            finally:
                for process in (chrome, server):
                    if process.poll() is None:
                        process.terminate()
                    process.wait(timeout=10)


if __name__ == "__main__":
    main()
