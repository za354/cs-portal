import { useState } from 'react';
import { LuBookOpen, LuCheck, LuExternalLink, LuLock, LuPlay } from 'react-icons/lu';
import { useApp } from '../lib/app';
import type { Course } from '../lib/courses';
import { BOOKS } from '../lib/books';
import { LESSONS } from '../lib/lessons';
import { Locker } from './locker';

const KEY = 'csp.watched';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const Out = ({ href, children, className }: { href: string; children: any; className: string }) => <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}</a>;

export function CourseTabs({ subject, course, resources = [] }: { subject: any; course: Course; resources?: any[] }) {
  const units = course.units ?? [];
  const reading = resources.filter((r) => r.url && !/youtube\.com|youtu\.be/.test(r.url));
  const { t } = useApp();
  const [tab, setTab] = useState('course');
  const [done, setDone] = useState(read);
  const id = (i: number) => `${subject.name}:${i}`;
  const count = units.filter((_, i) => done.includes(id(i))).length;
  const pct = units.length ? Math.round((100 * count) / units.length) : 0;
  function toggle(i: number) {
    const next = done.includes(id(i)) ? done.filter((x) => x !== id(i)) : [...done, id(i)];
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }
  const tabs = [['book', LuBookOpen, t('Book', 'الكتاب')], ['course', LuPlay, t('Course', 'الكورس')], ['files', LuLock, t('My files', 'ملفاتي')]] as const;
  return (
    <>
      <div className="mb-5 grid grid-cols-3 gap-2" role="tablist">{tabs.map(([k, Icon, label]) =>
        <button key={k} role="tab" aria-selected={tab === k} className={`card flex flex-col items-center gap-1 px-2! py-3! font-bold ${tab === k ? 'border-primary! text-primary' : ''}`} onClick={() => setTab(k)}><Icon className="size-6" />{label}</button>)}</div>

      {tab === 'book' && !course.book && <section role="tabpanel" dir="rtl">
        {BOOKS[subject.name] ? <><div className="space-y-2">{BOOKS[subject.name].map(([name, url]) => <Out key={url} href={url} className="card card-hover flex items-center gap-3"><LuBookOpen className="size-6 text-primary" /><span className="flex-1 font-bold">{name}<span className="block text-xs font-normal text-muted">مصدر عربي مجاني</span></span><LuExternalLink /></Out>)}</div>
          <p className="mt-2 text-xs text-muted">مصدر للمساعدة وممكن يختلف عن منهجك. ملزمة الأستاذ هي الأساس.</p></>
          : <p className="card text-center text-muted">ما لگينا بعد مصدر عربي لهاي المادة.</p>}
        {reading.length > 0 && <><h2 className="mb-2 mt-6 font-extrabold">مراجع إضافية</h2>
          <div className="space-y-2">{reading.map((r) => <Out key={r.id} href={r.url} className="card card-hover flex items-center gap-3 py-3!"><span className="flex-1 font-semibold" dir="auto">{r.title}</span><LuExternalLink /></Out>)}</div></>}
      </section>}

      {tab === 'course' && !course.units && <section role="tabpanel" dir="rtl">
        {course.links!.length ? <>
          <p className="mb-3 text-sm text-muted">شرح على يوتيوب. ابدأ بالأول، والباقي بديل أو تكملة.</p>
          <ol className="space-y-2">{course.links!.map(([label, url, full], i) => <li key={url} className="card flex items-center gap-3 py-3!">
            <p className="flex-1 font-bold"><bdi>{label}</bdi><span className="block text-xs font-normal text-muted">{full ? 'قائمة دروس مرتبة' : 'فيديو'}</span></p>
            <Out href={url} className={i ? 'btn-ghost' : 'btn'}><LuPlay />شاهد</Out></li>)}</ol>
        </> : <div className="card text-center"><p className="mb-3">ما لگينا بعد كورس موثوق لهاي المادة. اعتمد على ملزمة الأستاذ.</p>
          <Out href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`محاضرات ${subject.name_ar || subject.name} جامعة`)}`} className="btn-ghost"><LuPlay />دوّر على يوتيوب</Out></div>}
      </section>}

      {tab === 'book' && course.book && <section role="tabpanel" dir="rtl">
        <Out href={course.book} className="card card-hover mb-3 flex items-center gap-3"><LuBookOpen className="size-6 text-primary" /><span className="flex-1 font-bold">{course.bookName}<span className="block text-sm font-normal text-muted">مجاني، يُقرأ من الموقع</span></span><LuExternalLink /></Out>
        <ol className="space-y-2">{units.map((u, i) => <li key={u.title} className="card py-3!"><p className="mb-2 font-bold">{i + 1}. {u.title}</p>
          <div className="flex flex-wrap gap-2">{u.chapters.map(([name, url]) => <Out key={url} href={url} className="btn-ghost">{name}</Out>)}</div></li>)}</ol>
      </section>}

      {tab === 'course' && course.units && <section role="tabpanel" dir="rtl">
        <p className="mb-2 text-sm text-muted">شرح بالعربي من قناة <bdi>{course.by}</bdi>. شاهد الوحدات بالترتيب، وأشّر على اللي تخلصه.</p>
        <div className="h-2 rounded-full bg-line"><div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} /></div>
        <p className="mb-3 mt-1 text-xs text-muted">خلصت {count} من {units.length}</p>
        <ol className="space-y-2">{units.map((u, i) => <li key={u.title} className="card py-3!">
          <div className="mb-2 flex items-center gap-3">
            <button aria-pressed={done.includes(id(i))} aria-label={`خلصت: ${u.title}`} onClick={() => toggle(i)} className={`grid size-9 shrink-0 place-items-center rounded-full font-bold ${done.includes(id(i)) ? 'bg-emerald-500 text-white' : 'border-2 border-line'}`}>{done.includes(id(i)) ? <LuCheck /> : i + 1}</button>
            <p className="font-bold">{u.title}<span className="block text-xs font-normal text-muted">الدروس <bdi dir="ltr">{u.lessons}</bdi></span></p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Out href={u.video} className="btn"><LuPlay />شاهد</Out>
            {u.lectures.map((n) => LESSONS[subject.name]?.[n - 1] && <a key={n} className="btn-ghost" href={`#/subject/${subject.id}/${n}`}>جرّب واختبر: {LESSONS[subject.name][n - 1].title.split(': ')[1]}</a>)}
          </div>
        </li>)}</ol>
        <h2 className="mb-2 mt-6 font-extrabold">مصادر مجانية إضافية</h2>
        <div className="flex flex-wrap gap-2"><Out href={course.playlist!} className="btn-ghost">قائمة التشغيل كاملة</Out>{course.more!.map(([name, url]) => <Out key={url} href={url} className="btn-ghost">{name}</Out>)}</div>
      </section>}

      {tab === 'files' && <section role="tabpanel"><Locker subjectId={subject.id} /></section>}
    </>
  );
}
