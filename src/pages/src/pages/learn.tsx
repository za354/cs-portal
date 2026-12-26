import { useFocus } from '../lib/focus';
import { StageRoad } from './road';
import { LessonList } from './lessons';
import { Locker } from './locker';
import { CourseTabs } from './course';
import { COURSES } from '../lib/courses';
import { useState } from 'react';
import { LuBookOpen, LuCheck, LuExternalLink } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db, term } from '../lib/supabase';
import { Load, Page, Tabs, useData, Empty } from '../components/ui';
import { ResourceCard, useFavorites, TYPES } from '../components/resources';
import { go } from '../lib/router';
import { STAGES } from './home';

export function Subjects({ stage }: { stage?: string }) {
  const { t, lang, user } = useApp();
  const n = Number(stage) || user?.stage_id || 1;
  const q = useData(() => db.list('subjects', { stage_id: `eq.${n}`, published: 'is.true', order: 'course.asc,sort_order.asc,name.asc' }), [n]);
  return (
    <Page title={t('Academic subjects', 'المواد الدراسية')} sub={t('Subjects, videos and free books by course.', 'المواد والمحاضرات والكتب المجانية حسب الكورس.')}>
      <Tabs items={STAGES.map(([i, en, ar]) => [String(i), t(en, ar)])} value={String(n)} onChange={(v) => go(`/subjects/${v}`)} />
      <Load q={q}>{(rows) => <>{[1, 2].map((c) => {
        const list = rows.filter((s) => s.course === c);
        return (
          <section key={c} className="mb-8">
            <h2 className="mb-3 text-xl font-extrabold">{c === 1 ? t('First course', 'الكورس الأول') : t('Second course', 'الكورس الثاني')}</h2>
            {list.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((s) => <a key={s.id} href={`#/subject/${s.id}`} className="card card-hover"><span className="icon-box mb-3"><LuBookOpen /></span><h3 className="font-bold" dir="auto">{lang === 'ar' && s.name_ar ? s.name_ar : s.name}</h3><p className="mt-1 text-sm text-muted" dir="auto">{s.description}</p></a>)}</div> : <Empty />}
          </section>
        );
      })}</>}</Load>
    </Page>
  );
}

export function Subject({ id }: { id: string }) {
  const { t, lang } = useApp();
  const [tab, setTab] = useState('all');
  const q = useData(async () => {
    const [s, res, quizzes] = await Promise.all([
      db.list('subjects', { id: `eq.${id}` }),
      db.list('resources', { subject_id: `eq.${id}`, published: 'is.true', order: 'created_at.desc' }),
      db.list('quizzes', { subject_id: `eq.${id}`, published: 'is.true' }),
    ]);
    if (!s[0]) throw new Error('Subject not found');
    return { s: s[0], res, quizzes };
  }, [id]);
  const fav = useFavorites();
  return (
    <Load q={q}>{({ s, res, quizzes }) => {
      const course = COURSES[s.name];
      if (course) return (
        <Page title={lang === 'ar' && s.name_ar ? s.name_ar : s.name} actions={<a className="btn-ghost" href="#/academy">{t('Back to roadmap', 'العودة للرود ماب')}</a>}>
          <div className="mx-auto max-w-2xl"><CourseTabs key={s.id} subject={s} course={course} resources={res} />
          {quizzes.length > 0 && <><h2 className="mb-3 mt-8 text-xl font-extrabold">{t('Practice quizzes', 'اختبارات تدريبية')}</h2><div className="flex flex-wrap gap-2">{quizzes.map((z) => <a key={z.id} className="btn" href={`#/quiz/${z.id}`}>{z.title}</a>)}</div></>}</div>
        </Page>
      );
      const shown = res.filter((r) => tab === 'all' || r.type === tab);
      const types = [...new Set(res.map((r) => r.type))];
      return (
        <Page title={lang === 'ar' && s.name_ar ? s.name_ar : s.name} sub={s.description} actions={<a className="btn-ghost" href="#/academy">{t('Back to roadmap', 'العودة للرود ماب')}</a>}>
          <LessonList subject={s} />
          <Locker subjectId={s.id} />
          <Tabs items={[['all', t('All', 'الكل')], ...types.map((k) => [k, t(...TYPES[k])] as [string, string])]} value={tab} onChange={setTab} />
          {shown.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shown.map((r) => <ResourceCard key={r.id} r={r} fav={fav} />)}</div> : <Empty />}
          {quizzes.length > 0 && <><h2 className="mb-3 mt-8 text-xl font-extrabold">{t('Practice quizzes', 'اختبارات تدريبية')}</h2><div className="flex flex-wrap gap-2">{quizzes.map((z) => <a key={z.id} className="btn" href={`#/quiz/${z.id}`}>{z.title}</a>)}</div></>}
        </Page>
      );
    }}</Load>
  );
}

export function Library({ initial = '' }: { initial?: string }) {
  const { t, lang, user } = useApp();
  const [f, setF] = useState({ q: initial, stage: '', subject: '', type: '', sort: 'created_at.desc', fav: false });
  const fav = useFavorites();
  const subs = useData(() => db.list('subjects', { order: 'name.asc' }), []);
  const q = useData(() => {
    const s = term(f.q);
    return db.list('resources', {
      published: 'is.true', order: f.sort, limit: 200, stage_id: f.stage && `eq.${f.stage}`, subject_id: f.subject && `eq.${f.subject}`, type: f.type && `eq.${f.type}`,
      or: s ? `(title.ilike.*${s}*,description.ilike.*${s}*)` : undefined,
    });
  }, [f.q, f.stage, f.subject, f.type, f.sort]);
  const rows = q.data && (f.fav ? q.data.filter((r) => fav.set.has(r.id)) : q.data);
  const sel = (key: 'stage' | 'subject' | 'type' | 'sort', label: string, opts: [string, string][]) => (
    <select className="input" aria-label={label} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value, ...(key === 'stage' ? { subject: '' } : {}) })}>
      {key !== 'sort' && <option value="">{label}</option>}{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <Page title={t('Digital Library', 'المكتبة الرقمية')}>
      <div className="card mb-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <input className="input sm:col-span-2 lg:col-span-5" placeholder={t('Search the library', 'ابحث في المكتبة')} aria-label={t('Search the library', 'ابحث في المكتبة')} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        {sel('stage', t('All stages', 'كل المراحل'), STAGES.map(([n, en, ar]) => [String(n), t(en, ar)]))}
        {sel('subject', t('All subjects', 'كل المواد'), (subs.data ?? []).filter((s) => !f.stage || String(s.stage_id) === f.stage).map((s) => [s.id, lang === 'ar' && s.name_ar ? s.name_ar : s.name]))}
        {sel('type', t('All types', 'كل الأنواع'), Object.entries(TYPES).map(([k, v]) => [k, t(...v)]))}
        {sel('sort', '', [['created_at.desc', t('Newest', 'الأحدث')], ['title.asc', t('Title A–Z', 'حسب العنوان')]])}
        {user && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={f.fav} onChange={(e) => setF({ ...f, fav: e.target.checked })} />{t('Favorites only', 'المفضلة فقط')}</label>}
      </div>
      <Load q={{ ...q, data: rows }} empty={t('No resources match.', 'لا توجد نتائج.')}>{(list) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((r) => <ResourceCard key={r.id} r={r} fav={fav} />)}</div>}</Load>
    </Page>
  );
}

export function Search({ query }: { query: string }) {
  const { t } = useApp();
  const s = term(query);
  const q = useData(async () => (s ? db.list('subjects', { or: `(name.ilike.*${s}*,name_ar.ilike.*${s}*,description.ilike.*${s}*)` }) : []), [s]);
  return (
    <>
      <Page title={`${t('Results for', 'نتائج البحث عن')} “${query}”`}>
        <h2 className="mb-3 font-extrabold">{t('Subjects', 'المواد')}</h2>
        <Load q={q} empty={t('No matching subjects.', 'لا توجد مواد مطابقة.')}>{(rows) => <ul className="card divide-y divide-line">{rows.map((x) => <li key={x.id}><a className="block py-2 font-semibold text-primary" href={`#/subject/${x.id}`}>{x.name}</a></li>)}</ul>}</Load>
      </Page>
      <Library key={query} initial={query} />
    </>
  );
}

export function Academy({ id }: { id?: string }) {
  const { t, user, toast } = useApp();
  const [level, setLevel] = useState('beginner');
  const focused = useFocus();
  const q = useData(async () => {
    const [paths, items, done] = await Promise.all([
      db.list('learning_paths', { order: 'sort_order.asc' }),
      db.list('path_items', { order: 'sort_order.asc', limit: 1000 }),
      user ? db.list('path_progress', { limit: 1000 }) : Promise.resolve([]),
    ]);
    return { paths, items, done: new Set(done.map((d) => d.item_id)) };
  }, [user?.id]);
  async function toggle(item: string, on: boolean) {
    if (!user) return go('/login');
    try {
      if (on) await db.remove('path_progress', { item_id: `eq.${item}`, user_id: `eq.${user.id}` });
      else await db.insert('path_progress', { item_id: item });
      q.reload();
    } catch (e: any) { toast(e.message, true); }
  }
  const kinds: Record<string, string> = { video: t('Video', 'فيديو'), resource: t('Resource', 'مورد'), exercise: t('Exercise', 'تمرين'), project: t('Project', 'مشروع') };
  return (
    <Load q={q}>{({ paths: every, items, done }) => {
      // in focus mode only our own roadmaps (sort_order below zero) are listed
      const own = every.filter((x) => x.sort_order < 0);
      const paths = focused && own.length ? own : every;
      const pct = (pid: string) => { const all = items.filter((i) => i.path_id === pid); return all.length ? Math.round((100 * all.filter((i) => done.has(i.id)).length) / all.length) : 0; };
      const p = paths.find((x) => x.id === id);
      const Bar = ({ v }: { v: number }) => <div className="mt-3"><div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-linear-to-r from-primary to-cyan transition-all" style={{ width: `${v}%` }} /></div><p className="mt-1 text-xs text-muted">{v}% {t('complete', 'مكتمل')}</p></div>;
      if (!p) return <Page title={t('Roadmap', 'الرود ماب')} sub={t('Press a stage to see its subjects.', 'اضغط على المرحلة حتى تشوف موادها.')}>
        <StageRoad paths={every} />
        {!focused && <><h2 className="mb-3 mt-10 text-xl font-extrabold">{t('Learning paths', 'مسارات التعلم')}</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{paths.map((x) => <a key={x.id} href={`#/academy/${x.id}`} className="card card-hover"><h2 className="text-lg font-bold" dir="ltr">{x.title}</h2><p className="text-sm text-muted" dir="auto">{x.description}</p><Bar v={pct(x.id)} /></a>)}</div></>}
      </Page>;
      const list = items.filter((i) => i.path_id === p.id && i.level === level);
      return (
        <Page title={p.title} sub={p.description} actions={<a className="btn-ghost" href="#/academy">{t('All paths', 'كل المسارات')}</a>}>
          <div className="mb-5"><Bar v={pct(p.id)} /></div>
          <Tabs items={[['beginner', t('Beginner', 'مبتدئ')], ['intermediate', t('Intermediate', 'متوسط')], ['advanced', t('Advanced', 'متقدم')]]} value={level} onChange={setLevel} />
          {list.length ? <ul className="space-y-2">{list.map((i) => <li key={i.id} className="card flex items-center gap-3">
            <button onClick={() => toggle(i.id, done.has(i.id))} aria-pressed={done.has(i.id)} aria-label={t('Mark complete', 'تم الإنجاز')} className={`grid size-7 shrink-0 place-items-center rounded-lg border-2 ${done.has(i.id) ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-line'}`}>{done.has(i.id) && <LuCheck />}</button>
            <div className="min-w-0 flex-1"><p className="text-xs font-bold text-primary">{kinds[i.kind]}</p><p className="font-semibold" dir="auto">{i.title}</p>{i.description && <p className="text-sm text-muted">{i.description}</p>}</div>
            {i.url && <a className="icon-btn" href={i.url} target="_blank" rel="noopener noreferrer" aria-label={t('Open', 'فتح')}><LuExternalLink /></a>}
          </li>)}</ul> : <Empty />}
        </Page>
      );
    }}</Load>
  );
}
