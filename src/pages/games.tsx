import { useEffect, useState } from 'react';
import { LuRotateCcw } from 'react-icons/lu';
import { useApp } from '../lib/app';

const mix = <T,>(a: T[]) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

const PUZZLES: [string, string, string[]][] = [
  ['C++: print 1 to 5', 'C++: اطبع من 1 إلى 5', ['#include <iostream>', 'int main() {', '  for (int i = 1; i <= 5; i++)', '    std::cout << i << " ";', '  return 0;', '}']],
  ['C++: a simple class', 'C++: كلاس بسيط', ['#include <iostream>', 'class Dog {', 'public:', '  void bark() { std::cout << "Woof"; }', '};', 'int main() { Dog d; d.bark(); }']],
  ['Dart: add two numbers', 'Dart: اجمع عددين', ['int add(int a, int b) {', '  return a + b;', '}', 'void main() {', '  final sum = add(2, 3);', '  print(sum);', '}']],
  ['Python: sum of a list', 'Python: مجموع قائمة', ['numbers = [3, 5, 7]', 'total = 0', 'for n in numbers:', '    total += n', 'print(total)']],
  ['SQL: top students', 'SQL: الطلبة المتفوقون', ['SELECT name, grade', 'FROM students', 'WHERE grade >= 90', 'ORDER BY grade DESC', 'LIMIT 3;']],
];

function CodeOrder() {
  const { t } = useApp();
  const [n, setN] = useState(0);
  const lines = PUZZLES[n][2];
  const [pool, setPool] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const reset = () => { setPool(mix(lines.map((_, i) => i))); setPicked([]); };
  useEffect(reset, [n]);
  const done = picked.length === lines.length;
  const right = done && picked.every((i, k) => lines[i] === lines[k]);
  const row = (i: number, onClick: () => void) => <button key={i} type="button" onClick={onClick} className="card card-hover block w-full whitespace-pre py-2! text-start font-mono text-sm" dir="ltr">{lines[i]}</button>;
  return (
    <div className="space-y-3">
      <select className="input" aria-label={t('Puzzle', 'اللغز')} value={n} onChange={(e) => setN(Number(e.target.value))}>{PUZZLES.map((p, i) => <option key={p[0]} value={i}>{t(p[0], p[1])}</option>)}</select>
      <p className="text-sm text-muted">{t('Tap the lines in the right order. Tap a placed line to take it back.', 'اضغط الأسطر بالترتيب الصحيح. اضغط السطر المرتب لإرجاعه.')}</p>
      <div className="min-h-16 space-y-1 rounded-2xl border-2 border-dashed border-line p-2" data-testid="answer">{picked.map((i) => row(i, () => { setPicked(picked.filter((x) => x !== i)); setPool([...pool, i]); }))}</div>
      <div className="space-y-1" data-testid="pool">{pool.map((i) => row(i, () => { setPool(pool.filter((x) => x !== i)); setPicked([...picked, i]); }))}</div>
      {done && <p role="status" className={`card font-bold ${right ? 'text-emerald-600' : 'text-red-600'}`}>{right ? t('Correct! 🎉', 'صحيح! 🎉') : t('Not yet. Try moving some lines.', 'بعده، جرّب تغيّر ترتيب بعض الأسطر.')}</p>}
      <button className="btn-ghost" onClick={reset}><LuRotateCcw />{t('Start again', 'من جديد')}</button>
    </div>
  );
}

/** Switch bits on to build the target number before time runs out. */
function Binary() {
  const { t } = useApp();
  const next = () => 1 + Math.floor(Math.random() * 255);
  const [bits, setBits] = useState(Array(8).fill(0));
  const [target, setTarget] = useState(next);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(60);
  const [on, setOn] = useState(false);
  const [best, setBest] = useState(() => { try { return Number(localStorage.getItem('csp.binary') || 0); } catch { return 0; } });
  useEffect(() => {
    if (!on) return;
    if (!left) { setOn(false); if (score > best) { setBest(score); try { localStorage.setItem('csp.binary', String(score)); } catch { /* ignore */ } } return; }
    const i = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(i);
  }, [on, left]);
  const value = bits.reduce((a, b) => a * 2 + b, 0);
  function flip(i: number) {
    const b = bits.map((x, k) => (k === i ? 1 - x : x));
    if (b.reduce((a, x) => a * 2 + x, 0) === target) { setScore(score + 1); setBits(Array(8).fill(0)); setTarget(next()); } else setBits(b);
  }
  return (
    <div className="card text-center">
      <p className="text-sm text-muted">{t('Build the number in binary. 60 seconds.', 'كوّن العدد بالنظام الثنائي خلال 60 ثانية.')}</p>
      {on ? <>
        <p className="text-sm">⏱️ {left} · {t('Score', 'النقاط')} {score}</p>
        <p className="my-2 text-5xl font-extrabold text-primary" data-testid="target">{target}</p>
        <div className="flex justify-center gap-1" dir="ltr">{bits.map((b, i) => <button key={i} aria-label={`bit ${128 >> i}`} aria-pressed={!!b} onClick={() => flip(i)} className={`flex w-10 flex-col items-center rounded-xl border border-line py-2 ${b ? 'bg-primary text-white' : ''}`}><b className="text-xl">{b}</b><span className="text-[10px]">{128 >> i}</span></button>)}</div>
        <p className="mt-2" dir="ltr">= {value}</p>
      </> : <>
        {!left && <p className="my-2 text-xl font-bold">{t('Time! Your score', 'انتهى الوقت! نتيجتك')}: {score}</p>}
        <p className="my-2 text-sm">{t('Your best on this device', 'أفضل نتيجة على هذا الجهاز')}: {best}</p>
        <button className="btn" onClick={() => { setScore(0); setLeft(60); setBits(Array(8).fill(0)); setTarget(next()); setOn(true); }}>{t('Play', 'العب')}</button>
      </>}
    </div>
  );
}

const LOCKS: { q: [string, string]; code?: string; a: string; hint: [string, string] }[] = [
  { q: ['The lab door shows a binary number. Type it in decimal.', 'على باب المختبر عدد ثنائي. اكتبه بالعشري.'], code: '101101', a: '45', hint: ['Values from the right: 1, 2, 4, 8, 16, 32', 'قيم الخانات من اليمين: 1، 2، 4، 8، 16، 32'] },
  { q: ['A note: each letter was moved 3 places forward. What is the word?', 'ورقة مكتوب عليها: كل حرف تقدّم 3 أماكن. شنو الكلمة؟'], code: 'SBWKRQ', a: 'PYTHON', hint: ['S goes back to P', 'الحرف S يرجع إلى P'] },
  { q: ['The computer screen asks: what does this print?', 'شاشة الحاسبة تسأل: ماذا يطبع هذا؟'], code: 'int x = 1;\nfor (int i = 0; i < 4; i++)\n  x = x * 2;\ncout << x - 3;', a: '13', hint: ['x doubles 4 times', 'قيمة x تتضاعف 4 مرات'] },
  { q: ['The lamp must light (output 1) and C = 0. Type A then B, like 01.', 'المصباح لازم يضوي (الناتج 1) و C = 0. اكتب A ثم B مثل 01.'], code: '(A AND NOT B) OR C', a: '10', hint: ['With C = 0, the left side must be true', 'بما أن C = 0 لازم الطرف الأيسر يصير صحيح'] },
  { q: ['Last lock: type the popped values in order, with no spaces.', 'القفل الأخير: اكتب القيم الخارجة من المكدس بالترتيب بدون فراغات.'], code: 'push(4); push(7); pop();\npush(2); push(9); pop(); pop();', a: '792', hint: ['Last in, first out', 'آخر داخل أول خارج'] },
];
const TIME = 600;

function Escape() {
  const { t } = useApp();
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(TIME);
  const [n, setN] = useState(0);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const [hint, setHint] = useState(false);
  const out = n === LOCKS.length;
  useEffect(() => {
    if (!end || out) return;
    const i = setInterval(() => setLeft(Math.max(0, Math.round((end - Date.now()) / 1000))), 500);
    return () => clearInterval(i);
  }, [end, out]);
  const start = () => { setEnd(Date.now() + TIME * 1000); setLeft(TIME); setN(0); setValue(''); setWrong(false); setHint(false); };
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (!end || out || !left) return (
    <div className="card text-center">
      <p className="text-4xl">{out ? '🎉' : '🔐'}</p>
      <p className="my-2 font-bold">{out ? `${t('You escaped! Time used', 'هربت! الوقت المستغرق')}: ${clock(TIME - left)}` : end ? t('Time is up. The door stays locked.', 'خلص الوقت، وبقى الباب مقفل.') : t('You are locked in the computer lab. Open 5 locks in 10 minutes.', 'انقفل عليك مختبر الحاسوب. افتح 5 أقفال خلال 10 دقائق.')}</p>
      <button className="btn" onClick={start}>{end ? t('Play again', 'العب مرة ثانية') : t('Start', 'ابدأ')}</button>
    </div>
  );
  const lock = LOCKS[n];
  return (
    <form className="card space-y-3" onSubmit={(e) => {
      e.preventDefault();
      if (value.replace(/\s/g, '').toUpperCase() === lock.a) { setN(n + 1); setValue(''); setWrong(false); setHint(false); } else setWrong(true);
    }}>
      <p className="flex justify-between text-sm font-bold"><span>{t('Lock', 'القفل')} {n + 1}/{LOCKS.length}</span><span dir="ltr">⏱️ {clock(left)}</span></p>
      <p className="font-bold">{t(...lock.q)}</p>
      {lock.code && <pre className="overflow-x-auto rounded-xl border border-line p-3 font-mono" dir="ltr">{lock.code}</pre>}
      <input className="input font-mono" dir="ltr" aria-label={t('Code', 'الرمز')} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
      {wrong && <p role="alert" className="text-red-600">{t('The lock did not open.', 'القفل ما انفتح.')}</p>}
      {hint && <p className="text-sm text-muted">💡 {t(...lock.hint)}</p>}
      <div className="flex gap-2"><button className="btn">{t('Open', 'افتح')}</button><button type="button" className="btn-ghost" onClick={() => setHint(true)}>{t('Hint', 'تلميح')}</button></div>
    </form>
  );
}

type Op = [string, string?, (string | number)?];
const PROGRAMS: { name: [string, string]; mem: number[]; code: Op[] }[] = [
  { name: ['Level 1: add two numbers', 'المستوى 1: جمع عددين'], mem: [5, 8, 0], code: [['LOAD', 'A', 0], ['LOAD', 'B', 1], ['ADD', 'A', 'B'], ['STORE', 'A', 2], ['HALT']] },
  { name: ['Level 2: swap two values', 'المستوى 2: تبديل قيمتين'], mem: [7, 2, 0], code: [['LOAD', 'A', 0], ['LOAD', 'B', 1], ['STORE', 'A', 1], ['STORE', 'B', 0], ['HALT']] },
  { name: ['Level 3: multiply with a loop', 'المستوى 3: ضرب باستخدام حلقة'], mem: [3, 4, 0], code: [['MOVI', 'A', 0], ['LOAD', 'B', 0], ['LOAD', 'C', 1], ['MOVI', 'D', 1], ['ADD', 'A', 'C'], ['SUB', 'B', 'D'], ['JNZ', 'B', 5], ['STORE', 'A', 2], ['HALT']] },
];
const show = ([op, x, y]: Op) => op === 'HALT' ? op : op === 'LOAD' || op === 'STORE' ? `${op} ${x}, [${y}]` : `${op} ${x}, ${y}`;

/** The player executes each instruction by hand, like a processor. */
function Cpu() {
  const { t } = useApp();
  const [level, setLevel] = useState(0);
  const fresh = () => ({ pc: 0, reg: { A: 0, B: 0, C: 0, D: 0 } as Record<string, number>, mem: [...PROGRAMS[level].mem], lives: 3 });
  const [m, setM] = useState(fresh);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);
  const restart = () => { setM(fresh()); setValue(''); setWrong(false); };
  useEffect(restart, [level]);
  const code = PROGRAMS[level].code;
  const [op, x = '', y = 0] = code[m.pc];
  const done = op === 'HALT';
  // the value the destination must hold, or for a jump the number of the next line
  const want = op === 'LOAD' ? m.mem[+y] : op === 'STORE' ? m.reg[x] : op === 'MOVI' ? +y : op === 'ADD' ? m.reg[x] + m.reg[y] : op === 'SUB' ? m.reg[x] - m.reg[y] : op === 'JNZ' ? (m.reg[x] !== 0 ? +y : m.pc + 2) : 0;
  const ask = op === 'JNZ' ? t('Which line runs next?', 'ما رقم السطر التالي؟') : op === 'STORE' ? `${t('New value of memory', 'القيمة الجديدة للذاكرة')} [${y}]` : `${t('New value of register', 'القيمة الجديدة للمسجل')} ${x}`;
  function run(e: { preventDefault(): void }) {
    e.preventDefault();
    if (value.trim() === '' || Number(value) !== want) { setWrong(true); setM({ ...m, lives: m.lives - 1 }); return; }
    const reg = { ...m.reg }, mem = [...m.mem];
    let pc = m.pc + 1;
    if (op === 'STORE') mem[+y] = want; else if (op === 'JNZ') pc = want - 1; else reg[x] = want;
    setM({ ...m, reg, mem, pc }); setValue(''); setWrong(false);
  }
  const box = (label: string, v: number) => <div key={label} className="rounded-xl border border-line p-2 text-center"><p className="text-xs text-muted">{label}</p><b className="text-xl" data-testid={label}>{v}</b></div>;
  return (
    <div className="space-y-3">
      <select className="input" aria-label={t('Level', 'المستوى')} value={level} onChange={(e) => setLevel(Number(e.target.value))}>{PROGRAMS.map((p, i) => <option key={i} value={i}>{t(...p.name)}</option>)}</select>
      <p className="text-sm text-muted">{t('You are the processor. Carry out the marked line. 3 mistakes and the system crashes.', 'أنت المعالج. نفّذ السطر المؤشر. 3 أخطاء وينهار النظام.')}</p>
      <ol className="card font-mono text-sm" dir="ltr">{code.map((c, i) => <li key={i} aria-current={i === m.pc} className={`rounded-lg px-2 py-1 ${i === m.pc ? 'bg-primary text-white' : ''}`}>{i + 1}. {show(c)}</li>)}</ol>
      <div className="grid grid-cols-4 gap-2" dir="ltr">{Object.entries(m.reg).map(([k, v]) => box(k, v))}</div>
      <div className="grid grid-cols-3 gap-2" dir="ltr">{m.mem.map((v, i) => box(`[${i}]`, v))}</div>
      {!m.lives ? <p role="alert" className="card text-center font-bold text-red-600">💥 {t('System crash!', 'انهار النظام!')}</p>
        : done ? <p role="status" className="card text-center font-bold text-emerald-600">✅ {t('Program finished correctly!', 'خلص البرنامج بنجاح!')}</p>
        : <form className="card space-y-2" onSubmit={run}>
          <p className="font-bold">{ask}</p>
          <input className="input font-mono" type="number" dir="ltr" aria-label={t('Value', 'القيمة')} value={value} onChange={(e) => setValue(e.target.value)} />
          {wrong && <p role="alert" className="text-red-600">{t('Wrong value', 'قيمة خاطئة')} · {'❤️'.repeat(m.lives)}</p>}
          <button className="btn">{t('Execute', 'نفّذ')}</button>
        </form>}
      <button className="btn-ghost" onClick={restart}><LuRotateCcw />{t('Start again', 'من جديد')}</button>
    </div>
  );
}

export default function Games() {
  const { t } = useApp();
  const [game, setGame] = useState<'escape' | 'cpu' | 'code' | 'binary'>('escape');
  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex flex-wrap gap-2">
        <button className={`chip ${game === 'escape' ? 'chip-on' : ''}`} onClick={() => setGame('escape')}>🔐 {t('Escape room', 'غرفة الهروب')}</button>
        <button className={`chip ${game === 'cpu' ? 'chip-on' : ''}`} onClick={() => setGame('cpu')}>🧠 {t('You are the CPU', 'أنت المعالج')}</button>
        <button className={`chip ${game === 'code' ? 'chip-on' : ''}`} onClick={() => setGame('code')}>🧩 {t('Order the code', 'رتّب الكود')}</button>
        <button className={`chip ${game === 'binary' ? 'chip-on' : ''}`} onClick={() => setGame('binary')}>💡 {t('Binary lights', 'تحدي الثنائي')}</button>
      </div>
      {game === 'escape' ? <Escape /> : game === 'cpu' ? <Cpu /> : game === 'code' ? <CodeOrder /> : <Binary />}
    </div>
  );
}
