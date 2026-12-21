# CR-576 read-only probe. Credentials come from env (PROBE_EMAIL / PROBE_PASS); never stored.
import os, sys, json, collections, requests
B = os.environ['API_BASE'].rstrip('/')
def run(email, pw, frm, to):
    r = requests.post(B + '/api/v1/auth/vendoremployee/common-login', json={'email': email, 'password': pw}, timeout=60)
    j = r.json() if r.headers.get('content-type','').startswith('application/json') else {}
    tok = j.get('token')
    out = {'login_http': r.status_code, 'login_has_token': bool(tok), 'assign_food_menu': (j.get('employee') or j.get('user') or {}).get('assign_food_menu') if isinstance(j, dict) else None}
    if not tok:
        out['login_keys'] = list(j.keys())[:15]; out['msg'] = str(j.get('message'))[:120]; return out
    H = {'Authorization': 'Bearer ' + tok}
    r = requests.post(B + '/api/v1/vendoremployee/daily-order-report-details-combined', json={'from': frm, 'to': to}, headers=H, timeout=120)
    out['list_http'] = r.status_code
    d = r.json()
    days = d.get('daily_reports') or []
    rows = [x for dd in days for x in (dd.get('report') or [])]
    out['days'] = len(days); out['rows'] = len(rows)
    out['top_keys'] = list(d.keys())
    out['has_food_for_all'] = all('food_for' in x for x in rows) if rows else None
    out['null_or_blank'] = sum(1 for x in rows if x.get('food_for') in (None, ''))
    out['food_for_counts'] = dict(collections.Counter(repr(x.get('food_for')) for x in rows))
    out['source_counts'] = dict(collections.Counter(x.get('source') for x in rows))
    out['by_source_food_for'] = {k: dict(v) for k, v in {s: collections.Counter(x.get('food_for') for x in rows if x.get('source') == s) for s in set(x.get('source') for x in rows)}.items()}
    out['by_payment_method_food_for'] = {k: dict(v) for k, v in {s: collections.Counter(x.get('food_for') for x in rows if x.get('payment_method') == s) for s in set(x.get('payment_method') for x in rows)}.items()}
    out['platform_vs_food_for'] = dict(collections.Counter((x.get('order_plateform'), x.get('food_for')) .__repr__() for x in rows if x.get('order_plateform') is not None))
    out['sample_rows'] = [{k: x.get(k) for k in ('order_id', 'restaurant_order_id', 'source', 'food_name', 'food_for', 'order_amount_raw', 'payment_method', 'f_order_status', 'order_plateform', 'order_type')} for x in rows[:5]]
    r = requests.post(B + '/api/v1/vendoremployee/daily-order-report-excel-export-combined', json={'from': frm, 'to': to}, headers=H, timeout=120)
    out['excel_http'] = r.status_code; out['excel_ctype'] = r.headers.get('content-type'); out['excel_bytes'] = len(r.content)
    if r.content[:2] == b'PK':
        import io, zipfile, re
        z = zipfile.ZipFile(io.BytesIO(r.content)); ss = z.read('xl/sharedStrings.xml').decode('utf8', 'ignore') if 'xl/sharedStrings.xml' in z.namelist() else ''
        out['excel_has_Food_Menu_string'] = 'Food Menu' in ss
        sh = z.read('xl/worksheets/sheet1.xml').decode('utf8', 'ignore')
        out['excel_first_row_cells'] = len(re.findall(r'<c ', sh.split('</row>')[0]))
    elif r.headers.get('content-type','').startswith('application/json'):
        out['excel_json_keys'] = list(r.json().keys())
    return out
if __name__ == '__main__':
    print(json.dumps(run(os.environ['PROBE_EMAIL'], os.environ['PROBE_PASS'], sys.argv[1], sys.argv[2]), indent=2, default=str))
