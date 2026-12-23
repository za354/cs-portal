import { useState } from 'react';
import { useApp } from '../lib/app';
import { auth, db } from '../lib/supabase';
import { Page, Field, Form, useData, NeedLogin } from '../components/ui';
import { go } from '../lib/router';
import { STAGES } from './home';
import { DeadlineAlert } from './planner';

export function Login() {
  const { t, toast, user } = useApp();
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in');
  const title = mode === 'in' ? t('Sign in', 'تسجيل الدخول') : mode === 'up' ? t('Create student account', 'إنشاء حساب طالب') : t('Reset password', 'استعادة كلمة المرور');
  if (user) return <Page title={t('You are signed in', 'أنت مسجّل الدخول')}><a className="btn" href="#/dashboard">{t('Go to my dashboard', 'إلى لوحتي')}</a></Page>;
  return (
    <Page title={title}>
      <div className="mx-auto max-w-md">
        <Form key={mode} className="card" submit={title} onSubmit={async (f) => {
          const email = String(f.get('email')), pass = String(f.get('password'));
          if (mode === 'forgot') { await auth.recover(email); toast(t('If the account exists, an e-mail is on its way.', 'إذا كان الحساب موجوداً ستصلك رسالة.')); return; }
          if (mode === 'up') {
            if (pass !== f.get('again')) throw new Error(t('Passwords do not match', 'كلمتا المرور غير متطابقتين'));
            const signedIn = await auth.signUp(email, pass, { full_name: String(f.get('name')).trim(), stage_id: f.get('stage') });
            if (!signedIn) { toast(t('Check your e-mail to confirm your account.', 'تحقق من بريدك لتأكيد الحساب.')); setMode('in'); return; }
          } else await auth.signIn(email, pass);
          go('/dashboard');
        }}>
          {mode === 'up' && <><Field label={t('Full name', 'الاسم الكامل')}><input name="name" className="input" required minLength={2} maxLength={100} autoComplete="name" /></Field>
            <Field label={t('Academic stage', 'المرحلة الدراسية')}><select name="stage" className="input">{STAGES.map(([n, en, ar]) => <option key={n} value={n}>{t(en, ar)}</option>)}</select></Field></>}
          <Field label={t('Email', 'البريد الإلكتروني')}><input name="email" type="email" className="input" required autoComplete="email" dir="ltr" /></Field>
          {mode !== 'forgot' && <Field label={t('Password', 'كلمة المرور')}><input name="password" type="password" className="input" required minLength={mode === 'up' ? 8 : 1} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} dir="ltr" /></Field>}
          {mode === 'up' && <Field label={t('Repeat password (8+ characters)', 'أعد كلمة المرور (8 أحرف فأكثر)')}><input name="again" type="password" className="input" required minLength={8} autoComplete="new-password" dir="ltr" /></Field>}
        </Form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-bold text-primary">
          <button onClick={() => setMode(mode === 'up' ? 'in' : 'up')}>{mode === 'up' ? t('I already have an account', 'لديّ حساب') : t('Create an account', 'إنشاء حساب')}</button>
          <button onClick={() => setMode(mode === 'forgot' ? 'in' : 'forgot')}>{mode === 'forgot' ? t('Back to sign in', 'العودة للدخول') : t('Forgot password?', 'نسيت كلمة المرور؟')}</button>
        </div>
      </div>
    </Page>
  );
}

export function Reset() {
  const { t, toast } = useApp();
  return <NeedLogin><Page title={t('Choose a new password', 'اختر كلمة مرور جديدة')}><Form className="card max-w-md" submit={t('Save', 'حفظ')} onSubmit={async (f) => { await auth.updatePassword(String(f.get('p'))); toast(t('Password changed', 'تم تغيير كلمة المرور')); go('/dashboard'); }}><Field label={t('New password', 'كلمة المرور الجديدة')}><input name="p" type="password" minLength={8} required className="input" dir="ltr" /></Field></Form></Page></NeedLogin>;
}

export function Dashboard() { return <NeedLogin><Dash /></NeedLogin>; }
function Dash() {
  const { t, user, reload, toast, lang } = useApp();
  const u = user!;
  const q = useData(async () => {
    const [tasks, results, favs, subjects] = await Promise.all([
      db.list('study_tasks', { done: 'is.false' }), db.list('quiz_results', { order: 'created_at.desc' }), db.list('favorites'),
      u.stage_id ? db.list('subjects', { stage_id: `eq.${u.stage_id}`, published: 'is.true', order: 'sort_order.asc' }) : Promise.resolve([]),
    ]);
    return { tasks, results, favs, subjects };
  }, [u.stage_id]);
  return (
    <Page title={`${t('Hello', 'مرحباً')}, ${u.full_name || u.email}`} sub={u.email}
      actions={<div className="flex gap-2">{u.role !== 'student' && <a className="btn" href="#/admin">{t('Admin dashboard', 'لوحة الإدارة')}</a>}<button className="btn-ghost" onClick={async () => { await auth.signOut(); go('/'); }}>{t('Sign out', 'تسجيل الخروج')}</button></div>}>
      <DeadlineAlert rows={q.data?.tasks ?? []} />
      <div className="grid grid-cols-3 gap-3">{([[t('Open tasks', 'مهام مفتوحة'), q.data?.tasks.filter((x) => x.kind !== 'note').length, 'planner'], [t('Quizzes taken', 'اختبارات'), q.data?.results.length, 'quizzes'], [t('Favorites', 'المفضلة'), q.data?.favs.length, 'library']] as const).map(([l, v, to]) => <a key={to} href={`#/${to}`} className="card card-hover text-center"><p className="text-3xl font-extrabold text-primary">{v ?? '–'}</p><p className="text-sm text-muted">{l}</p></a>)}</div>
      <h2 className="mb-3 mt-6 text-xl font-extrabold">{t('My stage subjects', 'مواد مرحلتي')}</h2>
      <div className="grid gap-3 sm:grid-cols-2">{q.data?.subjects.map((s) => <a key={s.id} href={`#/subject/${s.id}`} className="card card-hover font-bold">{lang === 'ar' && s.name_ar ? s.name_ar : s.name}</a>)}</div>
      <Form className="card mt-6 max-w-md" submit={t('Save profile', 'حفظ الملف الشخصي')} onSubmit={async (f) => { await db.update('profiles', { id: `eq.${u.id}` }, { full_name: String(f.get('name')).trim(), stage_id: Number(f.get('stage')) || null }); await reload(); toast(t('Saved', 'تم الحفظ')); }}>
        <Field label={t('Full name', 'الاسم الكامل')}><input name="name" className="input" required minLength={2} defaultValue={u.full_name} /></Field>
        <Field label={t('Academic stage', 'المرحلة الدراسية')}><select name="stage" className="input" defaultValue={u.stage_id ?? ''}><option value="">—</option>{STAGES.map(([n, en, ar]) => <option key={n} value={n}>{t(en, ar)}</option>)}</select></Field>
      </Form>
    </Page>
  );
}
