import { LuFileText, LuYoutube, LuLink, LuBookOpen, LuNotebookPen, LuDownload, LuExternalLink, LuHeart, LuTvMinimalPlay, LuCircleHelp } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db, storage } from '../lib/supabase';
import { useData } from './ui';
import { go } from '../lib/router';

export const TYPES: Record<string, [string, string]> = {
  lecture: ['Lecture PDF', 'محاضرة'], notes: ['Study notes', 'ملاحظات دراسية'], video: ['Video', 'فيديو'], channel: ['YouTube channel', 'قناة يوتيوب'],
  link: ['External reference', 'مرجع خارجي'], practice: ['Practice questions', 'أسئلة تدريبية'], download: ['Download', 'ملف للتنزيل'], book: ['Book', 'كتاب'],
  summary: ['Summary', 'ملخص'], research: ['Research', 'بحوث'], seminar: ['Seminar example', 'نموذج سمنار'], project_ref: ['Project reference', 'مرجع مشاريع'],
};
const ICON: Record<string, typeof LuLink> = { lecture: LuFileText, notes: LuNotebookPen, video: LuTvMinimalPlay, channel: LuYoutube, book: LuBookOpen, practice: LuCircleHelp, download: LuDownload };

export function useFavorites() {
  const { user, toast, t } = useApp();
  const q = useData(async () => (user ? (await db.list('favorites')).map((f) => f.resource_id as string) : []), [user?.id]);
  const set = new Set(q.data ?? []);
  return {
    set,
    async toggle(id: string) {
      if (!user) return go('/login');
      try {
        if (set.has(id)) await db.remove('favorites', { resource_id: `eq.${id}`, user_id: `eq.${user.id}` });
        else await db.insert('favorites', { resource_id: id });
        q.reload();
        toast(set.has(id) ? t('Removed from favorites', 'أزيل من المفضلة') : t('Saved to favorites', 'حُفظ في المفضلة'));
      } catch (e: any) { toast(e.message, true); }
    },
  };
}
export function ResourceCard({ r, fav }: { r: any; fav: ReturnType<typeof useFavorites> }) {
  const { t } = useApp();
  const Icon = ICON[r.type] ?? LuLink;
  const file = r.file_path ? storage.url('materials', r.file_path) : r.url?.startsWith('samples/') ? r.url : null;
  const href = file ?? r.url;
  return (
    <article className="card card-hover flex flex-col">
      <div className="flex items-start gap-3">
        <span className="icon-box"><Icon /></span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-primary">{t(...(TYPES[r.type] ?? ['Resource', 'مورد']))}</p>
          <h3 className="font-bold leading-snug break-words" dir="auto">{r.title}</h3>
        </div>
        <button onClick={() => fav.toggle(r.id)} aria-pressed={fav.set.has(r.id)} aria-label={t('Favorite', 'المفضلة')} className="icon-btn">
          <LuHeart className={fav.set.has(r.id) ? 'fill-red-500 text-red-500' : ''} />
        </button>
      </div>
      {r.description && <p className="mt-2 text-sm text-muted" dir="auto">{r.description}</p>}
      <div className="mt-auto pt-3">
        {href
          ? <a className="btn-ghost" href={file && !file.startsWith('samples/') ? `${file}?download=` : href} {...(file ? { download: '' } : { target: '_blank', rel: 'noopener noreferrer' })}>
              {file ? <><LuDownload />{t('Download', 'تنزيل')}</> : <><LuExternalLink />{t('Open', 'فتح')}</>}
            </a>
          : <span className="text-sm text-muted">{t('File coming soon', 'سيضاف الملف قريباً')}</span>}
      </div>
    </article>
  );
}
