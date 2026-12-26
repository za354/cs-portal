import { useState } from 'react';
import { LuDownload, LuLock, LuTrash2, LuUpload } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { files } from '../lib/files';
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

export function Locker({ subjectId }: { subjectId: string }) {
  const { t, user } = useApp();
  return (
    <section className="mb-8">
      <h2 className="mb-1 flex items-center gap-2 text-xl font-extrabold"><LuLock />{t('My locker', 'خزنتي')}</h2>
      <p className="mb-3 text-sm text-muted">{t('Saved on this device only. They are not uploaded and do not appear on your other devices.', 'تنحفظ بهذا الجهاز بس. ما تنرفع للإنترنت وما تظهر بأجهزتك الثانية.')}</p>
      {user ? <Files subjectId={subjectId} /> : <a className="btn" href="#/login">{t('Sign in to save files', 'سجّل الدخول حتى تحفظ ملفاتك')}</a>}
    </section>
  );
}
