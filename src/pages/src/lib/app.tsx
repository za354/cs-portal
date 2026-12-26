import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { auth, configured, db, getSession, onAuth } from './supabase';

export type Profile = { id: string; full_name: string; email: string; role: 'admin' | 'editor' | 'student'; stage_id: number | null };
type Ctx = {
  user: Profile | null; ready: boolean; reload: () => Promise<void>;
  lang: 'en' | 'ar'; toggleLang: () => void; t: (en: string, ar: string) => string;
  dark: boolean; toggleDark: () => void; toast: (msg: string, bad?: boolean) => void;
};
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);
const pref = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<'en' | 'ar'>(pref('csp.lang') === 'ar' ? 'ar' : 'en');
  const [dark, setDark] = useState(pref('csp.theme') ? pref('csp.theme') === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);

  const reload = useCallback(async () => {
    const s = getSession();
    if (!configured || !s) setUser(null);
    else {
      try { setUser((await db.list<Profile>('profiles', { id: `eq.${s.user.id}` }))[0] ?? null); db.rpc('my_stats').catch(() => {}); } catch { setUser(null); }
    }
    setReady(true);
  }, []);

  useEffect(() => {
    let last = getSession()?.user.id;
    const off = onAuth((s) => { if (s?.user.id !== last) { last = s?.user.id; setReady(false); reload(); } });
    (async () => {
      try { const type = await auth.fromUrl(); if (type !== null || location.hash.startsWith('#access_token')) location.hash = type === 'recovery' ? '#/reset' : '#/dashboard'; }
      catch { location.hash = '#/login'; }
      reload();
    })();
    return () => { off(); };
  }, [reload]);

  useEffect(() => {
    const h = document.documentElement;
    h.lang = lang; h.dir = lang === 'ar' ? 'rtl' : 'ltr'; h.classList.toggle('dark', dark);
    save('csp.lang', lang);
  }, [lang, dark]);
  useEffect(() => { if (msg) { const i = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(i); } }, [msg]);

  const value: Ctx = {
    user, ready, reload, lang, dark,
    t: (en, ar) => (lang === 'ar' ? ar : en),
    toggleLang: () => setLang(lang === 'ar' ? 'en' : 'ar'),
    toggleDark: () => { save('csp.theme', dark ? 'light' : 'dark'); setDark(!dark); },
    toast: (text, bad) => setMsg({ text, bad }),
  };
  return (
    <C.Provider value={value}>
      {children}
      {msg && <div role="status" className={`fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 z-50 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg animate-in ${msg.bad ? 'bg-red-600' : 'bg-emerald-600'}`}>{msg.text}</div>}
    </C.Provider>
  );
}
