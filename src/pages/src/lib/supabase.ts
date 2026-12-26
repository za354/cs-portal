// Small typed client for Supabase's Auth, REST and Storage HTTP APIs (no SDK dependency).
declare const process: { env: { SUPABASE_URL: string; SUPABASE_ANON_KEY: string } };
export const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_ANON_KEY;
export const configured = Boolean(URL_ && KEY);

export type Session = { access_token: string; refresh_token: string; expires_at: number; user: { id: string; email: string } };
const STORE = 'csp.session';
let session: Session | null = null;
try { session = JSON.parse(localStorage.getItem(STORE) || 'null'); } catch { /* storage unavailable */ }
const listeners = new Set<(s: Session | null) => void>();
export const onAuth = (f: (s: Session | null) => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const getSession = () => session;
function setSession(d: any) {
  session = d?.access_token
    ? { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at ?? Math.floor(Date.now() / 1000) + Number(d.expires_in ?? 3600), user: d.user }
    : null;
  try { session ? localStorage.setItem(STORE, JSON.stringify(session)) : localStorage.removeItem(STORE); } catch { /* ignore */ }
  listeners.forEach((f) => f(session));
}

async function parse(r: Response) {
  const text = await r.text();
  let body: any = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { message: text }; }
  if (!r.ok) throw new Error(body?.msg || body?.error_description || body?.message || `Request failed (${r.status})`);
  return body;
}

let refreshing: Promise<void> | null = null;
async function token(): Promise<string> {
  if (session && session.expires_at - 60 < Date.now() / 1000) {
    refreshing ??= fetch(`${URL_}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: session.refresh_token }),
    }).then(parse).then(setSession).catch(() => setSession(null)).finally(() => { refreshing = null; });
    await refreshing;
  }
  return session?.access_token ?? KEY;
}
async function call(path: string, init: RequestInit & { headers?: Record<string, string> } = {}) {
  const t = await token();
  return parse(await fetch(URL_ + path, { ...init, headers: { apikey: KEY, Authorization: `Bearer ${t}`, ...init.headers } }));
}
const json = (method: string, body: unknown, headers: Record<string, string> = {}): RequestInit & { headers: Record<string, string> } =>
  ({ method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...headers } });

const here = () => location.origin + location.pathname;
export const auth = {
  async signUp(email: string, password: string, data: object) {
    const d = await call(`/auth/v1/signup?redirect_to=${encodeURIComponent(here())}`, json('POST', { email, password, data }));
    if (d?.access_token) setSession(d);
    return Boolean(d?.access_token); // false => e-mail confirmation required
  },
  async signIn(email: string, password: string) { setSession(await call('/auth/v1/token?grant_type=password', json('POST', { email, password }))); },
  async signOut() { try { await call('/auth/v1/logout', { method: 'POST' }); } catch { /* token may be expired */ } setSession(null); },
  recover: (email: string) => call(`/auth/v1/recover?redirect_to=${encodeURIComponent(here())}`, json('POST', { email })),
  updatePassword: (password: string) => call('/auth/v1/user', json('PUT', { password })),
  /** Handles the links Supabase e-mails (confirmation and password reset). */
  async fromUrl(): Promise<string | null> {
    const p = new URLSearchParams(location.hash.slice(1));
    if (!p.get('access_token')) return null;
    const access_token = p.get('access_token')!;
    const user = await parse(await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: KEY, Authorization: `Bearer ${access_token}` } }));
    setSession({ access_token, refresh_token: p.get('refresh_token'), expires_in: p.get('expires_in'), user });
    return p.get('type');
  },
};

type Row = Record<string, any>;
export type Query = Record<string, string | number | undefined>;
const qs = (q: Query) => new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();
const changed = (rows: Row[]) => { if (!rows?.length) throw new Error('Nothing was changed. You may not have permission.'); return rows; };
const REP = { Prefer: 'return=representation' };

export const db = {
  list: <T = any>(table: string, q: Query = {}): Promise<T[]> => call(`/rest/v1/${table}?${qs({ select: '*', ...q })}`),
  insert: (table: string, row: Row) => call(`/rest/v1/${table}`, json('POST', row)),
  update: (table: string, match: Query, patch: Row) => call(`/rest/v1/${table}?${qs(match)}`, json('PATCH', patch, REP)).then(changed),
  remove: (table: string, match: Query) => call(`/rest/v1/${table}?${qs(match)}`, { method: 'DELETE', headers: REP }).then(changed),
  rpc: <T = any>(fn: string, args: Row = {}): Promise<T> => call(`/rest/v1/rpc/${fn}`, json('POST', args)),
};

export const storage = {
  async upload(bucket: 'materials' | 'screenshots', file: File, folder = 'files') {
    const max = bucket === 'materials' ? 25 : 3;
    if (file.size > max * 1024 * 1024) throw new Error(`File is larger than ${max} MB`);
    const path = `${folder}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await call(`/storage/v1/object/${bucket}/${path}`, { method: 'POST', body: file, headers: { 'Content-Type': file.type || 'application/octet-stream' } });
    return path;
  },
  url: (bucket: string, path: string) => `${URL_}/storage/v1/object/public/${bucket}/${path}`,
  remove: (bucket: string, path: string) => call(`/storage/v1/object/${bucket}/${path}`, { method: 'DELETE' }),
};
/** Strip characters that have a meaning inside PostgREST filters. */
export const term = (s: string) => s.replace(/[,()*%\\:"]/g, ' ').trim();
