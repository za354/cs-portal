import { useEffect, useState } from 'react';
import { LuPlay, LuPause, LuRotateCcw, LuTimer } from 'react-icons/lu';
import { useApp } from '../lib/app';

const LEN = { focus: 25 * 60, rest: 5 * 60 };
export function Pomodoro() {
  const { t, toast } = useApp();
  const [mode, setMode] = useState<'focus' | 'rest'>('focus');
  const [left, setLeft] = useState(LEN.focus);
  const [end, setEnd] = useState(0); // 0 = paused
  const [rounds, setRounds] = useState(0);
  useEffect(() => {
    if (!end) return;
    const i = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s) return;
      const next = mode === 'focus' ? 'rest' : 'focus';
      if (mode === 'focus') setRounds((r) => r + 1);
      setMode(next); setLeft(LEN[next]); setEnd(0);
      toast(next === 'rest' ? t('Well done! Take a 5 minute break.', 'أحسنت! خذ استراحة 5 دقائق.') : t('Break over. Back to study.', 'انتهت الاستراحة. ارجع للدراسة.'));
    }, 500);
    return () => clearInterval(i);
  }, [end, mode]);
  const pick = (m: 'focus' | 'rest') => { setMode(m); setLeft(LEN[m]); setEnd(0); };
  return (
    <section className="card mb-4 flex flex-wrap items-center gap-3">
      <LuTimer className="size-6 text-primary" />
      <span className="font-mono text-3xl font-extrabold tabular-nums" dir="ltr">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</span>
      <button className={`chip ${mode === 'focus' ? 'chip-on' : ''}`} onClick={() => pick('focus')}>{t('Study 25', 'دراسة 25')}</button>
      <button className={`chip ${mode === 'rest' ? 'chip-on' : ''}`} onClick={() => pick('rest')}>{t('Break 5', 'استراحة 5')}</button>
      <button className="btn" onClick={() => setEnd(end ? 0 : Date.now() + left * 1000)}>{end ? <LuPause /> : <LuPlay />}{end ? t('Pause', 'إيقاف') : t('Start', 'ابدأ')}</button>
      <button className="icon-btn" aria-label={t('Reset', 'إعادة')} onClick={() => pick(mode)}><LuRotateCcw /></button>
      <span className="text-sm text-muted">{t('Rounds', 'الجولات')}: {rounds}</span>
    </section>
  );
}
