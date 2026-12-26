import { useState } from 'react';
import { LuCheck, LuChevronLeft, LuChevronRight, LuPlay, LuRotateCcw } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, Page, useData, Empty } from '../components/ui';
import { LESSONS, type Lesson } from '../lib/lessons';

const KEY = 'csp.lessons';
const passed = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const yt = (s: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(s)}`;

export function LessonList({ subject }: { subject: any }) {
  const { t } = useApp();
  const list = LESSONS[subject.name];
  if (!list) return null;
  const done = passed();
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-xl font-extrabold">{t('Lectures', 'المحاضرات')}</h2>
      <ol className="space-y-2">{list.map((l, i) => <li key={l.title}><a href={`#/subject/${subject.id}/${i + 1}`} className="card card-hover flex items-center gap-3 py-3!">
        <span className={`grid size-8 shrink-0 place-items-center rounded-full font-bold ${done.includes(`${subject.name}:${i}`) ? 'bg-emerald-500 text-white' : 'border-2 border-line'}`}>{done.includes(`${subject.name}:${i}`) ? <LuCheck /> : i + 1}</span>
        <span className="font-semibold" dir="rtl">{l.title}</span></a></li>)}</ol>
    </section>
  );
}

/** Runs the example one line at a time: highlighted line, memory and screen. */
function Simulation({ l }: { l: Lesson }) {
  const { t } = useApp();
  const [n, setN] = useState(-1);
  const s = l.steps[n];
  const last = n === l.steps.length - 1;
  return (
    <div className="space-y-2">
      <ol className="card overflow-x-auto p-2! font-mono text-sm" dir="ltr">{l.code.map((c, i) => <li key={i} aria-current={s?.line === i + 1} className={`whitespace-pre rounded px-2 ${s?.line === i + 1 ? 'bg-primary text-white' : ''}`}>{c}</li>)}</ol>
      <p className="min-h-12 font-semibold" role="status" dir="rtl">{s ? s.note : t('Press Run to watch the program line by line.', 'اضغط "شغّل" وشوف البرنامج ينفذ سطراً سطراً.')}</p>
      <div className="grid grid-cols-2 gap-2">
        <div className="card p-3!"><p className="text-xs text-muted">{t('Memory', 'الذاكرة')}</p>{s && Object.entries(s.vars).map(([k, v]) => <p key={k} className="font-mono" dir="ltr">{k} = <b>{v}</b></p>)}</div>
        <div className="rounded-2xl bg-navy p-3 text-white"><p className="text-xs opacity-60">{t('Screen', 'الشاشة')}</p><pre className="whitespace-pre-wrap font-mono text-sm" dir="ltr" data-testid="screen">{s?.out}</pre></div>
      </div>
      <button className="btn" onClick={() => setN(last ? -1 : n + 1)}>{last ? <LuRotateCcw /> : <LuPlay />}{last ? t('Again', 'من جديد') : n < 0 ? t('Run', 'شغّل') : t('Next step', 'الخطوة التالية')}</button>
    </div>
  );
}

function LessonQuiz({ l, onPass }: { l: Lesson; onPass: () => void }) {
  const { t } = useApp();
  const [picked, setPicked] = useState<Record<number, number>>({});
  const answered = Object.keys(picked).length === l.quiz.length;
  const score = l.quiz.filter((q, i) => picked[i] === q.a).length;
  function choose(i: number, k: number) {
    if (i in picked) return;
    const p = { ...picked, [i]: k };
    setPicked(p);
    if (Object.keys(p).length === l.quiz.length && l.quiz.filter((q, x) => p[x] === q.a).length >= 3) onPass();
  }
  return (
    <div className="space-y-3" dir="rtl">
      {l.quiz.map((q, i) => <fieldset key={i} className="card"><legend className="sr-only">{q.q}</legend><p className="mb-2 font-bold">{i + 1}. {q.q}</p>
        <div className="space-y-1">{q.options.map((o, k) => {
          const show = i in picked, right = show && k === q.a, wrong = show && picked[i] === k && k !== q.a;
          return <button key={k} type="button" onClick={() => choose(i, k)} className={`block w-full rounded-xl border px-3 py-2 text-start ${right ? 'border-emerald-500 bg-emerald-500/15' : wrong ? 'border-red-500 bg-red-500/15' : 'border-line'}`}><bdi>{o}</bdi>{right ? ' ✔' : wrong ? ' ✘' : ''}</button>;
        })}</div></fieldset>)}
      {answered && <div className="card text-center" role="status"><p className="text-lg font-extrabold">{t('Score', 'النتيجة')}: {score}/{l.quiz.length}</p><p>{score >= 3 ? 'أحسنت! خلصت المحاضرة 🎉' : 'راجع المحاكاة وحاول مرة ثانية.'}</p><button className="btn-ghost mt-2" onClick={() => setPicked({})}><LuRotateCcw />{t('Try again', 'إعادة المحاولة')}</button></div>}
    </div>
  );
}

export function LessonPage({ subjectId, n }: { subjectId: string; n: number }) {
  const { t } = useApp();
  const q = useData(async () => (await db.list('subjects', { id: `eq.${subjectId}` }))[0] ?? null, [subjectId]);
  return (
    <Load q={q}>{(s) => {
      const list = LESSONS[s?.name] ?? [], l = list[n - 1];
      if (!l) return <Page title={t('Lecture', 'المحاضرة')}><Empty /></Page>;
      const save = () => { const k = `${s.name}:${n - 1}`, d = passed(); if (!d.includes(k)) try { localStorage.setItem(KEY, JSON.stringify([...d, k])); } catch { /* ignore */ } };
      const Head = ({ i, en, ar }: { i: string; en: string; ar: string }) => <h2 className="mb-2 mt-7 flex items-center gap-2 text-xl font-extrabold"><span className="grid size-8 place-items-center rounded-full bg-primary text-base text-white">{i}</span>{t(en, ar)}</h2>;
      return (
        <Page title={l.title} sub={l.idea} actions={<a className="btn-ghost" href={`#/subject/${s.id}`}>{t('All lectures', 'كل المحاضرات')}</a>}>
          <div className="mx-auto max-w-2xl" key={n}>
            <Head i="1" en="Watch" ar="شاهد" />
            <a className="btn" href={yt(l.search)} target="_blank" rel="noopener noreferrer"><LuPlay />{t('Videos for this lecture on YouTube', 'فيديوهات هذه المحاضرة على يوتيوب')}</a>
            <Head i="2" en="Simulate" ar="جرّب" /><Simulation l={l} />
            <Head i="3" en="Test yourself" ar="اختبر نفسك" /><LessonQuiz l={l} onPass={save} />
            <p className="card mt-6 border-cyan!" dir="rtl">💡 <b>نصيحة:</b> {l.tip}</p>
            <div className="mt-4 flex justify-between">
              {n > 1 ? <a className="btn-ghost" href={`#/subject/${s.id}/${n - 1}`}><LuChevronRight />{t('Previous', 'السابقة')}</a> : <span />}
              {n < list.length && <a className="btn" href={`#/subject/${s.id}/${n + 1}`}>{t('Next lecture', 'المحاضرة التالية')}<LuChevronLeft /></a>}
            </div>
          </div>
        </Page>
      );
    }}</Load>
  );
}
