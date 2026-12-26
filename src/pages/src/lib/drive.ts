// Students' files in their own Google Drive. The drive.file scope only lets the site see files it created itself.
import { GOOGLE_CLIENT_ID } from './google';

const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const API = 'https://www.googleapis.com/drive/v3/files';
export const driveOn = !!GOOGLE_CLIENT_ID.trim();

/** Load Google's sign-in script ahead of the click, so the popup is not blocked. */
export function loadGoogle(): Promise<void> {
  const w = window as any;
  if (w.google?.accounts?.oauth2) return Promise.resolve();
  return (w.__gis ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = () => resolve();
    s.onerror = () => { w.__gis = null; s.remove(); reject(new Error('Google could not be reached')); };
    document.head.appendChild(s);
  }));
}

const slot = (user: string) => `csp.drive.${user}`;
export function savedToken(user: string): string {
  try { const t = JSON.parse(sessionStorage.getItem(slot(user)) ?? 'null'); return t && t.until > Date.now() ? t.token : ''; } catch { return ''; }
}
export const forget = (user: string) => { try { sessionStorage.removeItem(slot(user)); } catch { /* storage blocked */ } };

export function connect(user: string): Promise<string> {
  const google = (window as any).google;
  if (!google?.accounts?.oauth2) return loadGoogle().then(() => { throw new Error('Press the button again'); });
  return new Promise((resolve, reject) => {
    google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID.trim(), scope: SCOPE, prompt: '',
      callback: (r: any) => {
        if (r.error || !r.access_token || !String(r.scope).includes(SCOPE)) return reject(new Error('Google Drive access was not granted'));
        try { sessionStorage.setItem(slot(user), JSON.stringify({ token: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 })); } catch { /* storage blocked */ }
        resolve(r.access_token);
      },
      error_callback: () => reject(new Error('The Google window was closed or blocked')),
    }).requestAccessToken();
  });
}

export class Expired extends Error {}
async function call(token: string, url: string, init: RequestInit = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers } });
  if (r.status === 401) throw new Expired('Connect Google Drive again');
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error?.message ?? `Google Drive error (${r.status})`);
  return r;
}

export const drive = {
  async list(token: string, subject: string): Promise<any[]> {
    const q = `appProperties has { key='csSubject' and value='${subject.replace(/[^\w-]/g, '')}' } and trashed=false`;
    const r = await call(token, `${API}?${new URLSearchParams({ q, orderBy: 'createdTime desc', pageSize: '200', fields: 'files(id,name,size)' })}`);
    return (await r.json()).files;
  },
  async add(token: string, subject: string, file: File) {
    const start = await call(token, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
      method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({ name: file.name, appProperties: { csSubject: subject } }),
    });
    const to = start.headers.get('Location');
    if (!to) throw new Error('Google Drive did not accept the upload');
    await call(token, to, { method: 'PUT', body: file });
  },
  blob: async (token: string, id: string) => (await call(token, `${API}/${id}?alt=media`)).blob(),
  trash: (token: string, id: string) => call(token, `${API}/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) }),
};
