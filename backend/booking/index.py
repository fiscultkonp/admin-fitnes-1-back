import json
import os
from datetime import datetime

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
        "SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id "
        f"WHERE s.token = '{esc(token)}' AND s.expires_at > NOW() AND u.is_active = TRUE"
    )
    row = cur.fetchone()
    return dict(row) if row else None


def handler(event: dict, context) -> dict:
    """Бронирование инструмента на диапазон дат: создание, просмотр своих броней, занятые даты."""
    if event.get('httpMethod') == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS, 'isBase64Encoded': False, 'body': ''}

    method = event.get('httpMethod', 'GET')
    params = event.get('queryStringParameters') or {}
    headers = event.get('headers') or {}
    token = headers.get('X-Auth-Token') or headers.get('x-auth-token') or ''
    body = json.loads(event['body']) if event.get('body') else {}

    c = psycopg2.connect(os.environ['DATABASE_URL'])
    cur = c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
    user = user_by_token(cur, token)

    if method == 'GET':
        action = params.get('action', 'my')
        if action == 'busy':
            tool_id = int(params.get('tool_id') or 0)
            cur.execute(
                "SELECT date_from, date_to FROM bookings "
                f"WHERE tool_id = {tool_id} AND status IN ('new','confirmed') AND date_to >= CURRENT_DATE"
            )
            items = [dict(r) for r in cur.fetchall()]
            c.close()
            return resp(200, {'items': items})
        if not user:
            c.close()
            return resp(401, {'error': 'Не авторизован'})
        cur.execute(
            "SELECT id, tool_name, customer_name, phone, email, date_from, date_to, days, extras, "
            f"total, deposit, discount, comment, status, created_at FROM bookings WHERE user_id = {user['id']} "
            "ORDER BY created_at DESC"
        )
        items = [dict(r) for r in cur.fetchall()]
        c.close()
        return resp(200, {'items': items})

    if method == 'POST':
        name = (body.get('customer_name') or '').strip()
        phone = (body.get('phone') or '').strip()
        date_from = (body.get('date_from') or '').strip()
        date_to = (body.get('date_to') or '').strip()
        tool_id = body.get('tool_id')
        if len(name) < 2 or len(''.join(ch for ch in phone if ch.isdigit())) < 10:
            c.close()
            return resp(400, {'error': 'Укажите имя и телефон'})
        if not date_from or not date_to:
            c.close()
            return resp(400, {'error': 'Выберите даты аренды'})
        try:
            d1 = datetime.strptime(date_from, '%Y-%m-%d').date()
            d2 = datetime.strptime(date_to, '%Y-%m-%d').date()
        except ValueError:
            c.close()
            return resp(400, {'error': 'Неверный формат дат'})
        if d2 < d1:
            c.close()
            return resp(400, {'error': 'Дата окончания раньше начала'})

        days = (d2 - d1).days + 1
        tool_name = (body.get('tool_name') or '').strip()
        deposit = int(body.get('deposit') or 0)
        price = 0
        if tool_id:
            cur.execute(f"SELECT id, name, price, deposit, available FROM tools WHERE id = {int(tool_id)}")
            t = cur.fetchone()
            if not t:
                c.close()
                return resp(404, {'error': 'Инструмент не найден'})
            tool_name = t['name']
            price = t['price']
            deposit = t['deposit']
            cur.execute(
                f"SELECT COUNT(*) AS cnt FROM bookings WHERE tool_id = {int(tool_id)} "
                "AND status IN ('new','confirmed') "
                f"AND date_from <= '{esc(date_to)}' AND date_to >= '{esc(date_from)}'"
            )
            busy = cur.fetchone()['cnt']
            if busy >= t['available']:
                c.close()
                return resp(409, {'error': 'На эти даты весь инструмент уже забронирован'})

        discount = 20 if days >= 8 else (10 if days >= 3 else 0)
        extras = body.get('extras') or []
        extras_sum = 0
        if extras:
            slugs = ','.join(f"'{esc(s)}'" for s in extras)
            cur.execute(f"SELECT COALESCE(SUM(price),0) AS s FROM booking_extras WHERE slug IN ({slugs})")
            extras_sum = int(cur.fetchone()['s'])
        total = round(price * days * (1 - discount / 100)) + extras_sum

        uid = user['id'] if user else None
        cur.execute(
            "INSERT INTO bookings (user_id, tool_id, tool_name, customer_name, phone, email, date_from, date_to, "
            "days, extras, total, deposit, discount, comment, status) VALUES ("
            f"{uid if uid else 'NULL'}, {int(tool_id) if tool_id else 'NULL'}, '{esc(tool_name)}', '{esc(name)}', "
            f"'{esc(phone)}', '{esc(body.get('email') or '')}', '{esc(date_from)}', '{esc(date_to)}', {days}, "
            f"'{esc(json.dumps(extras, ensure_ascii=False))}'::jsonb, {total}, {deposit}, {discount}, "
            f"'{esc(body.get('comment') or '')}', 'new') RETURNING id, tool_name, days, total, deposit, discount, status"
        )
        created = dict(cur.fetchone())
        c.commit()
        c.close()
        return resp(200, {'booking': created})

    c.close()
    return resp(405, {'error': 'Метод не поддерживается'})
