import { useEffect, useState } from 'react';
import { LuCloud, LuDownload, LuTrash2, LuUpload } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { connect, drive, Expired, forget, loadGoogle, savedToken } from '../lib/drive';

function save(name: string, blob: Blob) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob); link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

/** One subject's files, kept in the student's own Google Drive. */
export function DriveFiles({ subjectId }: { subjectId: string }) {
  const { t, user, toast } = useApp();
  const [token, setToken] = useState(() => savedToken(user!.id));
  const [rows, setRows] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { loadGoogle().catch(() => {}); }, []);

  function fail(e: any) {
    if (e instanceof Expired) { forget(user!.id); setToken(''); }
    toast(e.message, true);
  }
  const reload = () => drive.list(token, subjectId).then(setRows).catch((e) => { setRows([]); fail(e); });
  useEffect(() => { setRows(null); if (token) reload(); }, [token, subjectId]);

  async function add(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setBusy(true);
    try { await drive.add(token, subjectId, file); toast(t('File saved in your Google Drive', 'انحفظ الملف بالـ Google Drive مالتك')); await reload(); }
    catch (e) { fail(e); }
    setBusy(false); input.value = '';
  }
  async function del(f: any) {
    if (!confirm(`${t('Move to Drive trash', 'نقل إلى سلة محذوفات Drive')}: ${f.name}?`)) return;
    try { await drive.trash(token, f.id); await reload(); } catch (e) { fail(e); }
  }

  if (!token) return (
    <div className="card">
      <p className="mb-3 text-sm">{t('Connect your Google Drive once per visit. Use the same Google account on all your devices to see the same files. The site can only see files you upload from here.', 'اربط Google Drive مالتك. استخدم نفس حساب Google بكل أجهزتك حتى تشوف نفس الملفات. الموقع يشوف بس الملفات اللي ترفعها من هنا.')}</p>
      <button className="btn" onClick={() => connect(user!.id).then(setToken).catch(fail)}><LuCloud />{t('Connect Google Drive', 'ربط Google Drive')}</button>
    </div>
  );
  return (
    <>
      <label className={`btn mb-3 cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`}><LuUpload />{busy ? t('Uploading…', 'جاري الرفع…') : t('Upload a file', 'ارفع ملف')}
        <input type="file" className="sr-only" onChange={(e) => add(e.target)} /></label>
      {rows === null ? <p className="text-muted" role="status">{t('Loading…', 'جاري التحميل…')}</p>
        : !rows.length ? <p className="card text-center text-muted">{t('No files for this subject yet.', 'ماكو ملفات لهاي المادة بعد.')}</p>
        : <ul className="space-y-2">{rows.map((f) => <li key={f.id} className="card flex items-center gap-2 py-2!">
          <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">{f.name}</span><span className="text-xs text-muted" dir="ltr">{((+f.size || 0) / 1048576).toFixed(1)} MB</span>
          <button className="icon-btn" aria-label={`${t('Download', 'تنزيل')} ${f.name}`} onClick={() => drive.blob(token, f.id).then((b) => save(f.name, b)).catch(fail)}><LuDownload /></button>
          <button className="icon-btn" aria-label={`${t('Delete', 'حذف')} ${f.name}`} onClick={() => del(f)}><LuTrash2 /></button>
        </li>)}</ul>}
    </>
  );
}
