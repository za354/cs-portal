import { useState } from 'react';
import { LuDownload, LuExternalLink, LuLink, LuLock, LuTrash2, LuUpload } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { files } from '../lib/files';
import { db } from '../lib/supabase';
import { Load, useData } from '../components/ui';

/** Files one student keeps for one subject, stored in this browser. */
function Files({ subjectId }: { subjectId: string }) {
  const { t, user, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const owner = `${user!.id}/${subjectId}`;
  const q = useData(() => files.list(owner), [owner]);

  async function add(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      if (file.size > 50 * 1024 * 1024) throw new Error(t('The file is larger than 50 MB', 'الملف أكبر من 50 ميغا'));
      await files.add(owner, file);
      navigator.storage?.persist?.().catch(() => {});
      toast(t('File saved on this device', 'انحفظ الملف بهذا الجهاز')); q.reload();
    } catch (e: any) {
      toast(e?.name === 'QuotaExceededError' ? t('Your device is out of space', 'ماكو مساحة كافية بجهازك') : e?.message || t('Could not save the file', 'ما انحفظ الملف'), true);
    }
    setBusy(false); input.value = '';
  }
  function open(f: any) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(f.blob);
    link.download = f.name; link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  async function del(f: any) {
    if (!confirm(`${t('Delete', 'حذف')} ${f.name}?`)) return;
    try { await files.remove(f.id); q.reload(); }
    catch (e: any) { toast(e.message, true); }
  }
  return (
    <>
      <label className={`btn cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}><LuUpload />{busy ? t('Uploading…', 'جاري الرفع…') : t('Upload a file', 'ارفع ملف')}
        <input type="file" className="sr-only" onChange={(e) => add(e.target)} /></label>
      <p className="my-2 text-xs text-muted">{t('Up to 50 MB per file. Keep your original copy: clearing browser data deletes these.', 'لحد 50 ميغا للملف. خلي نسختك الأصلية: مسح بيانات المتصفح يمسح هاي الملفات.')}</p>
      <Load q={q} empty={t('Your locker for this subject is empty.', 'خزنتك لهاي المادة فارغة.')}>{(rows) => <ul className="space-y-2">{rows.map((f) => <li key={f.id} className="card flex items-center gap-2 py-2!">
        <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{f.name}</span><span className="text-xs text-muted" dir="ltr">{(f.size / 1048576).toFixed(1)} MB</span>
        <button className="icon-btn" aria-label={`${t('Download', 'تنزيل')} ${f.name}`} onClick={() => open(f)}><LuDownload /></button>
        <button className="icon-btn" aria-label={`${t('Delete', 'حذف')} ${f.name}`} onClick={() => del(f)}><LuTrash2 /></button>
      </li>)}</ul>}</Load>
    </>
  );
}

/** Links saved in the student's account, so they follow them to every device. */
function Links({ subjectId }: { subjectId: string }) {
  const { t, user, toast } = useApp();
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const q = useData(() => db.list('my_links', { subject_id: `eq.${subjectId}`, order: 'created_at.desc' }), [subjectId, user!.id]);

  async function add(e: { preventDefault(): void }) {
    e.preventDefault();
    const link = url.trim();
    if (!/^https:\/\/\S+\.\S+/i.test(link)) return toast(t('Paste a link that starts with https://', 'الصق رابط يبدي بـ https://'), true);
    try {
      await db.insert('my_links', { subject_id: subjectId, title: title.trim().slice(0, 200) || link.slice(0, 200), url: link });
      setTitle(''); setUrl(''); q.reload();
    } catch (err: any) { toast(err.message, true); }
  }
  async function del(l: any) {
    if (!confirm(`${t('Delete', 'حذف')} ${l.title}?`)) return;
    try { await db.remove('my_links', { id: `eq.${l.id}` }); q.reload(); }
    catch (err: any) { toast(err.message, true); }
  }
  return (
    <div className="mt-6">
      <h3 className="mb-1 flex items-center gap-2 font-extrabold"><LuLink />{t('My links', 'روابطي')}</h3>
      <p className="mb-3 text-sm text-muted">{t('Saved in your account and shown on all your devices. Upload the file to your Google Drive, then paste its link here.', 'تنحفظ بحسابك وتظهر بكل أجهزتك. ارفع الملف على Google Drive مالتك والصق رابطه هنا.')}</p>
      <form onSubmit={add} className="mb-3 flex flex-col gap-2 sm:flex-row">
        <input className="input sm:w-1/3" aria-label={t('Link name', 'اسم الرابط')} placeholder={t('Name', 'الاسم')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input flex-1" dir="ltr" aria-label={t('Link', 'الرابط')} placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="btn justify-center"><LuLink />{t('Save link', 'حفظ الرابط')}</button>
      </form>
      <Load q={q} empty={t('No saved links yet.', 'ما عندك روابط محفوظة بعد.')}>{(rows) => <ul className="space-y-2">{rows.map((l: any) => <li key={l.id} className="card flex items-center gap-2 py-2!">
        <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{l.title}</span>
        <a className="icon-btn" href={l.url} target="_blank" rel="noopener noreferrer" aria-label={`${t('Open', 'فتح')} ${l.title}`}><LuExternalLink /></a>
        <button className="icon-btn" aria-label={`${t('Delete', 'حذف')} ${l.title}`} onClick={() => del(l)}><LuTrash2 /></button>
      </li>)}</ul>}</Load>
    </div>
  );
}

export function Locker({ subjectId }: { subjectId: string }) {
  const { t, user } = useApp();
  return (
    <section className="mb-8">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-extrabold"><LuLock />{t('My locker', 'خزنتي')}</h2>
      <p className="mb-3 text-sm text-muted">{t('Files are saved on this device only. Use links for anything you need on your other devices.', 'الملفات تنحفظ بهذا الجهاز بس. للي تريده بأجهزتك الثانية استخدم الروابط.')}</p>
      {user ? <><Files subjectId={subjectId} /><Links subjectId={subjectId} /></> : <a className="btn" href="#/login">{t('Sign in to save files', 'سجّل الدخول حتى تحفظ ملفاتك')}</a>}
    </section>
  );
}
