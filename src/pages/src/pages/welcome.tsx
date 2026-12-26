import { LuArrowLeft, LuCodeXml } from 'react-icons/lu';
import { useApp } from '../lib/app';

/** The first screen: a welcome and one way in. */
export default function Welcome() {
  const { t, user } = useApp();
  return (
    <main className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center gap-4 px-4 py-10 text-center">
      <span className="grid size-20 place-items-center rounded-3xl bg-linear-to-br from-primary to-cyan text-4xl text-white"><LuCodeXml /></span>
      <h1 className="text-3xl font-extrabold">{t('Welcome to your CS world', 'أهلاً بيك بعالم علوم الحاسوب')}</h1>
      <p className="text-muted" dir="ltr">Learn. Code. Innovate. Succeed.</p>
      <a className="btn mt-2 px-10! text-lg" href="#/academy">{t('Start', 'ابدأ')}<LuArrowLeft /></a>
      {!user && <a className="text-sm text-primary underline" href="#/login">{t('I have an account', 'عندي حساب')}</a>}
    </main>
  );
}
