import json
import os

import psycopg2
import psycopg2.extras

CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Auth-Token',
    'Content-Type': 'application/json',
}


def resp(code, data):
    return {'statusCode': code, 'headers': CORS, 'isBase64Encoded': False, 'body': json.dumps(data, ensure_ascii=False, default=str)}


def esc(v):
    return str(v).replace("'", "''")


def user_by_token(cur, token):
    if not token:
        return None
    cur.execute(
        "SELECT u.id, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id "
        f"WHERE s.token = '{esc(token)}' AND s.expires_at > NOW() AND u.is_active = TRUE"
    )
    row = cur.fetchone()
    return dict(row) if row else None


def handler(event: dict, context) -> dict:
    """Обратная связь: приём заявок с сайта и список своих обращений."""
    if event.get('httpMethod') == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS, 'isBase64Encoded': False, 'body': ''}

    method = event.get('httpMethod', 'GET')
    headers = event.get('headers') or {}
    token = headers.get('X-Auth-Token') or headers.get('x-auth-token') or ''
    body = json.loads(event['body']) if event.get('body') else {}

    c = psycopg2.connect(os.environ['DATABASE_URL'])
    cur = c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    user = user_by_token(cur, token)

    if method == 'GET':
        if not user:
            c.close()
            return resp(401, {'error': 'Не авторизован'})
        cur.execute(
            "SELECT id, name, phone, email, subject, contact_way, message, urgent, status, answer, created_at "
            f"FROM feedback WHERE user_id = {user['id']} ORDER BY created_at DESC"
        )
        items = [dict(r) for r in cur.fetchall()]
        c.close()
        return resp(200, {'items': items})

    if method == 'POST':
        name = (body.get('name') or '').strip()
        phone = (body.get('phone') or '').strip()
        message = (body.get('message') or '').strip()
        email = (body.get('email') or '').strip()
        if len(name) < 2:
            c.close()
            return resp(400, {'error': 'Укажите имя'})
        if len(''.join(ch for ch in phone if ch.isdigit())) < 10:
            c.close()
            return resp(400, {'error': 'Укажите телефон из 10–11 цифр'})
        if len(message) < 10:
            c.close()
            return resp(400, {'error': 'Опишите задачу подробнее'})

        uid = user['id'] if user else None
        urgent = 'TRUE' if body.get('urgent') else 'FALSE'
        cur.execute(
            "INSERT INTO feedback (user_id, name, phone, email, subject, contact_way, message, urgent) VALUES ("
            f"{uid if uid else 'NULL'}, '{esc(name)}', '{esc(phone)}', '{esc(email)}', "
            f"'{esc(body.get('subject') or 'other')}', '{esc(body.get('contact_way') or 'call')}', "
            f"'{esc(message)}', {urgent}) RETURNING id, name, status, urgent, created_at"
        )
        created = dict(cur.fetchone())
        c.commit()
        c.close()
        return resp(200, {'feedback': created})

    c.close()
    return resp(405, {'error': 'Метод не поддерживается'})
