import { useEffect, useRef, useState } from 'react';
import { LuClock, LuCircleCheck, LuCircleX } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, Page, useData, NeedLogin, Empty, when } from '../components/ui';
import { STAGES } from './home';

export function Quizzes() {
  const { t, lang, user } = useApp();
  const q = useData(async () => {
    const [quizzes, subjects] = await Promise.all([db.list('quizzes', { published: 'is.true', order: 'title.asc' }), db.list('subjects', { published: 'is.true' })]);
    return { quizzes, subjects: new Map(subjects.map((s) => [s.id, s])) };
  }, []);
  const results = useData(async () => (user ? db.list('quiz_results', { order: 'created_at.desc', limit: 20 }) : []), [user?.id]);
  const [stage, setStage] = useState('');
  return (
    <Page title={t('Online quizzes', 'الاختبارات الإلكترونية')} actions={<select className="input w-auto!" aria-label={t('Stage', 'المرحلة')} value={stage} onChange={(e) => setStage(e.target.value)}><option value="">{t('All stages', 'كل المراحل')}</option>{STAGES.map(([n, en, ar]) => <option key={n} value={n}>{t(en, ar)}</option>)}</select>}>
      <Load q={q}>{({ quizzes, subjects }) => {
        const list = quizzes.filter((z) => subjects.has(z.subject_id) && (!stage || String(subjects.get(z.subject_id).stage_id) === stage));
        return list.length ? <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((z) => <a key={z.id} href={`#/quiz/${z.id}`} className="card card-hover"><p className="text-xs font-bold text-primary" dir="auto">{subjects.get(z.subject_id).name}</p><h2 className="font-bold" dir="auto">{z.title}</h2><p className="mt-2 text-sm text-muted">{z.question_count} {t('questions', 'أسئلة')} · {z.duration_minutes} {t('min', 'دقيقة')}</p></a>)}</div> : <Empty />;
      }}</Load>
      {user && <><h2 className="mb-3 mt-8 text-xl font-extrabold">{t('My previous results', 'نتائجي السابقة')}</h2><Load q={results}>{(rows) => <ul className="card divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex justify-between gap-3 py-3"><span dir="auto">{r.quiz_title}<span className="block text-xs text-muted">{when(r.created_at, lang, true)}</span></span><b>{r.score}/{r.total}</b></li>)}</ul>}</Load></>}
    </Page>
  );
}

export function TakeQuiz({ id }: { id: string }) {
  return <NeedLogin><Runner id={id} /></NeedLogin>;
}
function Runner({ id }: { id: string }) {
  const { t, toast } = useApp();
  const [att, setAtt] = useState<any>(null);
  const [result, setResult] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const latest = useRef(answers); latest.current = answers;
  const sending = useRef(false);

  async function start() {
    setBusy(true);
    try { const a = await db.rpc('start_quiz', { p_quiz: id }); setAnswers({}); setResult(null); setLeft(a.seconds); sending.current = false; setAtt(a); }
    catch (e: any) { toast(e.message, true); }
    setBusy(false);
  }
  async function submit() {
    if (sending.current) return;
    sending.current = true; setBusy(true);
    try { setResult(await db.rpc('submit_quiz', { p_attempt: att.attempt_id, p_answers: latest.current })); window.scrollTo(0, 0); }
    catch (e: any) { sending.current = false; toast(e.message, true); }
    setBusy(false);
  }
  useEffect(() => {
    if (!att || result) return;
    const end = Date.now() + att.seconds * 1000;
    const i = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (!s) { clearInterval(i); submit(); }
    }, 500);
    return () => clearInterval(i);
  }, [att, result]);

  if (result) return (
    <Page title={`${t('Your score', 'نتيجتك')}: ${result.score}/${result.total}`} sub={`${result.total ? Math.round((100 * result.score) / result.total) : 0}%${result.late ? ' · ' + t('Submitted after time ran out', 'أُرسل بعد انتهاء الوقت') : ''}`}
      actions={<div className="flex gap-2"><button className="btn" onClick={start}>{t('Try again', 'أعد المحاولة')}</button><a className="btn-ghost" href="#/quizzes">{t('All quizzes', 'كل الاختبارات')}</a></div>}>
      <ol className="space-y-3">{result.review.map((r: any, i: number) => <li key={i} className="card">
        <p className="flex gap-2 font-bold">{r.chosen === r.correct ? <LuCircleCheck className="mt-1 shrink-0 text-emerald-500" /> : <LuCircleX className="mt-1 shrink-0 text-red-500" />}<span dir="auto">{r.prompt}</span></p>
        <ul className="mt-2 space-y-1 text-sm">{r.options.map((o: string, k: number) => <li key={k} dir="auto" className={`rounded-lg px-3 py-1.5 ${k === r.correct ? 'bg-emerald-500/15 font-semibold' : k === r.chosen ? 'bg-red-500/15' : ''}`}>{o}{k === r.correct && ' ✓'}{k === r.chosen && ` (${t('your answer', 'إجابتك')})`}</li>)}</ul>
        {r.explanation && <p className="mt-2 text-sm text-muted" dir="auto">{r.explanation}</p>}
      </li>)}</ol>
    </Page>
  );
  if (!att) return <Page title={t('Ready?', 'مستعد؟')} sub={t('The timer starts when you press Start and the quiz submits itself at zero.', 'يبدأ المؤقت عند الضغط على ابدأ، ويُرسل الاختبار تلقائياً عند انتهاء الوقت.')}><button className="btn" disabled={busy} onClick={start}>{t('Start quiz', 'ابدأ الاختبار')}</button></Page>;
  return (
    <Page title={att.title}>
      <div className="sticky top-16 lg:top-28 z-20 card mb-4 flex justify-between font-bold"><span>{Object.keys(answers).length}/{att.questions.length} {t('answered', 'مُجاب')}</span><span role="timer" className={`flex items-center gap-2 ${left < 30 ? 'text-red-500' : ''}`} dir="ltr"><LuClock />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></div>
      <ol className="space-y-3">{att.questions.map((q: any, i: number) => <li key={q.id} className="card"><fieldset><legend className="mb-2 font-bold" dir="auto">{i + 1}. {q.prompt}</legend>{q.options.map((o: string, k: number) => <label key={k} className={`mb-1 flex cursor-pointer gap-3 rounded-xl border px-3 py-2 ${answers[q.id] === k ? 'border-primary bg-primary/10' : 'border-line'}`}><input type="radio" name={q.id} checked={answers[q.id] === k} onChange={() => setAnswers({ ...answers, [q.id]: k })} /><span dir="auto">{o}</span></label>)}</fieldset></li>)}</ol>
      <button className="btn mt-4" disabled={busy} onClick={submit}>{t('Submit answers', 'إرسال الإجابات')}</button>
    </Page>
  );
}
