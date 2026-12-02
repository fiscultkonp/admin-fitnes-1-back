import json
import os
import hashlib

import psycopg2
import psycopg2.extras

SALT = 'tp_salt_2026'
CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Auth-Token',
    'Content-Type': 'application/json',
}

TABLES = {
    'tools': {
        'table': 'tools',
        'fields': ['slug', 'name', 'category', 'brand_name', 'price', 'deposit', 'power', 'weight', 'image', 'badge',
                   'available', 'total', 'description', 'specs', 'includes', 'sort_order', 'is_active'],
        'json': ['specs', 'includes'],
        'num': ['price', 'deposit', 'available', 'total', 'sort_order'],
        'bool': ['is_active'],
    },
    'categories': {
        'table': 'categories',
        'fields': ['slug', 'label', 'icon', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'kits': {
        'table': 'kits',
        'fields': ['title', 'price', 'old_price', 'icon', 'items', 'note', 'sort_order', 'is_active'],
        'json': ['items'], 'num': ['price', 'old_price', 'sort_order'], 'bool': ['is_active'],
    },
    'advantages': {
        'table': 'advantages',
        'fields': ['icon', 'title', 'text', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'reviews': {
        'table': 'reviews',
        'fields': ['name', 'role', 'initials', 'rating', 'text', 'review_date', 'is_published', 'sort_order'],
        'json': [], 'num': ['rating', 'sort_order'], 'bool': ['is_published'],
    },
    'faq': {
        'table': 'faq',
        'fields': ['question', 'answer', 'kind', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'pricing_tiers': {
        'table': 'pricing_tiers',
        'fields': ['name', 'hint', 'multiplier', 'features', 'popular', 'sort_order', 'is_active'],
        'json': ['features'], 'num': ['sort_order'], 'bool': ['popular', 'is_active'],
    },
    'price_rows': {
        'table': 'price_rows',
        'fields': ['tool', 'day', 'week', 'month', 'deposit', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'delivery_zones': {
        'table': 'delivery_zones',
        'fields': ['zone', 'time', 'price', 'free', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'how_it_works': {
        'table': 'how_it_works',
        'fields': ['step', 'icon', 'title', 'text', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'audience': {
        'table': 'audience',
        'fields': ['icon', 'title', 'text', 'stat', 'sort_order', 'is_active'],
        'json': [], 'num': ['sort_order'], 'bool': ['is_active'],
    },
    'stats': {
        'table': 'stats',
        'fields': ['value', 'suffix', 'label', 'progress', 'sort_order', 'is_active'],
        'json': [], 'num': ['value', 'progress', 'sort_order'], 'bool': ['is_active'],
    },
    'booking_extras': {
        'table': 'booking_extras',
        'fields': ['slug', 'label', 'price', 'sort_order', 'is_active'],
        'json': [], 'num': ['price', 'sort_order'], 'bool': ['is_active'],
    },
    'bookings': {
        'table': 'bookings',
        'fields': ['tool_name', 'customer_name', 'phone', 'email', 'date_from', 'date_to', 'days',
                   'total', 'deposit', 'discount', 'comment', 'status'],
        'json': [], 'num': ['days', 'total', 'deposit', 'discount'], 'bool': [],
    },
    'feedback': {
        'table': 'feedback',
        'fields': ['name', 'phone', 'email', 'subject', 'contact_way', 'message', 'urgent', 'status', 'answer'],
        'json': [], 'num': [], 'bool': ['urgent'],
    },
    'users': {
        'table': 'users',
        'fields': ['email', 'name', 'phone', 'role', 'is_active'],
        'json': [], 'num': [], 'bool': ['is_active'],
    },
}

ADMIN_ONLY = {'users', 'categories', 'pricing_tiers'}


def resp(code, data):
    return {'statusCode': code, 'headers': CORS, 'isBase64Encoded': False, 'body': json.dumps(data, ensure_ascii=False, default=str)}


def esc(v):
    return str(v).replace("'", "''")


def sql_value(cfg, field, value):
    if field in cfg['num']:
        try:
            return str(int(value))
        except (TypeError, ValueError):
            return '0'
    if field in cfg['bool']:
        return 'TRUE' if value in (True, 'true', 1, '1') else 'FALSE'
    if field in cfg['json']:
        return f"'{esc(json.dumps(value if value is not None else [], ensure_ascii=False))}'::jsonb"
    return f"'{esc(value if value is not None else '')}'"


def handler(event: dict, context) -> dict:
    """Админ-панель: CRUD всех секций сайта, заявок, броней и пользователей с проверкой прав."""
    if event.get('httpMethod') == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS, 'isBase64Encoded': False, 'body': ''}

    method = event.get('httpMethod', 'GET')
    params = event.get('queryStringParameters') or {}
    headers = event.get('headers') or {}
    token = headers.get('X-Auth-Token') or headers.get('x-auth-token') or ''
    body = json.loads(event['body']) if event.get('body') else {}

    c = psycopg2.connect(os.environ['DATABASE_URL'])
    cur = c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    cur.execute(
        "SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id "
        f"WHERE s.token = '{esc(token)}' AND s.expires_at > NOW() AND u.is_active = TRUE"
    )
    row = cur.fetchone()
    user = dict(row) if row else None
    if not user or user['role'] not in ('admin', 'manager'):
        c.close()
        return resp(403, {'error': 'Доступ только для сотрудников'})

    entity = params.get('entity', '')

    if params.get('action') == 'dashboard':
        out = {}
        cur.execute("SELECT COUNT(*) AS c FROM bookings")
        out['bookings_total'] = cur.fetchone()['c']
        cur.execute("SELECT COUNT(*) AS c FROM bookings WHERE status = 'new'")
        out['bookings_new'] = cur.fetchone()['c']
        cur.execute("SELECT COALESCE(SUM(total),0) AS s FROM bookings WHERE status IN ('confirmed','done')")
        out['revenue'] = cur.fetchone()['s']
        cur.execute("SELECT COUNT(*) AS c FROM feedback WHERE status = 'new'")
        out['feedback_new'] = cur.fetchone()['c']
        cur.execute("SELECT COUNT(*) AS c FROM feedback")
        out['feedback_total'] = cur.fetchone()['c']
        cur.execute("SELECT COUNT(*) AS c FROM users")
        out['users_total'] = cur.fetchone()['c']
        cur.execute("SELECT COUNT(*) AS c FROM tools WHERE is_active")
        out['tools_total'] = cur.fetchone()['c']
        cur.execute(
            "SELECT tool_name, COUNT(*) AS cnt, COALESCE(SUM(total),0) AS sum FROM bookings "
            "GROUP BY tool_name ORDER BY cnt DESC LIMIT 5"
        )
        out['top_tools'] = [dict(r) for r in cur.fetchall()]
        cur.execute(
            "SELECT id, tool_name, customer_name, phone, date_from, date_to, total, status, created_at "
            "FROM bookings ORDER BY created_at DESC LIMIT 5"
        )
        out['recent_bookings'] = [dict(r) for r in cur.fetchall()]
        c.close()
        return resp(200, out)

    if entity not in TABLES:
        c.close()
        return resp(400, {'error': 'Неизвестный раздел'})
    if entity in ADMIN_ONLY and user['role'] != 'admin' and method != 'GET':
        c.close()
        return resp(403, {'error': 'Изменение доступно только администратору'})

    cfg = TABLES[entity]
    table = cfg['table']

    if method == 'GET':
        cols = ', '.join(['id'] + cfg['fields'])
        order = 'sort_order, id' if 'sort_order' in cfg['fields'] else 'id DESC'
        cur.execute(f"SELECT {cols} FROM {table} ORDER BY {order}")
        items = [dict(r) for r in cur.fetchall()]
        c.close()
        return resp(200, {'items': items})

    if method == 'POST':
        data = body.get('data') or {}
        fields = [f for f in cfg['fields'] if f in data]
        if entity == 'users':
            pw = body.get('data', {}).get('password') or ''
            if len(pw) < 6:
                c.close()
                return resp(400, {'error': 'Пароль от 6 символов'})
            cols = ', '.join(fields + ['password_hash'])
            vals = ', '.join([sql_value(cfg, f, data[f]) for f in fields] +
                             [f"'{hashlib.sha256((pw + SALT).encode()).hexdigest()}'"])
        else:
            if not fields:
                c.close()
                return resp(400, {'error': 'Нет данных для сохранения'})
            cols = ', '.join(fields)
            vals = ', '.join(sql_value(cfg, f, data[f]) for f in fields)
        cur.execute(f"INSERT INTO {table} ({cols}) VALUES ({vals}) RETURNING id")
        new_id = cur.fetchone()['id']
        c.commit()
        c.close()
        return resp(200, {'id': new_id})

    if method == 'PUT':
        item_id = int(body.get('id') or 0)
        data = body.get('data') or {}
        sets = [f"{f} = {sql_value(cfg, f, data[f])}" for f in cfg['fields'] if f in data]
        if entity == 'users' and data.get('password'):
            sets.append(f"password_hash = '{hashlib.sha256((data['password'] + SALT).encode()).hexdigest()}'")
        if not item_id or not sets:
            c.close()
            return resp(400, {'error': 'Нет данных для обновления'})
        cur.execute(f"UPDATE {table} SET {', '.join(sets)} WHERE id = {item_id}")
        c.commit()
        c.close()
        return resp(200, {'ok': True, 'id': item_id})

    if method == 'DELETE':
        if user['role'] != 'admin':
            c.close()
            return resp(403, {'error': 'Удаление доступно только администратору'})
        item_id = int(params.get('id') or body.get('id') or 0)
        if not item_id:
            c.close()
            return resp(400, {'error': 'Не указан элемент'})
        if entity in ('reviews',):
            cur.execute(f"UPDATE reviews SET is_published = FALSE WHERE id = {item_id}")
        elif 'is_active' in cfg['fields']:
            cur.execute(f"UPDATE {table} SET is_active = FALSE WHERE id = {item_id}")
        elif entity in ('bookings', 'feedback'):
            cur.execute(f"UPDATE {table} SET status = 'archived' WHERE id = {item_id}")
        else:
            c.close()
            return resp(400, {'error': 'Этот раздел нельзя очищать'})
        c.commit()
        c.close()
        return resp(200, {'ok': True})

    c.close()
    return resp(405, {'error': 'Метод не поддерживается'})
