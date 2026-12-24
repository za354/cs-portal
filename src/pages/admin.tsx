import { useState } from 'react';
import { LuPencil, LuTrash2, LuPlus, LuCheck, LuX } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db, storage } from '../lib/supabase';
import { Load, Page, Tabs, Field, Form, useData, when, NeedLogin, Empty } from '../components/ui';
import { TYPES } from '../components/resources';
import { NEWS_CATS } from './community';
import { STAGES } from './home';
import { go } from '../lib/router';

type Col = { key: string; label: [string, string]; type?: 'text' | 'area' | 'number' | 'check' | 'date' | 'select' | 'file' | 'options'; options?: [string, string][]; required?: boolean; def?: any };
type Spec = { table: string; title: string; order: string; cols: Col[]; ref?: boolean };

function Crud({ spec }: { spec: Spec }) {
  const { t, toast } = useApp();
  const [edit, setEdit] = useState<any>(null);
  const [find, setFind] = useState('');
  const q = useData(() => db.list(spec.table, { order: spec.order, limit: 1000 }), [spec.table]);
  const label = (r: any) => r.title ?? r.name ?? r.prompt ?? r.front;
  async function remove(r: any) {
    if (!confirm(`${t('Delete', 'حذف')} “${label(r)}”?`)) return;
    try {
      await db.remove(spec.table, { id: `eq.${r.id}` });
      if (r.file_path) await storage.remove('materials', r.file_path).catch(() => {});
      q.reload(); toast(t('Deleted', 'تم الحذف'));
    } catch (e: any) { toast(e.message, true); }
  }
  async function save(f: FormData) {
    const row: any = {};
    for (const c of spec.cols) {
      const v = f.get(c.key);
      if (c.type === 'check') row[c.key] = v === 'on';
      else if (c.type === 'file') { const file = v as File; if (file?.size) row[c.key] = await storage.upload('materials', file); }
      else if (c.type === 'number') row[c.key] = Number(v);
      else if (c.type === 'options') {
        row[c.key] = String(v).split('\n').map((s) => s.trim()).filter(Boolean);
        if (row[c.key].length < 2 || row[c.key].length > 6) throw new Error(t('Enter 2 to 6 choices, one per line', 'أدخل من 2 إلى 6 خيارات، كل خيار في سطر'));
      } else row[c.key] = String(v ?? '').trim() || (c.key === 'description' || c.key === 'body' || c.key === 'explanation' ? '' : null);
    }
    if (spec.table === 'questions') {
      row.correct_index -= 1;
      if (row.correct_index < 0 || row.correct_index >= row.options.length) throw new Error(t('Correct choice number is out of range', 'رقم الإجابة الصحيحة خارج النطاق'));
    }
    if (edit.id) await db.update(spec.table, { id: `eq.${edit.id}` }, row); else await db.insert(spec.table, row);
    if (edit.file_path && row.file_path) await storage.remove('materials', edit.file_path).catch(() => {});
    setEdit(null); q.reload(); toast(t('Saved', 'تم الحفظ'));
  }
  const value = (c: Col) => {
    const v = edit[c.key] ?? c.def ?? '';
    if (c.type === 'options') return Array.isArray(v) ? v.join('\n') : v;
    if (c.key === 'correct_index' && edit.id) return v + 1;
    return v;
  };
  return (
    <section>
      <div className="mb-3 flex flex-wrap gap-2"><button className="btn" onClick={() => setEdit({})}><LuPlus />{t('Add new', 'إضافة')}</button><input className="input flex-1 min-w-40" placeholder={t('Filter list', 'تصفية القائمة')} aria-label={t('Filter list', 'تصفية القائمة')} value={find} onChange={(e) => setFind(e.target.value)} /></div>
      {edit && <Form key={edit.id ?? 'new'} className="card mb-4" submit={t('Save', 'حفظ')} onSubmit={save}>
        <div className="flex justify-between font-extrabold"><span>{edit.id ? t('Edit', 'تعديل') : t('New', 'جديد')} — {spec.title}</span><button type="button" className="icon-btn" aria-label={t('Close', 'إغلاق')} onClick={() => setEdit(null)}><LuX /></button></div>
        {spec.cols.map((c) => c.type === 'check'
          ? <label key={c.key} className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name={c.key} defaultChecked={Boolean(edit.id ? edit[c.key] : c.def)} />{t(...c.label)}</label>
          : <Field key={c.key} label={t(...c.label)}>
              {c.type === 'area' || c.type === 'options' ? <textarea name={c.key} className="input" rows={c.type === 'options' ? 4 : 3} defaultValue={value(c)} required={c.required} />
                : c.type === 'select' ? <select name={c.key} className="input" defaultValue={value(c)} required={c.required}><option value="">—</option>{c.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                : c.type === 'file' ? <><input name={c.key} type="file" className="input" accept=".pdf,.zip,.png,.jpg,.jpeg,.txt,.docx,.pptx" />{edit[c.key] && <span className="text-xs text-muted">{t('A file is attached. Choose another to replace it.', 'يوجد ملف مرفق. اختر آخر لاستبداله.')}</span>}</>
                : <input name={c.key} type={c.type ?? 'text'} className="input" defaultValue={value(c)} required={c.required} />}
            </Field>)}
      </Form>}
      <Load q={q}>{(rows) => {
        const list = rows.filter((r) => String(label(r)).toLowerCase().includes(find.toLowerCase()));
        return list.length ? <ul className="card divide-y divide-line">{list.map((r) => <li key={r.id} className="flex items-center gap-2 py-2"><span className="min-w-0 flex-1 break-words" dir="auto">{label(r)}{r.published === false && <span className="ms-2 text-xs text-amber-600">{t('Hidden', 'مخفي')}</span>}</span><button className="icon-btn" aria-label={t('Edit', 'تعديل')} onClick={() => { setEdit(r); window.scrollTo(0, 0); }}><LuPencil /></button><button className="icon-btn" aria-label={t('Delete', 'حذف')} onClick={() => remove(r)}><LuTrash2 /></button></li>)}</ul> : <Empty />;
      }}</Load>
    </section>
  );
}

function Managed({ name }: { name: string }) {
  const { t } = useApp();
  const refs = useData(async () => {
    const [subjects, quizzes, paths] = await Promise.all([db.list('subjects', { order: 'name.asc' }), name === 'questions' ? db.list('quizzes') : Promise.resolve([] as any[]), name === 'items' ? db.list('learning_paths', { order: 'sort_order.asc' }) : Promise.resolve([] as any[])]);
    return { subjects, quizzes, paths };
  }, [name]);
  return (
    <Load q={refs}>{({ subjects, quizzes, paths }) => {
      const stages: [string, string][] = STAGES.map(([n, en, ar]) => [String(n), t(en, ar)]);
      const subs: [string, string][] = subjects.map((s) => [s.id, `${s.name} (${s.stage_id})`]);
      const title: Col = { key: 'title', label: ['Title', 'العنوان'], required: true };
      const desc: Col = { key: 'description', label: ['Description', 'الوصف'], type: 'area' };
      const pub: Col = { key: 'published', label: ['Published', 'منشور'], type: 'check', def: true };
      const url: Col = { key: 'url', label: ['Link (https://…)', 'الرابط'] };
      const order: Col = { key: 'sort_order', label: ['Order', 'الترتيب'], type: 'number', def: 0 };
      const specs: Record<string, Spec> = {
        subjects: { table: 'subjects', title: t('Subject', 'مادة'), order: 'stage_id.asc,course.asc,sort_order.asc', cols: [{ key: 'name', label: ['Name', 'الاسم'], required: true }, { key: 'name_ar', label: ['Arabic name', 'الاسم بالعربية'] }, { key: 'stage_id', label: ['Stage', 'المرحلة'], type: 'select', options: stages, required: true }, { key: 'course', label: ['Course', 'الكورس'], type: 'select', options: [['1', t('First course', 'الكورس الأول')], ['2', t('Second course', 'الكورس الثاني')]], def: 1, required: true }, desc, order, pub] },
        resources: { table: 'resources', title: t('Material', 'مادة علمية'), order: 'created_at.desc', cols: [title, desc, { key: 'type', label: ['Type', 'النوع'], type: 'select', options: Object.entries(TYPES).map(([k, v]) => [k, t(...v)]), required: true }, { key: 'subject_id', label: ['Subject', 'المادة'], type: 'select', options: subs }, { key: 'stage_id', label: ['Stage', 'المرحلة'], type: 'select', options: stages }, url, { key: 'file_path', label: ['Upload file (max 25 MB)', 'رفع ملف'], type: 'file' }, pub] },
        paths: { table: 'learning_paths', title: t('Learning path', 'مسار'), order: 'sort_order.asc', cols: [title, desc, order] },
        items: { table: 'path_items', title: t('Path item', 'عنصر مسار'), order: 'path_id.asc,sort_order.asc', cols: [title, desc, { key: 'path_id', label: ['Path', 'المسار'], type: 'select', options: paths.map((p) => [p.id, p.title]), required: true }, { key: 'level', label: ['Level', 'المستوى'], type: 'select', options: [['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']], required: true }, { key: 'kind', label: ['Kind', 'النوع'], type: 'select', options: [['video', 'Video'], ['resource', 'Resource'], ['exercise', 'Exercise'], ['project', 'Project']], required: true }, url, order] },
        quizzes: { table: 'quizzes', title: t('Quiz', 'اختبار'), order: 'title.asc', cols: [title, { key: 'subject_id', label: ['Subject', 'المادة'], type: 'select', options: subs, required: true }, { key: 'duration_minutes', label: ['Minutes', 'الدقائق'], type: 'number', def: 5, required: true }, { key: 'question_count', label: ['Questions per attempt', 'عدد الأسئلة'], type: 'number', def: 5, required: true }, pub] },
        questions: { table: 'questions', title: t('Question', 'سؤال'), order: 'quiz_id.asc', cols: [{ key: 'quiz_id', label: ['Quiz', 'الاختبار'], type: 'select', options: quizzes.map((z) => [z.id, z.title]), required: true }, { key: 'prompt', label: ['Question', 'السؤال'], type: 'area', required: true }, { key: 'options', label: ['Choices (one per line)', 'الخيارات (كل خيار في سطر)'], type: 'options', required: true }, { key: 'correct_index', label: ['Correct choice number (1, 2…)', 'رقم الإجابة الصحيحة'], type: 'number', def: 1, required: true }, { key: 'explanation', label: ['Explanation', 'التوضيح'], type: 'area' }] },
        cards: { table: 'flashcards', title: t('Flashcard', 'بطاقة'), order: 'subject_id.asc', cols: [{ key: 'subject_id', label: ['Subject', 'المادة'], type: 'select', options: subs, required: true }, { key: 'front', label: ['Question', 'السؤال'], type: 'area', required: true }, { key: 'back', label: ['Answer', 'الجواب'], type: 'area', required: true }, pub] },
        challenges: { table: 'challenges', title: t('Challenge', 'تحدي'), order: 'ends_on.desc', cols: [title, { key: 'body', label: ['Text', 'النص'], type: 'area' }, { key: 'ends_on', label: ['Last day', 'آخر يوم'], type: 'date', required: true }, pub] },
        announcements: { table: 'announcements', title: t('Announcement', 'إعلان'), order: 'created_at.desc', cols: [title, { key: 'body', label: ['Text', 'النص'], type: 'area' }, { key: 'category', label: ['Category', 'التصنيف'], type: 'select', options: Object.entries(NEWS_CATS).map(([k, v]) => [k, t(...v)]), required: true }, { key: 'event_date', label: ['Event date', 'تاريخ الفعالية'], type: 'date' }, { key: 'important', label: ['Important', 'مهم'], type: 'check' }, pub] },
      };
      return <Crud key={name} spec={specs[name]} />;
    }}</Load>
  );
}

function Overview() {
  const { t, lang } = useApp();
  const q = useData(async () => ({ s: await db.rpc('admin_stats'), log: await db.list('activity_log', { order: 'id.desc', limit: 15 }) }), []);
  return (
    <Load q={q}>{({ s, log }) => <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{([['students', t('Students', 'الطلبة')], ['resources', t('Resources', 'الموارد')], ['subjects', t('Subjects', 'المواد')], ['announcements', t('Published announcements', 'إعلانات منشورة')], ['pending_projects', t('Projects to review', 'مشاريع للمراجعة')], ['new_feedback', t('New messages', 'رسائل جديدة')]] as const).map(([k, l]) => <div key={k} className="card"><p className="text-3xl font-extrabold text-primary">{s[k]}</p><p className="text-sm text-muted">{l}</p></div>)}</div>
      <h2 className="mb-2 mt-6 font-extrabold">{t('Recent activity', 'النشاط الأخير')}</h2>
      <ul className="card divide-y divide-line text-sm">{log.map((a: any) => <li key={a.id} className="flex justify-between gap-3 py-2"><span dir="auto">{a.action} · {a.entity} · {a.title}</span><span className="shrink-0 text-muted">{when(a.created_at, lang)}</span></li>)}</ul>
    </>}</Load>
  );
}

function Users() {
  const { t, toast, user } = useApp();
  const q = useData(() => db.list('profiles', { order: 'created_at.desc', limit: 1000 }), []);
  return <Load q={q}>{(rows) => <ul className="card divide-y divide-line">{rows.map((u) => <li key={u.id} className="flex flex-wrap items-center gap-2 py-2"><span className="min-w-0 flex-1 break-all">{u.full_name || '—'}<span className="block text-xs text-muted">{u.email}{u.stage_id && ` · ${t('Stage', 'المرحلة')} ${u.stage_id}`}</span></span>
    <select className="input w-auto!" aria-label={`${t('Role', 'الدور')} ${u.email}`} value={u.role} disabled={u.id === user!.id} onChange={async (e) => { const role = e.target.value; if (!confirm(`${u.email} → ${role}?`)) return; try { await db.update('profiles', { id: `eq.${u.id}` }, { role }); q.reload(); toast(t('Role updated', 'تم تحديث الدور')); } catch (x: any) { toast(x.message, true); } }}>
      <option value="student">Student</option><option value="editor">Content editor</option><option value="admin">Administrator</option></select></li>)}</ul>}</Load>;
}

function Review() {
  const { t, toast } = useApp();
  const q = useData(() => db.list('projects', { order: 'created_at.desc', limit: 500 }), []);
  const set = async (id: string, status: string) => { try { await db.update('projects', { id: `eq.${id}` }, { status }); q.reload(); toast(status); } catch (e: any) { toast(e.message, true); } };
  return <Load q={q}>{(rows) => <div className="space-y-3">{[...rows].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((p) => <article key={p.id} className="card">
    <p className="text-xs font-bold text-primary">{p.status} · {p.category} · {p.author_name}</p><h3 className="font-bold" dir="auto">{p.title}</h3><p className="whitespace-pre-line text-sm" dir="auto">{p.description}</p>
    {p.github_url && <a className="text-sm text-primary break-all" href={p.github_url} target="_blank" rel="noopener noreferrer">{p.github_url}</a>}
    {p.screenshot_path && <img className="mt-2 max-h-48 rounded-lg" alt={p.title} src={storage.url('screenshots', p.screenshot_path)} />}
    <div className="mt-3 flex flex-wrap gap-2">{p.status !== 'approved' && <button className="btn" onClick={() => set(p.id, 'approved')}><LuCheck />{t('Approve', 'قبول')}</button>}{p.status !== 'rejected' && <button className="btn-ghost" onClick={() => set(p.id, 'rejected')}><LuX />{t('Reject', 'رفض')}</button>}</div>
  </article>)}</div>}</Load>;
}

function Feedback() {
  const { t, toast, lang } = useApp();
  const q = useData(() => db.list('feedback', { order: 'created_at.desc', limit: 500 }), []);
  const act = async (p: Promise<unknown>) => { try { await p; q.reload(); } catch (e: any) { toast(e.message, true); } };
  return <Load q={q}>{(rows) => <div className="space-y-3">{rows.map((f) => <article key={f.id} className="card"><p className="text-xs font-bold text-primary">{f.kind} · {f.status} · {when(f.created_at, lang)}</p><p className="font-bold break-all">{f.name} — <a href={`mailto:${f.email}`}>{f.email}</a></p><p className="whitespace-pre-line" dir="auto">{f.message}</p>
    <div className="mt-2 flex gap-2">{f.status === 'new' && <button className="btn-ghost" onClick={() => act(db.update('feedback', { id: `eq.${f.id}` }, { status: 'resolved' }))}><LuCheck />{t('Mark resolved', 'تمت المعالجة')}</button>}<button className="icon-btn" aria-label={t('Delete', 'حذف')} onClick={() => confirm(t('Delete?', 'حذف؟')) && act(db.remove('feedback', { id: `eq.${f.id}` }))}><LuTrash2 /></button></div></article>)}</div>}</Load>;
}

function Submissions({ table }: { table: 'challenge_answers' | 'tips' }) {
  const { t, toast } = useApp();
  const answers = table === 'challenge_answers';
  const q = useData(async () => ({ rows: await db.list(table, { order: 'created_at.desc', limit: 500 }), ch: answers ? await db.list('challenges') : [] }), [table]);
  const set = async (id: string, status: string) => { try { await db.update(table, { id: `eq.${id}` }, { status }); q.reload(); } catch (e: any) { toast(e.message, true); } };
  const [yes, no] = answers ? ['correct', 'wrong'] : ['approved', 'rejected'];
  return <Load q={q}>{({ rows, ch }) => rows.length ? <div className="space-y-3">{[...rows].sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending')).map((r) => <article key={r.id} className="card">
    <p className="text-xs font-bold text-primary">{r.status} · {r.author_name}{answers && ` · ${ch.find((c: any) => c.id === r.challenge_id)?.title ?? ''}`}</p>
    {answers ? <pre className="overflow-x-auto whitespace-pre-wrap text-sm" dir="auto">{r.answer}</pre> : <p className="whitespace-pre-line" dir="auto">{r.body}</p>}
    <div className="mt-2 flex gap-2">{r.status !== yes && <button className="btn" onClick={() => set(r.id, yes)}><LuCheck />{answers ? t('Correct', 'صحيحة') : t('Approve', 'قبول')}</button>}{r.status !== no && <button className="btn-ghost" onClick={() => set(r.id, no)}><LuX />{answers ? t('Wrong', 'خاطئة') : t('Reject', 'رفض')}</button>}</div>
  </article>)}</div> : <Empty />}</Load>;
}

export default function Admin({ tab }: { tab?: string }) { return <NeedLogin><Panel tab={tab} /></NeedLogin>; }
function Panel({ tab }: { tab?: string }) {
  const { t, user } = useApp();
  if (user!.role === 'student') return <Page title={t('Not allowed', 'غير مسموح')}><p className="card">{t('This area is for staff only.', 'هذه الصفحة للكادر فقط.')}</p></Page>;
  const admin = user!.role === 'admin';
  const all: [string, string, string, boolean][] = [
    ['overview', 'Overview', 'نظرة عامة', true], ['users', 'Users', 'المستخدمون', true], ['subjects', 'Subjects', 'المواد', false], ['resources', 'Files & materials', 'الملفات والموارد', false],
    ['paths', 'Learning paths', 'المسارات', false], ['items', 'Path items', 'عناصر المسارات', false], ['quizzes', 'Quizzes', 'الاختبارات', true], ['questions', 'Questions', 'الأسئلة', true],
    ['projects', 'Project approval', 'المشاريع', true], ['announcements', 'Announcements', 'الإعلانات', true], ['feedback', 'Feedback', 'الرسائل', true],
    ['cards', 'Flashcards', 'بطاقات المراجعة', false], ['challenges', 'Challenges', 'التحديات', false], ['answers', 'Challenge answers', 'إجابات التحدي', false], ['tips', 'Student advice', 'نصائح الطلبة', false],
  ];
  const tabs = all.filter((x) => admin || !x[3]);
  const cur = tabs.find((x) => x[0] === tab)?.[0] ?? tabs[0][0];
  return (
    <Page title={admin ? t('Admin dashboard', 'لوحة الإدارة') : t('Content editor', 'محرر المحتوى')}>
      <Tabs items={tabs.map(([k, en, ar]) => [k, t(en, ar)])} value={cur} onChange={(v) => go(`/admin/${v}`)} />
      {cur === 'overview' ? <Overview /> : cur === 'users' ? <Users /> : cur === 'projects' ? <Review /> : cur === 'feedback' ? <Feedback /> : cur === 'answers' ? <Submissions key={cur} table="challenge_answers" /> : cur === 'tips' ? <Submissions key={cur} table="tips" /> : <Managed key={cur} name={cur} />}
    </Page>
  );
}
