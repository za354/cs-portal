import { LuBookOpen, LuGraduationCap, LuLibrary, LuListChecks, LuRocket, LuCalendarDays, LuArrowRight, LuBriefcase } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, useData, when } from '../components/ui';
import { ResourceCard, useFavorites } from '../components/resources';

export const STAGES: [number, string, string][] = [[1, 'First Stage', 'المرحلة الأولى'], [2, 'Second Stage', 'المرحلة الثانية'], [3, 'Third Stage', 'المرحلة الثالثة'], [4, 'Fourth Stage', 'المرحلة الرابعة']];

export default function Home() {
  const { t, lang, user } = useApp();
  const news = useData(() => db.list('announcements', { published: 'is.true', order: 'created_at.desc', limit: 3 }), []);
  const events = useData(() => db.list('announcements', { published: 'is.true', event_date: `gte.${new Date().toLocaleDateString('en-CA')}`, order: 'event_date.asc', limit: 4 }), []);
  const featured = useData(() => db.list('resources', { published: 'is.true', order: 'created_at.desc', limit: 3 }), []);
  const fav = useFavorites();
  const quick: [string, typeof LuBookOpen, string, string][] = [
    ['subjects', LuBookOpen, 'Subjects', 'المواد الدراسية'], ['library', LuLibrary, 'Digital Library', 'المكتبة الرقمية'], ['academy', LuRocket, 'Learning Academy', 'أكاديمية التعلم'],
    ['quizzes', LuListChecks, 'Online Quizzes', 'اختبارات إلكترونية'], ['planner', LuCalendarDays, 'Study Planner', 'منظّم الدراسة'], ['career', LuBriefcase, 'Career Center', 'مركز المهن'],
  ];
  const H = ({ children, to }: { children: string; to: string }) => <div className="mb-4 mt-12 flex items-center justify-between"><h2 className="text-xl sm:text-2xl font-extrabold">{children}</h2><a href={`#/${to}`} className="flex items-center gap-1 text-sm font-bold text-primary">{t('View all', 'عرض الكل')}<LuArrowRight className="rtl:rotate-180" /></a></div>;
  return (
    <main className="animate-in">
      <section className="hero text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="mb-3 inline-block rounded-full bg-white/10 px-3 py-1 text-sm">{t('Computer Science Department – Student Platform', 'قسم علوم الحاسوب – منصة الطلبة')}</p>
          <h1 className="max-w-2xl text-4xl sm:text-6xl font-extrabold leading-tight">{t('Welcome to Your CS World!', 'أهلاً بك في عالم علوم الحاسوب!')}</h1>
          <p className="mt-4 max-w-xl text-lg text-slate-200">{t('Your knowledge, your future, your journey starts here.', 'معرفتك ومستقبلك ورحلتك تبدأ من هنا.')}</p>
          <div className="mt-7 flex flex-wrap gap-3"><a className="btn" href="#/subjects">{t('Explore subjects', 'تصفّح المواد')}</a><a className="btn bg-white/10! hover:bg-white/20!" href={user ? '#/dashboard' : '#/login'}>{user ? t('My dashboard', 'لوحتي') : t('Create your account', 'أنشئ حسابك')}</a></div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">{quick.map(([to, I, en, ar]) => <a key={to} href={`#/${to}`} className="card card-hover text-center"><I className="mx-auto mb-2 size-7 text-primary" /><span className="text-sm font-bold">{t(en, ar)}</span></a>)}</div>
        <section className="card mt-12"><h2 className="text-xl font-extrabold">{t('One place for the whole department', 'مكان واحد لكل طلبة القسم')}</h2><p className="mt-2 text-muted">{t('CS Portal brings lectures, programming paths, quizzes, projects, announcements and career guidance together for students of all four Computer Science stages.', 'تجمع CS Portal المحاضرات ومسارات البرمجة والاختبارات والمشاريع والإعلانات والإرشاد المهني لطلبة المراحل الأربع في علوم الحاسوب.')}</p></section>
        <H to="subjects">{t('Academic stages', 'المراحل الدراسية')}</H>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{STAGES.map(([n, en, ar]) => <a key={n} href={`#/subjects/${n}`} className="card card-hover"><span className="icon-box mb-3"><LuGraduationCap /></span><p className="font-bold">{t(en, ar)}</p></a>)}</div>
        <H to="news">{t('Latest announcements', 'آخر الإعلانات')}</H>
        <Load q={news}>{(rows) => <div className="grid gap-3 md:grid-cols-3">{rows.map((a) => <a href="#/news" key={a.id} className="card card-hover"><p className="text-xs font-bold text-primary">{when(a.created_at, lang)}</p><h3 className="font-bold" dir="auto">{a.title}</h3><p className="mt-1 line-clamp-2 text-sm text-muted" dir="auto">{a.body}</p></a>)}</div>}</Load>
        <H to="library">{t('Featured resources', 'موارد مختارة')}</H>
        <Load q={featured}>{(rows) => <div className="grid gap-3 md:grid-cols-3">{rows.map((r) => <ResourceCard key={r.id} r={r} fav={fav} />)}</div>}</Load>
        <H to="news">{t('Upcoming events', 'الفعاليات القادمة')}</H>
        <Load q={events} empty={t('No upcoming events.', 'لا توجد فعاليات قادمة.')}>{(rows) => <ul className="card divide-y divide-line">{rows.map((e) => <li key={e.id} className="flex items-center gap-3 py-3"><LuCalendarDays className="shrink-0 text-cyan" /><span className="flex-1 font-semibold" dir="auto">{e.title}</span><span className="text-sm text-muted">{when(e.event_date, lang)}</span></li>)}</ul>}</Load>
        <section className="card mt-12 text-center"><p className="text-sm text-muted">{t('Platform information', 'معلومات المنصة')}</p><p className="font-bold">Designed &amp; Developed by Zahraa Sameer</p><a href="#/about" className="text-sm font-bold text-primary">{t('About the developer', 'عن المطوّرة')}</a></section>
      </div>
    </main>
  );
}
