import { useCallback, useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { LuLoaderCircle, LuInbox, LuTriangleAlert } from 'react-icons/lu';
import { useApp } from '../lib/app';

/** Loads data and exposes loading / error / reload. */
export function useData<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setError('');
    fn().then((d) => live && setData(d)).catch((e) => live && setError(e.message));
    return () => { live = false; };
  }, [...deps, tick]);
  return { data, error, reload: useCallback(() => setTick((n) => n + 1), []) };
}

export function Load<T>({ q, empty, children }: { q: { data?: T; error: string; reload: () => void }; empty?: string; children: (d: T) => ReactNode }) {
  const { t } = useApp();
  if (q.error) return <div className="card text-center"><LuTriangleAlert className="mx-auto mb-2 size-7 text-red-500" /><p>{q.error}</p><button className="btn-ghost mt-3" onClick={q.reload}>{t('Try again', 'أعد المحاولة')}</button></div>;
  if (q.data === undefined) return <div className="flex justify-center py-12" role="status" aria-label="Loading"><LuLoaderCircle className="size-7 animate-spin text-primary" /></div>;
  if (Array.isArray(q.data) && !q.data.length) return <Empty text={empty} />;
  return <>{children(q.data)}</>;
}
export function Empty({ text }: { text?: string }) {
  const { t } = useApp();
  return <div className="card text-center text-muted"><LuInbox className="mx-auto mb-2 size-7" />{text ?? t('Nothing here yet.', 'لا يوجد محتوى بعد.')}</div>;
}
export const Page = ({ title, sub, actions, children }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode }) => (
  <main className="mx-auto max-w-6xl px-4 py-8 animate-in">
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl sm:text-3xl font-extrabold">{title}</h1>{sub && <p className="mt-1 text-muted">{sub}</p>}</div>
      {actions}
    </div>
    {children}
  </main>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm font-semibold"><span className="mb-1 block">{label}</span>{children}</label>
);
export function Tabs({ items, value, onChange }: { items: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="mb-5 flex gap-2 overflow-x-auto pb-1" role="tablist">
      {items.map(([v, l]) => <button key={v} role="tab" aria-selected={v === value} onClick={() => onChange(v)} className={`chip ${v === value ? 'chip-on' : ''}`}>{l}</button>)}
    </div>
  );
}
/** Form wrapper: disables while saving and reports errors. */
export function Form({ onSubmit, submit, children, className = '' }: { onSubmit: (f: FormData, el: HTMLFormElement) => Promise<unknown>; submit: string; children: ReactNode; className?: string }) {
  const { toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function handle(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    setBusy(true); setError('');
    try { await onSubmit(new FormData(el), el); }
    catch (x: any) { setError(x.message); toast(x.message, true); }
    finally { setBusy(false); }
  }
  return (
    <form onSubmit={handle} className={`space-y-4 ${className}`}>
      {children}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      <button className="btn" disabled={busy}>{busy && <LuLoaderCircle className="size-4 animate-spin" />}{submit}</button>
    </form>
  );
}
export function NeedLogin({ children }: { children: ReactNode }) {
  const { user, ready, t } = useApp();
  if (!ready) return <Page title="…"><div /></Page>;
  if (!user) return <Page title={t('Sign in required', 'يلزم تسجيل الدخول')}><div className="card"><p className="mb-4">{t('Create a free student account or sign in to use this page.', 'أنشئ حساب طالب أو سجّل الدخول لاستخدام هذه الصفحة.')}</p><a className="btn" href="#/login">{t('Sign in', 'تسجيل الدخول')}</a></div></Page>;
  return <>{children}</>;
}
export const when = (s: string, lang: string, time = false) =>
  new Date(s.length === 10 ? s + 'T00:00' : s).toLocaleString(lang === 'ar' ? 'ar-IQ' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', ...(time && s.length > 10 ? { hour: '2-digit', minute: '2-digit' } : {}) });
