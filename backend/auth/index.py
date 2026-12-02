import json
import os
import hashlib
import secrets
from datetime import datetime, timedelta

import psycopg2
import psycopg2.extras

SALT = 'tp_salt_2026'
CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Auth-Token',
    'Content-Type': 'application/json',
}


def resp(code, data):
    return {'statusCode': code, 'headers': CORS, 'isBase64Encoded': False, 'body': json.dumps(data, ensure_ascii=False, default=str)}


def conn():
    return psycopg2.connect(os.environ['DATABASE_URL'])


def esc(v):
    return str(v).replace("'", "''")


def hash_pw(pw):
    return hashlib.sha256((pw + SALT).encode()).hexdigest()


def user_by_token(cur, token):
    if not token:
        return None
    cur.execute(
        "SELECT u.id, u.email, u.name, u.phone, u.role FROM sessions s "
        "JOIN users u ON u.id = s.user_id "
        f"WHERE s.token = '{esc(token)}' AND s.expires_at > NOW() AND u.is_active = TRUE"
    )
    row = cur.fetchone()
    return dict(row) if row else None


def handler(event: dict, context) -> dict:
    """Авторизация: регистрация, вход, выход, профиль текущего пользователя."""
    if event.get('httpMethod') == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS, 'isBase64Encoded': False, 'body': ''}

    params = event.get('queryStringParameters') or {}
    action = params.get('action', 'me')
    headers = event.get('headers') or {}
    token = headers.get('X-Auth-Token') or headers.get('x-auth-token') or ''
    body = {}
    if event.get('body'):
        body = json.loads(event['body'])

    c = conn()
    cur = c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    if action == 'me':
        user = user_by_token(cur, token)
        c.close()
        if not user:
            return resp(401, {'error': 'Не авторизован'})
        return resp(200, {'user': user})

    if action == 'register':
        email = (body.get('email') or '').strip().lower()
        password = body.get('password') or ''
        name = (body.get('name') or '').strip()
        phone = (body.get('phone') or '').strip()
        if not email or len(password) < 6 or len(name) < 2:
            c.close()
            return resp(400, {'error': 'Заполните имя, почту и пароль от 6 символов'})
        cur.execute(f"SELECT id FROM users WHERE email = '{esc(email)}'")
        if cur.fetchone():
            c.close()
            return resp(409, {'error': 'Пользователь с такой почтой уже есть'})
        cur.execute(
            f"INSERT INTO users (email, password_hash, name, phone, role) VALUES "
            f"('{esc(email)}', '{hash_pw(password)}', '{esc(name)}', '{esc(phone)}', 'client') "
            "RETURNING id, email, name, phone, role"
        )
        user = dict(cur.fetchone())
        tok = secrets.token_hex(32)
        exp = (datetime.utcnow() + timedelta(days=30)).strftime('%Y-%m-%d %H:%M:%S')
        cur.execute(f"INSERT INTO sessions (user_id, token, expires_at) VALUES ({user['id']}, '{tok}', '{exp}')")
        c.commit()
        c.close()
        return resp(200, {'user': user, 'token': tok})

    if action == 'login':
        email = (body.get('email') or '').strip().lower()
        password = body.get('password') or ''
        cur.execute(
            f"SELECT id, email, name, phone, role, password_hash FROM users "
            f"WHERE email = '{esc(email)}' AND is_active = TRUE"
        )
        row = cur.fetchone()
        if not row or row['password_hash'] != hash_pw(password):
            c.close()
            return resp(401, {'error': 'Неверная почта или пароль'})
        user = {k: row[k] for k in ('id', 'email', 'name', 'phone', 'role')}
        tok = secrets.token_hex(32)
        exp = (datetime.utcnow() + timedelta(days=30)).strftime('%Y-%m-%d %H:%M:%S')
        cur.execute(f"INSERT INTO sessions (user_id, token, expires_at) VALUES ({user['id']}, '{tok}', '{exp}')")
        c.commit()
        c.close()
        return resp(200, {'user': user, 'token': tok})

    if action == 'logout':
        if token:
            cur.execute(f"UPDATE sessions SET expires_at = NOW() WHERE token = '{esc(token)}'")
            c.commit()
        c.close()
        return resp(200, {'ok': True})

    if action == 'profile':
        user = user_by_token(cur, token)
        if not user:
            c.close()
            return resp(401, {'error': 'Не авторизован'})
        name = (body.get('name') or user['name']).strip()
        phone = (body.get('phone') or '').strip()
        cur.execute(
            f"UPDATE users SET name = '{esc(name)}', phone = '{esc(phone)}' WHERE id = {user['id']} "
            "RETURNING id, email, name, phone, role"
        )
        updated = dict(cur.fetchone())
        c.commit()
        c.close()
        return resp(200, {'user': updated})

    c.close()
    return resp(400, {'error': 'Неизвестное действие'})
