"""LOCAL TEST SERVER: a minimal Supabase look-alike over a real PostgreSQL, so RLS is enforced."""
import json, re, subprocess, os, uuid, mimetypes
from flask import Flask, request, jsonify, send_file, send_from_directory
DB = os.environ.get('PGURL', 'postgresql://postgres@127.0.0.1:5499/csp')
ROOT = os.path.join(os.path.dirname(__file__), '..')
app = Flask(__name__)
BLOBS, TOKENS = {}, {}

def lit(v): return "'" + str(v).replace("'", "''") + "'"
def ident(v):
    assert re.fullmatch(r'[a-z_]+', v), v
    return v
def run(sql, uid=None, raw=False):
    head = '' if raw else f"begin; set local role {'authenticated' if uid else 'anon'}; set local request.jwt.claim.sub = {lit(uid or '')}; "
    p = subprocess.run(['psql', DB, '-qAt', '-v', 'ON_ERROR_STOP=1'], input=head + sql + ('' if raw else '; commit;'), capture_output=True, text=True)
    if p.returncode: raise ValueError(re.sub(r'^.*?ERROR:\s*', '', p.stderr.split('\n')[0]))
    return p.stdout.strip()
def uid(): return TOKENS.get(request.headers.get('Authorization', '')[7:])
@app.errorhandler(ValueError)
def bad(e): return jsonify(message=str(e)), 400

def cond(col, expr):
    op, val = expr.split('.', 1)
    c = ident(col)
    if op == 'eq': return f"{c} = {lit(val)}"
    if op == 'gte': return f"{c} >= {lit(val)}"
    if op == 'is': return f"{c} is {ident(val)}"
    if op == 'ilike': return f"{c} ilike {lit(val.replace('*', '%'))}"
    raise ValueError('unsupported filter ' + op)
def where():
    out = []
    for k, v in request.args.items():
        if k in ('select', 'order', 'limit'): continue
        if k == 'or': out.append('(' + ' or '.join(cond(*x.split('.', 1)) for x in v[1:-1].split(',')) + ')')
        else: out.append(cond(k, v))
    return ' where ' + ' and '.join(out) if out else ''

@app.route('/rest/v1/<table>', methods=['GET', 'POST', 'PATCH', 'DELETE'])
def rest(table):
    t = 'public.' + ident(table)
    rep = 'return=representation' in request.headers.get('Prefer', '')
    if request.method == 'GET':
        order = ','.join(' '.join([ident(p[0])] + [{'asc': 'asc', 'desc': 'desc', 'nullslast': 'nulls last'}[x] for x in p[1:]]) for p in (s.split('.') for s in request.args.get('order', '').split(',') if s))
        sql = f"select * from {t}{where()}" + (f" order by {order}" if order else '') + (f" limit {int(request.args['limit'])}" if 'limit' in request.args else '')
        return app.response_class(run(f"select coalesce(json_agg(x), '[]') from ({sql}) x", uid()), mimetype='application/json')
    if request.method in ('POST', 'PATCH'):
        row = request.get_json(force=True)
        cols = [ident(c) for c in row]
        rec = f"json_populate_record(null::{t}, {lit(json.dumps(row))})"
        if request.method == 'POST': sql = f"insert into {t} ({','.join(cols)}) select {','.join(cols)} from {rec}"
        else: sql = f"update {t} set {','.join(f'{c} = (select {c} from {rec})' for c in cols)}" + where()
    else: sql = f"delete from {t}{where()}"
    if not rep:
        run(sql, uid()); return '', 201
    ret = f" returning {t.split('.')[1]}.*"
    return app.response_class(run(f"with x as ({sql}{ret}) select coalesce(json_agg(x), '[]') from x", uid()), mimetype='application/json')

@app.post('/rest/v1/rpc/<fn>')
def rpc(fn):
    args = ', '.join(f"{ident(k)} => {lit(json.dumps(v) if isinstance(v, (dict, list)) else v)}" for k, v in (request.get_json(silent=True) or {}).items())
    return app.response_class(run(f"select public.{ident(fn)}({args})", uid()), mimetype='application/json')

def session(user):
    tok = uuid.uuid4().hex; TOKENS[tok] = user['id']
    return jsonify(access_token=tok, refresh_token=tok, expires_in=3600, user=user)
@app.post('/auth/v1/signup')
def signup():
    d = request.get_json()
    out = run(f"insert into auth.users(email,password,raw_user_meta_data) values ({lit(d['email'])},{lit(d['password'])},{lit(json.dumps(d.get('data', {})))}) returning id", raw=True)
    return session({'id': out, 'email': d['email']})
@app.post('/auth/v1/token')
def login():
    d = request.get_json()
    out = run(f"select id from auth.users where email={lit(d.get('email'))} and password={lit(d.get('password'))}", raw=True)
    if not out: return jsonify(error_description='Invalid login credentials'), 400
    return session({'id': out, 'email': d['email']})
@app.post('/auth/v1/logout')
def logout(): TOKENS.pop(request.headers.get('Authorization', '')[7:], None); return '', 204

@app.route('/storage/v1/object/<bucket>/<path:name>', methods=['POST', 'DELETE'])
def store(bucket, name):
    if request.method == 'POST':
        run(f"insert into storage.objects values ({lit(bucket)},{lit(name)})", uid()); BLOBS[bucket, name] = (request.get_data(), request.content_type)
    else: run(f"delete from storage.objects where bucket_id={lit(bucket)} and name={lit(name)}", uid()); BLOBS.pop((bucket, name), None)
    return jsonify(Key=name)
@app.get('/storage/v1/object/public/<bucket>/<path:name>')
def public(bucket, name):
    data, ct = BLOBS[bucket, name]
    h = {'Content-Disposition': 'attachment'} if 'download' in request.args else {}
    return app.response_class(data, mimetype=ct, headers=h)

@app.get('/')
@app.get('/<path:p>')
def static_files(p='index.html'): return send_from_directory(os.path.abspath(os.path.join(ROOT, 'dist')), p)
if __name__ == '__main__': app.run(port=5055, threaded=True)
