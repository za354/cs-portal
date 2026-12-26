import { useState } from 'react';
import { LuChevronDown, LuFlag, LuGraduationCap, LuRoute } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Load, useData } from '../components/ui';

const STAGES: [string, string, string][] = [['First stage', 'المرحلة الأولى', 'C++ Roadmap'], ['Second stage', 'المرحلة الثانية', ''], ['Third stage', 'المرحلة الثالثة', ''], ['Fourth stage', 'المرحلة الرابعة', 'AI Roadmap']];

/** The road through the four stages. Press a station to see its subjects. */
export function StageRoad({ paths }: { paths: any[] }) {
  const { t, lang, user } = useApp();
  const [open, setOpen] = useState(() => { try { return Number(sessionStorage.getItem('csp.stage') ?? user?.stage_id ?? 0); } catch { return 0; } });
  const q = useData(() => db.list('subjects', { order: 'course.asc,sort_order.asc,name.asc', limit: 500 }), []);
  const pick = (n: number) => { const v = open === n ? 0 : n; setOpen(v); try { sessionStorage.setItem('csp.stage', String(v)); } catch { /* ignore */ } };
  const dot = 'relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-primary to-cyan font-extrabold text-white';
  return (
    <Load q={q}>{(subjects) => (
      <div className="relative mx-auto max-w-2xl">
        <div className="absolute top-5 bottom-5 start-5 w-1 rounded-full bg-line" aria-hidden />
        <p className="mb-4 flex items-center gap-3 font-bold"><span className={dot}><LuFlag /></span>{t('Start here', 'البداية')}</p>
        {STAGES.map(([en, ar, path], i) => {
          const n = i + 1, mine = subjects.filter((s) => s.stage_id === n), road = path && paths.find((p) => p.title.startsWith(path));
          return (
            <div key={n} className="mb-4 flex items-start gap-3">
              <span className={dot}>{n}</span>
              <div className="min-w-0 flex-1">
                <button type="button" onClick={() => pick(n)} aria-expanded={open === n} className="card card-hover flex w-full items-center justify-between gap-2 text-start">
                  <span><span className="block text-lg font-bold">{t(en, ar)}</span><span className="text-sm text-muted">{mine.length} {t('subjects', 'مادة')}</span></span>
                  <LuChevronDown className={`size-5 transition-transform ${open === n ? 'rotate-180' : ''}`} />
                </button>
                {open === n && <div className="mt-2 space-y-3">
                  {[1, 2].map((c) => <div key={c}>
                    <p className="mb-1 text-xs font-bold text-primary">{c === 1 ? t('First course', 'الكورس الأول') : t('Second course', 'الكورس الثاني')}</p>
                    <div className="grid gap-2 sm:grid-cols-2">{mine.filter((s) => (s.course ?? 1) === c).map((s) => <a key={s.id} href={`#/subject/${s.id}`} className="card card-hover py-3! font-semibold" dir="auto">{lang === 'ar' && s.name_ar ? s.name_ar : s.name}</a>)}</div>
                  </div>)}
                  {road && <a href={`#/academy/${road.id}`} className="btn"><LuRoute />{road.title}</a>}
                </div>}
              </div>
            </div>
          );
        })}
        <aside className="card mb-4 ms-14" dir="rtl">
          <p className="mb-2 font-extrabold">💡 نصايح للطلبة الجدد</p>
          <ul className="list-disc space-y-1 ps-5 text-sm">
            <li>ذاكر المحاضرة بنفس يومها، حتى لو ربع ساعة.</li>
            <li>البرمجة تنفهم بالكتابة: اكتب الكود وغيّره وشوف شنو يصير.</li>
            <li>الخطأ مو فشل، اقرأ رسالة المترجم من أول سطر بيها.</li>
            <li>اسأل بدون خجل، أغلب زملاءك عندهم نفس السؤال.</li>
          </ul>
        </aside>
        <p className="flex items-center gap-3 font-bold"><span className={dot}><LuGraduationCap /></span>{t('Graduation', 'التخرج')} 🎓</p>
      </div>
    )}</Load>
  );
}
