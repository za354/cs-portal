import { useEffect, useState } from 'react';
import { LuMenu, LuX, LuMoon, LuSun, LuSearch, LuBell, LuUser, LuCodeXml, LuLanguages } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { configured, db, term } from '../lib/supabase';
import { go } from '../lib/router';

export const NAV: [string, string, string][] = [
  ['', 'Home', 'الرئيسية'], ['subjects', 'Subjects', 'المواد'], ['academy', 'Academy', 'الأكاديمية'], ['library', 'Library', 'المكتبة'],
  ['quizzes', 'Quizzes', 'الاختبارات'], ['projects', 'Projects', 'المشاريع'], ['news', 'News', 'الأخبار'], ['planner', 'Planner', 'المنظّم'], ['fun', 'Zone', 'الزاوية'],
  ['career', 'Careers', 'المهن'], ['support', 'Support', 'الدعم'], ['about', 'About', 'حول'],
];
export const Logo = () => (
  <a href="#/" className="flex items-center gap-2 shrink-0"><span className="grid size-9 place-items-center rounded-xl bg-linear-to-br from-primary to-cyan text-white"><LuCodeXml /></span><span className="font-extrabold text-lg whitespace-nowrap" dir="ltr">CS Portal</span></a>
);

function SearchBox() {
  const { t } = useApp();
  const [v, setV] = useState('');
  const [hits, setHits] = useState<{ label: string; to: string }[]>([]);
  useEffect(() => {
    const s = term(v);
    if (s.length < 2 || !configured) { setHits([]); return; }
    let live = true;
    const i = setTimeout(async () => {
      try {
        const [subs, res] = await Promise.all([
          db.list('subjects', { or: `(name.ilike.*${s}*,name_ar.ilike.*${s}*)`, limit: 4 }),
          db.list('resources', { title: `ilike.*${s}*`, limit: 5 }),
        ]);
        if (live) setHits([...subs.map((x) => ({ label: x.name, to: `/subject/${x.id}` })), ...res.map((x) => ({ label: x.title, to: `/search?q=${encodeURIComponent(x.title)}` }))]);
      } catch { if (live) setHits([]); }
    }, 250);
    return () => { live = false; clearTimeout(i); };
  }, [v]);
  const open = (to: string) => { setV(''); setHits([]); go(to); };
  return (
    <form role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); if (v.trim()) open(`/search?q=${encodeURIComponent(v.trim())}`); }}>
      <LuSearch className="absolute top-3 start-3 text-muted" />
      <input className="input ps-9!" value={v} onChange={(e) => setV(e.target.value)} placeholder={t('Search subjects and resources', 'ابحث في المواد والموارد')} aria-label={t('Search', 'بحث')} />
      {hits.length > 0 && <ul className="absolute z-40 mt-1 w-full card p-1!">{hits.map((h, i) => <li key={i}><button type="button" className="w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-primary/10" onClick={() => open(h.to)}>{h.label}</button></li>)}</ul>}
    </form>
  );
}

export function Header({ page, unread }: { page: string; unread: number }) {
  const { t, user, dark, toggleDark, toggleLang, lang } = useApp();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [page]);
  const links = NAV.map(([p, en, ar]) => <a key={p} href={`#/${p}`} aria-current={page === p ? 'page' : undefined} className={`nav ${page === p ? 'nav-on' : ''}`}>{t(en, ar)}</a>);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-1 px-3 py-2">
        <button className="icon-btn lg:hidden" aria-label={t('Menu', 'القائمة')} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <LuX /> : <LuMenu />}</button>
        <Logo />
        <div className="hidden md:block mx-4 flex-1"><SearchBox /></div>
        <div className="ms-auto flex items-center">
          <button className="icon-btn" onClick={toggleLang} aria-label={lang === 'en' ? 'العربية' : 'English'}><LuLanguages /></button>
          <button className="icon-btn" onClick={toggleDark} aria-label={t('Toggle dark mode', 'الوضع الليلي')}>{dark ? <LuSun /> : <LuMoon />}</button>
          <a className="icon-btn relative" href="#/notifications" aria-label={`${t('Notifications', 'الإشعارات')} (${unread})`}><LuBell />{unread > 0 && <span className="absolute top-0 end-0 min-w-4 rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}</a>
          <a className="icon-btn" href={user ? '#/dashboard' : '#/login'} aria-label={user ? t('My dashboard', 'لوحتي') : t('Sign in', 'تسجيل الدخول')}><LuUser /></a>
        </div>
      </div>
      <nav className="mx-auto hidden max-w-6xl gap-1 px-3 pb-2 lg:flex">{links}</nav>
      {open && <div className="lg:hidden border-t border-line p-3 space-y-3 max-h-[75vh] overflow-y-auto"><div className="md:hidden"><SearchBox /></div><nav className="grid grid-cols-2 gap-1">{links}</nav></div>}
    </header>
  );
}

export function Footer() {
  const { t } = useApp();
  return (
    <footer className="mt-12 bg-navy text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 sm:grid-cols-3">
        <div><p className="text-lg font-extrabold text-white">CS Portal</p><p className="text-sm">{t('Computer Science Department – Student Platform', 'قسم علوم الحاسوب – منصة الطلبة')}</p><p className="mt-2 text-sm text-cyan">Learn. Code. Innovate. Succeed.</p></div>
        <nav className="grid grid-cols-2 gap-1 text-sm">{NAV.map(([p, en, ar]) => <a key={p} href={`#/${p}`} className="hover:text-white">{t(en, ar)}</a>)}</nav>
        <div className="text-sm"><p className="font-bold text-white">Designed &amp; Developed by Zahraa Sameer</p><p className="mt-2">{t('An independent student initiative. Not an official university website.', 'مبادرة طلابية مستقلة، وليست موقعاً رسمياً للجامعة.')}</p></div>
      </div>
    </footer>
  );
}
