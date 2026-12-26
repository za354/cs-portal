import { useState } from 'react';
import { LuTrash2, LuPencil, LuTriangleAlert } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, Page, Tabs, Field, Form, useData, Empty, when, NeedLogin } from '../components/ui';
import { Pomodoro } from '../components/pomodoro';

const DAYS: [string, string][] = [['Sunday', 'الأحد'], ['Monday', 'الإثنين'], ['Tuesday', 'الثلاثاء'], ['Wednesday', 'الأربعاء'], ['Thursday', 'الخميس'], ['Friday', 'الجمعة'], ['Saturday', 'السبت']];
export const dueSoon = (rows: any[]) => rows.filter((r) => !r.done && r.due_at && new Date(r.due_at).getTime() - Date.now() < 72 * 3600e3);
const localInput = (iso?: string) => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export function DeadlineAlert({ rows }: { rows: any[] }) {
  const { t, lang } = useApp();
  const list = dueSoon(rows);
  if (!list.length) return null;
  return <div className="card mb-4 border-amber-400! bg-amber-400/10!"><p className="flex items-center gap-2 font-bold"><LuTriangleAlert />{t('Due within 3 days or overdue', 'مستحقة خلال 3 أيام أو متأخرة')}</p><ul className="mt-1 text-sm">{list.map((r) => <li key={r.id} dir="auto">{r.title} — {when(r.due_at, lang, true)}</li>)}</ul></div>;
}

export default function Planner() { return <NeedLogin><Inner /></NeedLogin>; }
function Inner() {
  const { t, lang, toast } = useApp();
  const [tab, setTab] = useState('study');
  const [edit, setEdit] = useState<any>(null);
  const q = useData(() => db.list('study_tasks', { order: 'due_at.asc.nullslast,start_time.asc,created_at.desc', limit: 500 }), []);
  const act = async (p: Promise<unknown>) => { try { await p; q.reload(); } catch (e: any) { toast(e.message, true); } };
  const timed = tab === 'exam' || tab === 'assignment' || tab === 'task';
  const Item = (r: any) => (
    <li key={r.id} className="flex items-start gap-3 py-2">
      {r.kind !== 'note' && <input type="checkbox" className="mt-1.5 size-5" key={String(r.done)} defaultChecked={r.done} aria-label={t('Completed', 'مكتمل')} onChange={() => act(db.update('study_tasks', { id: `eq.${r.id}` }, { done: !r.done }))} />}
      <div className="min-w-0 flex-1" dir="auto"><p className={`font-semibold ${r.done ? 'line-through text-muted' : ''}`}>{r.title}</p>{r.details && <p className="whitespace-pre-line text-sm text-muted">{r.details}</p>}
        <p className="text-xs text-muted">{r.due_at ? when(r.due_at, lang, true) : r.start_time?.slice(0, 5)}</p></div>
      <button className="icon-btn" aria-label={t('Edit', 'تعديل')} onClick={() => setEdit(r)}><LuPencil /></button>
      <button className="icon-btn" aria-label={t('Delete', 'حذف')} onClick={() => confirm(t('Delete?', 'حذف؟')) && act(db.remove('study_tasks', { id: `eq.${r.id}` }))}><LuTrash2 /></button>
    </li>
  );
  return (
    <Page title={t('Study planner', 'منظّم الدراسة')} sub={t('Private to your account. Reminders appear here and on your dashboard.', 'خاص بحسابك. تظهر التذكيرات هنا وفي لوحتك.')}>
      <Pomodoro />
      <DeadlineAlert rows={q.data ?? []} />
      <Tabs items={[['study', t('Weekly plan', 'الخطة الأسبوعية')], ['exam', t('Exams', 'الامتحانات')], ['assignment', t('Assignments', 'الواجبات')], ['task', t('Tasks', 'المهام')], ['note', t('Notes', 'ملاحظات')]]} value={tab} onChange={(v) => { setTab(v); setEdit(null); }} />
      <Form key={tab + (edit?.id ?? '')} className="card mb-4" submit={edit ? t('Save changes', 'حفظ التغييرات') : t('Add', 'إضافة')} onSubmit={async (f, el) => {
        const row = {
          kind: tab, title: String(f.get('title')).trim(), details: f.get('details') || '',
          due_at: f.get('due') ? new Date(String(f.get('due'))).toISOString() : null,
          weekday: tab === 'study' ? Number(f.get('weekday')) : null, start_time: f.get('time') || null,
        };
        if (!row.title) throw new Error(t('Title is required', 'العنوان مطلوب'));
        if (edit) await db.update('study_tasks', { id: `eq.${edit.id}` }, row); else await db.insert('study_tasks', row);
        el.reset(); setEdit(null); q.reload();
      }}>
        <Field label={t('Title', 'العنوان')}><input name="title" className="input" required maxLength={160} defaultValue={edit?.title} /></Field>
        {tab === 'study' && <div className="grid grid-cols-2 gap-3"><Field label={t('Day', 'اليوم')}><select name="weekday" className="input" defaultValue={edit?.weekday ?? new Date().getDay()}>{DAYS.map((d, i) => <option key={i} value={i}>{t(...d)}</option>)}</select></Field><Field label={t('Time', 'الوقت')}><input name="time" type="time" className="input" defaultValue={edit?.start_time?.slice(0, 5)} /></Field></div>}
        {timed && <Field label={t('Date and time', 'التاريخ والوقت')}><input name="due" type="datetime-local" className="input" required={tab !== 'task'} defaultValue={localInput(edit?.due_at)} /></Field>}
        <Field label={t('Details', 'التفاصيل')}><textarea name="details" className="input" rows={tab === 'note' ? 4 : 2} defaultValue={edit?.details} /></Field>
        {edit && <button type="button" className="btn-ghost me-2" onClick={() => setEdit(null)}>{t('Cancel', 'إلغاء')}</button>}
      </Form>
      <Load q={q}>{(rows) => {
        const list = rows.filter((r) => r.kind === tab);
        if (!list.length) return <Empty />;
        if (tab !== 'study') return <ul className="card divide-y divide-line">{list.map(Item)}</ul>;
        return <div className="grid gap-3 md:grid-cols-2">{DAYS.map((d, i) => { const day = list.filter((r) => r.weekday === i).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time))); return day.length ? <section key={i} className="card"><h2 className="font-extrabold">{t(...d)}</h2><ul className="divide-y divide-line">{day.map(Item)}</ul></section> : null; })}</div>;
      }}</Load>
    </Page>
  );
}
