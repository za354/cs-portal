import { useState } from 'react';
import { LuFlame, LuTrophy, LuStar, LuLock, LuShuffle, LuChevronLeft, LuChevronRight, LuTrash2 } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, Page, Tabs, Field, Form, useData, when, NeedLogin, Empty } from '../components/ui';
import { go } from '../lib/router';

import Games from './games';

const BADGES: [string, string, string, string, (s: any) => boolean][] = [
  ['First quiz', 'أول اختبار', 'Finish one quiz', 'أكمل اختباراً واحداً', (s) => s.quizzes >= 1],
  ['Full mark', 'الدرجة الكاملة', 'Score 100% in a quiz', 'خذ 100% في اختبار', (s) => s.perfect >= 1],
  ['3 days in a row', '3 أيام متتالية', 'Visit 3 days in a row', 'ادخل 3 أيام ورا بعض', (s) => s.best_streak >= 3],
  ['Full week', 'أسبوع كامل', 'Visit 7 days in a row', 'ادخل 7 أيام ورا بعض', (s) => s.best_streak >= 7],
  ['Path walker', 'ماشي بالمسار', 'Complete 5 path items', 'أكمل 5 عناصر من المسارات', (s) => s.items >= 5],
  ['Problem solver', 'حلّال المشاكل', 'Solve a weekly challenge', 'حل تحدي أسبوعي', (s) => s.challenges >= 1],
  ['Maker', 'صانع', 'Publish a project', 'انشر مشروعاً', (s) => s.projects >= 1],
];

function Points() {
  const { t, user, toast } = useApp();
  const q = useData(async () => {
    const s = await db.rpc('my_stats');
    const [board, me] = await Promise.all([db.rpc<any[]>('leaderboard'), db.list('profiles', { id: `eq.${user!.id}` })]);
    return { s, board, nickname: me[0]?.nickname ?? '' };
  }, [user!.id]);
  return (
    <Load q={q}>{({ s, board, nickname }) => <>
      <div className="grid grid-cols-2 gap-3">
        <div className="card text-center"><LuStar className="mx-auto size-7 text-amber-500" /><p className="text-3xl font-extrabold">{s.points}</p><p className="text-sm text-muted">{t('Points', 'النقاط')}</p></div>
        <div className="card text-center"><LuFlame className="mx-auto size-7 text-orange-500" /><p className="text-3xl font-extrabold">{s.streak}</p><p className="text-sm text-muted">{t('Days in a row', 'أيام متتالية')} · {t('best', 'الأفضل')} {s.best_streak}</p></div>
      </div>
      <p className="mt-2 text-sm text-muted">{t('Daily visit 5 · path item 2 · best quiz answers 10 each · approved project 30 · solved challenge 50.', 'دخول يومي 5 · عنصر مسار 2 · كل إجابة صحيحة بأفضل محاولة 10 · مشروع مقبول 30 · تحدي محلول 50.')}</p>
      <h2 className="mb-3 mt-6 text-xl font-extrabold">{t('Badges', 'الأوسمة')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{BADGES.map(([en, ar, den, dar, has]) => <div key={en} className={`card ${has(s) ? '' : 'opacity-55'}`}>{has(s) ? <LuTrophy className="size-6 text-amber-500" /> : <LuLock className="size-6 text-muted" />}<p className="font-bold">{t(en, ar)}</p><p className="text-xs text-muted">{t(den, dar)}</p></div>)}</div>
      <h2 className="mb-3 mt-6 text-xl font-extrabold">{t('Leaderboard', 'لوحة المتصدرين')}</h2>
      <Form className="card mb-3" submit={t('Save', 'حفظ')} onSubmit={async (f) => {
        const nick = String(f.get('nick')).trim() || null;
        try { await db.update('profiles', { id: `eq.${user!.id}` }, { nickname: nick }); }
        catch (e: any) { throw new Error(/duplicate|unique/i.test(e.message) ? t('That nickname is taken', 'هذا الاسم المستعار محجوز') : e.message); }
        q.reload(); toast(t('Saved', 'تم الحفظ'));
      }}>
        <Field label={t('Nickname (leave empty to stay hidden)', 'اسم مستعار (اتركه فارغاً حتى لا تظهر)')}><input name="nick" className="input" minLength={2} maxLength={30} defaultValue={nickname} /></Field>
      </Form>
      {board.length ? <ol className="card divide-y divide-line">{board.map((r, i) => <li key={r.nickname} className={`flex justify-between gap-3 py-2 ${r.me ? 'font-extrabold text-primary' : ''}`}><span dir="auto">{i + 1}. {r.nickname}</span><span>{r.points}</span></li>)}</ol> : <Empty text={t('No one yet. Choose a nickname to be first.', 'لا أحد بعد. اختر اسماً مستعاراً وكن الأول.')} />}
    </>}</Load>
  );
}

function Cards() {
  const { t, lang } = useApp();
  const q = useData(async () => {
    const [cards, subjects] = await Promise.all([db.list('flashcards', { published: 'is.true', limit: 2000 }), db.list('subjects', { order: 'stage_id.asc,sort_order.asc' })]);
    return { cards, subjects: subjects.filter((s) => cards.some((c) => c.subject_id === s.id)) };
  }, []);
  const [sub, setSub] = useState('');
  const [deck, setDeck] = useState<any[]>([]);
  const [i, setI] = useState(0);
  const [flip, setFlip] = useState(false);
  const show = (n: number) => { setI(n); setFlip(false); };
  return (
    <Load q={q}>{({ cards, subjects }) => !subjects.length ? <Empty /> : <div className="mx-auto max-w-xl">
      <select className="input mb-3" aria-label={t('Subject', 'المادة')} value={sub} onChange={(e) => { setSub(e.target.value); setDeck(cards.filter((c) => c.subject_id === e.target.value)); show(0); }}>
        <option value="">{t('Choose a subject', 'اختر المادة')}</option>{subjects.map((s) => <option key={s.id} value={s.id}>{(lang === 'ar' && s.name_ar ? s.name_ar : s.name)} ({s.stage_id})</option>)}
      </select>
      {deck[i] && <>
        <button type="button" onClick={() => setFlip(!flip)} className={`card card-hover flex min-h-56 w-full flex-col items-center justify-center gap-3 text-center ${flip ? 'border-cyan!' : ''}`}>
          <span className="text-xs font-bold text-primary">{flip ? t('Answer', 'الجواب') : t('Question', 'السؤال')} · {i + 1}/{deck.length}</span>
          <span className="whitespace-pre-line text-lg font-bold" dir="auto">{flip ? deck[i].back : deck[i].front}</span>
          <span className="text-xs text-muted">{t('Tap to flip', 'اضغط للقلب')}</span>
        </button>
        <div className="mt-3 flex justify-center gap-2" dir="ltr">
          <button className="btn-ghost" aria-label={t('Previous', 'السابق')} onClick={() => show((i - 1 + deck.length) % deck.length)}><LuChevronLeft /></button>
          <button className="btn-ghost" onClick={() => { setDeck([...deck].sort(() => Math.random() - 0.5)); show(0); }}><LuShuffle />{t('Shuffle', 'خلط')}</button>
          <button className="btn" aria-label={t('Next', 'التالي')} onClick={() => show((i + 1) % deck.length)}><LuChevronRight /></button>
        </div>
        <p className="mt-3 text-center text-xs text-muted">{t('General revision cards, not your official syllabus.', 'بطاقات مراجعة عامة وليست المنهج الرسمي.')}</p>
      </>}
    </div>}</Load>
  );
}

function ChallengeCard({ c, mine, reload }: { c: any; mine?: any; reload: () => void }) {
  const { t, lang, toast } = useApp();
  const open = new Date(c.ends_on + 'T23:59:59+03:00').getTime() > Date.now();
  const winners = useData(() => db.rpc('challenge_winners', { p_challenge: c.id }), [c.id]);
  const state: Record<string, string> = { pending: t('Waiting for review', 'بانتظار التصحيح'), correct: t('Correct ✔', 'إجابة صحيحة ✔'), wrong: t('Not correct yet', 'غير صحيحة بعد') };
  return (
    <article className="card">
      <p className="text-xs font-bold text-primary">{open ? `${t('Open until', 'مفتوح لغاية')} ${when(c.ends_on, lang)}` : t('Closed', 'انتهى')}</p>
      <h2 className="text-lg font-bold" dir="auto">{c.title}</h2><p className="whitespace-pre-line" dir="auto">{c.body}</p>
      {winners.data?.total > 0 && <p className="mt-2 text-sm">🏆 {t('Solved by', 'حلّه')}: {winners.data.total}{winners.data.names.length > 0 && ` — ${winners.data.names.join('، ')}`}</p>}
      {mine ? <div className="mt-3 rounded-xl border border-line p-3"><p className="font-bold">{state[mine.status]}</p><pre className="mt-1 overflow-x-auto text-sm" dir="ltr">{mine.answer}</pre>
        {mine.status !== 'correct' && open && <button className="btn-ghost mt-2" onClick={async () => { if (!confirm(t('Delete your answer and send a new one?', 'تحذف إجابتك وترسل غيرها؟'))) return; try { await db.remove('challenge_answers', { id: `eq.${mine.id}` }); reload(); } catch (e: any) { toast(e.message, true); } }}><LuTrash2 />{t('Replace answer', 'تغيير الإجابة')}</button>}</div>
      : open && <Form className="mt-3" submit={t('Send answer', 'إرسال الإجابة')} onSubmit={async (f) => { await db.insert('challenge_answers', { challenge_id: c.id, answer: String(f.get('answer')).trim() }); reload(); toast(t('Sent', 'تم الإرسال')); }}>
        <Field label={t('Your answer', 'إجابتك')}><textarea name="answer" className="input font-mono" rows={6} required minLength={5} maxLength={5000} dir="auto" /></Field>
      </Form>}
    </article>
  );
}
function Challenges() {
  const { user } = useApp();
  const q = useData(async () => {
    const [list, mine] = await Promise.all([db.list('challenges', { published: 'is.true', order: 'ends_on.desc', limit: 20 }), db.list('challenge_answers', { user_id: `eq.${user!.id}` })]);
    return { list, mine };
  }, [user!.id]);
  return <Load q={q}>{({ list, mine }) => list.length ? <div className="space-y-3">{list.map((c) => <ChallengeCard key={c.id} c={c} mine={mine.find((a) => a.challenge_id === c.id)} reload={q.reload} />)}</div> : <Empty />}</Load>;
}

function Guide() {
  const { t, user, toast } = useApp();
  const q = useData(() => db.list('tips', { status: 'eq.approved', order: 'created_at.asc', limit: 200 }), []);
  return <>
    {user ? <Form className="card mb-4" submit={t('Send for review', 'إرسال للمراجعة')} onSubmit={async (f, el) => { await db.insert('tips', { body: String(f.get('body')).trim() }); el.reset(); toast(t('Thank you. It appears after review.', 'شكراً. تظهر بعد المراجعة.')); }}>
      <Field label={t('Share advice with new students', 'شارك نصيحة للطلاب الجدد')}><textarea name="body" className="input" rows={3} required minLength={10} maxLength={600} /></Field>
    </Form> : <p className="card mb-4">{t('Sign in to share your advice.', 'سجّل الدخول لمشاركة نصيحتك.')}</p>}
    <Load q={q}>{(rows) => <div className="grid gap-3 sm:grid-cols-2">{rows.map((x) => <blockquote key={x.id} className="card"><p className="whitespace-pre-line" dir="auto">{x.body}</p><footer className="mt-2 text-xs text-muted">— {x.author_name}</footer></blockquote>)}</div>}</Load>
  </>;
}

export default function Fun({ tab = 'points' }: { tab?: string }) {
  const { t } = useApp();
  return (
    <Page title={t('Student zone', 'زاوية الطلبة')} sub={t('Challenges, revision cards and advice.', 'تحديات وبطاقات مراجعة ونصائح.')}>
      <Tabs items={[['points', t('My points', 'نقاطي')], ['games', t('Games', 'ألعاب')], ['challenge', t('Weekly challenge', 'تحدي الأسبوع')], ['cards', t('Flashcards', 'بطاقات المراجعة')], ['guide', t('New student guide', 'دليل الطالب الجديد')]]} value={tab} onChange={(v) => go(`/fun/${v}`)} />
      {tab === 'games' ? <Games /> : tab === 'cards' ? <Cards /> : tab === 'guide' ? <Guide /> : tab === 'challenge' ? <NeedLogin><Challenges /></NeedLogin> : <NeedLogin><Points /></NeedLogin>}
    </Page>
  );
}
