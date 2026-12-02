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

SECTIONS = {
    'categories': "SELECT id, slug, label, icon FROM categories WHERE is_active ORDER BY sort_order, id",
    'tools': "SELECT id, slug, name, category, brand_name, price, deposit, power, weight, image, badge, available, total, description, specs, includes FROM tools WHERE is_active ORDER BY sort_order, id",
    'kits': "SELECT id, title, price, old_price, icon, items, note FROM kits WHERE is_active ORDER BY sort_order, id",
    'advantages': "SELECT id, icon, title, text FROM advantages WHERE is_active ORDER BY sort_order, id",
    'reviews': "SELECT id, name, role, initials, rating, text, review_date FROM reviews WHERE is_published ORDER BY sort_order, id",
    'faq': "SELECT id, question, answer, kind FROM faq WHERE is_active AND kind = 'faq' ORDER BY sort_order, id",
    'terms': "SELECT id, question, answer, kind FROM faq WHERE is_active AND kind = 'terms' ORDER BY sort_order, id",
    'pricing_tiers': "SELECT id, name, hint, multiplier, features, popular FROM pricing_tiers WHERE is_active ORDER BY sort_order, id",
    'price_rows': "SELECT id, tool, day, week, month, deposit FROM price_rows WHERE is_active ORDER BY sort_order, id",
    'delivery_zones': "SELECT id, zone, time, price, free FROM delivery_zones WHERE is_active ORDER BY sort_order, id",
    'how_it_works': "SELECT id, step, icon, title, text FROM how_it_works WHERE is_active ORDER BY sort_order, id",
    'audience': "SELECT id, icon, title, text, stat FROM audience WHERE is_active ORDER BY sort_order, id",
    'stats': "SELECT id, value, suffix, label, progress FROM stats WHERE is_active ORDER BY sort_order, id",
    'booking_extras': "SELECT id, slug, label, price FROM booking_extras WHERE is_active ORDER BY sort_order, id",
}


def resp(code, data):
    return {'statusCode': code, 'headers': CORS, 'isBase64Encoded': False, 'body': json.dumps(data, ensure_ascii=False, default=str)}


def handler(event: dict, context) -> dict:
    """Публичное чтение контента всех секций сайта из базы данных."""
    if event.get('httpMethod') == 'OPTIONS':
        return {'statusCode': 200, 'headers': CORS, 'isBase64Encoded': False, 'body': ''}

    params = event.get('queryStringParameters') or {}
    section = params.get('section')

    c = psycopg2.connect(os.environ['DATABASE_URL'])
    cur = c.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    if section and section in SECTIONS:
        cur.execute(SECTIONS[section])
        data = [dict(r) for r in cur.fetchall()]
        c.close()
        return resp(200, {'items': data})

    out = {}
    for key, sql in SECTIONS.items():
        cur.execute(sql)
        out[key] = [dict(r) for r in cur.fetchall()]

    cur.execute("SELECT key, value FROM site_settings")
    out['settings'] = {r['key']: r['value'] for r in cur.fetchall()}
    c.close()
    return resp(200, out)
