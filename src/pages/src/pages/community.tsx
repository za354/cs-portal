import { useEffect, useState } from 'react';
import { LuGithub, LuTrash2 } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db, storage } from '../lib/supabase';
import { Load, Page, Tabs, Field, Form, useData, when } from '../components/ui';
import { go } from '../lib/router';

export const CATEGORIES = ['Web', 'Mobile', 'AI', 'Data', 'Security', 'Networking', 'Desktop', 'Other'];

export function Projects() {
  const { t, user, toast } = useApp();
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(false);
  const [grad, setGrad] = useState(false);
  const q = useData(() => db.list('projects', { status: 'eq.approved', category: cat && `eq.${cat}`, graduation: grad ? 'is.true' : undefined, order: 'created_at.desc' }), [cat, grad]);
  const mine = useData(async () => (user ? db.list('projects', { user_id: `eq.${user.id}`, order: 'created_at.desc' }) : []), [user?.id]);
  const states: Record<string, string> = { pending: t('Waiting for review', 'بانتظار المراجعة'), approved: t('Approved', 'مقبول'), rejected: t('Rejected', 'مرفوض') };
  async function remove(p: any) {
    if (!confirm(t('Delete this submission?', 'حذف هذا المشروع؟'))) return;
    try { if (p.screenshot_path) await storage.remove('screenshots', p.screenshot_path).catch(() => {}); await db.remove('projects', { id: `eq.${p.id}` }); mine.reload(); } catch (e: any) { toast(e.message, true); }
  }
  return (
    <Page title={t('Student projects', 'مشاريع الطلبة')} sub={t('Every project is reviewed before it appears here.', 'تتم مراجعة كل مشروع قبل نشره.')}
      actions={<button className="btn" onClick={() => (user ? setOpen(!open) : go('/login'))}>{t('Submit your project', 'أرسل مشروعك')}</button>}>
      {open && user && <Form className="card mb-6" submit={t('Send for review', 'إرسال للمراجعة')} onSubmit={async (f, el) => {
        const file = f.get('shot') as File;
        const screenshot_path = file?.size ? await storage.upload('screenshots', file, user.id) : null;
        await db.insert('projects', { title: f.get('title'), description: f.get('description'), category: f.get('category'), ...(f.get('grad') === 'on' ? { graduation: true } : {}), github_url: f.get('github') || null, screenshot_path });
        el.reset(); setOpen(false); mine.reload(); toast(t('Submitted. An administrator will review it.', 'تم الإرسال وسيراجعه المشرف.'));
      }}>
        <Field label={t('Project title', 'عنوان المشروع')}><input name="title" className="input" required minLength={3} maxLength={120} /></Field>
        <Field label={t('Description (at least 20 characters)', 'الوصف (20 حرفاً على الأقل)')}><textarea name="description" className="input" rows={4} required minLength={20} maxLength={3000} /></Field>
        <Field label={t('Category', 'التصنيف')}><select name="category" className="input">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="grad" />{t('This is a graduation project', 'هذا مشروع تخرج')}</label>
        <Field label={t('GitHub link (optional)', 'رابط GitHub (اختياري)')}><input name="github" type="url" className="input" pattern="https://github\.com/.+" placeholder="https://github.com/…" dir="ltr" /></Field>
        <Field label={t('Screenshot (PNG/JPG/WebP, max 3 MB)', 'صورة للمشروع (بحد 3 ميغابايت)')}><input name="shot" type="file" accept="image/png,image/jpeg,image/webp" className="input" /></Field>
      </Form>}
      <Tabs items={[['all', t('All projects', 'كل المشاريع')], ['grad', t('🎓 Graduation showcase', '🎓 معرض التخرج')]]} value={grad ? 'grad' : 'all'} onChange={(v) => setGrad(v === 'grad')} />
      <Tabs items={[['', t('All', 'الكل')], ...CATEGORIES.map((c) => [c, c] as [string, string])]} value={cat} onChange={setCat} />
      <Load q={q} empty={t('No published projects yet. Be the first!', 'لا توجد مشاريع منشورة بعد. كن الأول!')}>{(rows) => <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map((p) => <article key={p.id} className="card card-hover">
        {p.screenshot_path && <img src={storage.url('screenshots', p.screenshot_path)} alt={p.title} loading="lazy" className="mb-3 aspect-video w-full rounded-xl object-cover" />}
        <p className="text-xs font-bold text-primary">{p.category}</p><h2 className="font-bold" dir="auto">{p.title}</h2><p className="text-xs text-muted">{p.author_name}</p><p className="mt-2 whitespace-pre-line text-sm" dir="auto">{p.description}</p>
        {p.github_url && <a className="btn-ghost mt-3" href={p.github_url} target="_blank" rel="noopener noreferrer"><LuGithub />GitHub</a>}
      </article>)}</div>}</Load>
      {user && (mine.data?.length ?? 0) > 0 && <><h2 className="mb-3 mt-8 text-xl font-extrabold">{t('My submissions', 'مشاريعي المرسلة')}</h2><ul className="card divide-y divide-line">{mine.data!.map((p) => <li key={p.id} className="flex items-center gap-3 py-2"><span className="flex-1" dir="auto">{p.title}<span className="block text-xs text-muted">{states[p.status]}</span></span>{p.status !== 'approved' && <button className="icon-btn" aria-label={t('Delete', 'حذف')} onClick={() => remove(p)}><LuTrash2 /></button>}</li>)}</ul></>}
    </Page>
  );
}

export const NEWS_CATS: Record<string, [string, string]> = { news: ['Department news', 'أخبار القسم'], academic: ['Academic', 'أكاديمي'], workshop: ['Workshops', 'ورش'], activity: ['Student activities', 'نشاطات طلابية'], conference: ['Conferences', 'مؤتمرات'], event: ['Events', 'فعاليات'] };
export function News() {
  const { t, lang } = useApp();
  const [cat, setCat] = useState('');
  const q = useData(() => db.list('announcements', { published: 'is.true', category: cat && `eq.${cat}`, order: 'created_at.desc' }), [cat]);
  return (
    <Page title={t('News & announcements', 'الأخبار والإعلانات')}>
      <Tabs items={[['', t('All', 'الكل')], ...Object.entries(NEWS_CATS).map(([k, v]) => [k, t(...v)] as [string, string])]} value={cat} onChange={setCat} />
      <Load q={q}>{(rows) => <div className="space-y-3">{rows.map((a) => <article key={a.id} className={`card ${a.important ? 'border-s-4! border-s-cyan!' : ''}`}>
        <p className="text-xs font-bold text-primary">{t(...NEWS_CATS[a.category])} · {when(a.created_at, lang)}{a.important && ` · ${t('Important', 'مهم')}`}</p>
        <h2 className="text-lg font-bold" dir="auto">{a.title}</h2>
        {a.event_date && <p className="text-sm font-semibold">{t('Date', 'الموعد')}: {when(a.event_date, lang)}</p>}
        <p className="mt-1 whitespace-pre-line" dir="auto">{a.body}</p>
      </article>)}</div>}</Load>
    </Page>
  );
}

/** In-platform notifications (no browser push). */
export function useNotifications() {
  const { user } = useApp();
  const q = useData(async () => {
    const [items, reads] = await Promise.all([db.list('notifications', { order: 'created_at.desc', limit: 30 }), user ? db.list('notification_reads', { limit: 1000 }) : Promise.resolve([])]);
    let seen: string[] = [];
    try { seen = JSON.parse(localStorage.getItem('csp.seen') || '[]'); } catch { /* ignore */ }
    const read = new Set(user ? reads.map((r) => r.notification_id) : seen);
    return items.map((n) => ({ ...n, read: read.has(n.id) }));
  }, [user?.id]);
  useEffect(() => { const i = setInterval(q.reload, 60000); return () => clearInterval(i); }, [q.reload]);
  async function markAll() {
    const unread = (q.data ?? []).filter((n) => !n.read);
    if (user) await Promise.all(unread.map((n) => db.insert('notification_reads', { notification_id: n.id })));
    else try { localStorage.setItem('csp.seen', JSON.stringify((q.data ?? []).map((n) => n.id))); } catch { /* ignore */ }
    q.reload();
  }
  return { q, unread: (q.data ?? []).filter((n) => !n.read).length, markAll };
}
export function Notifications({ n }: { n: ReturnType<typeof useNotifications> }) {
  const { t, lang, toast } = useApp();
  return (
    <Page title={t('Notifications', 'الإشعارات')} actions={n.unread > 0 && <button className="btn-ghost" onClick={() => n.markAll().catch((e) => toast(e.message, true))}>{t('Mark all as read', 'تعليم الكل كمقروء')}</button>}>
      <Load q={n.q} empty={t('No notifications.', 'لا توجد إشعارات.')}>{(rows) => <ul className="space-y-2">{rows.map((x) => <li key={x.id}><a href={`#${x.link}`} className={`card card-hover block ${x.read ? 'opacity-70' : ''}`}><p className="font-bold" dir="auto">{!x.read && <span className="me-2 inline-block size-2 rounded-full bg-primary" />}{x.title}</p><p className="text-xs text-muted">{when(x.created_at, lang, true)}{x.important && ` · ${t('Important', 'مهم')}`}</p></a></li>)}</ul>}</Load>
    </Page>
  );
}
