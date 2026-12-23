import { LuCodeXml, LuShieldCheck, LuBrainCircuit, LuChartColumn, LuNetwork, LuGlobe, LuExternalLink } from 'react-icons/lu';
import { useApp } from '../lib/app';
import { db } from '../lib/supabase';
import { Page, Field, Form } from '../components/ui';

export function Career() {
  const { t } = useApp();
  const paths: [typeof LuGlobe, string, string, string, string, string][] = [
    [LuCodeXml, 'Software development', 'تطوير البرمجيات', 'Design, build and test applications. Start with one language, data structures and Git.', 'تصميم التطبيقات وبناؤها واختبارها. ابدأ بلغة واحدة وهياكل البيانات وGit.', 'https://roadmap.sh/backend'],
    [LuShieldCheck, 'Cybersecurity', 'الأمن السيبراني', 'Protect systems and data. Learn networking, Linux and secure coding.', 'حماية الأنظمة والبيانات. تعلّم الشبكات ولينكس والبرمجة الآمنة.', 'https://roadmap.sh/cyber-security'],
    [LuBrainCircuit, 'Artificial Intelligence', 'الذكاء الاصطناعي', 'Build models that learn. Focus on Python, linear algebra and probability.', 'بناء نماذج تتعلم. ركّز على Python والجبر الخطي والاحتمالات.', 'https://roadmap.sh/ai-engineer'],
    [LuChartColumn, 'Data Science', 'علم البيانات', 'Turn data into decisions with SQL, statistics and visualisation.', 'تحويل البيانات إلى قرارات باستخدام SQL والإحصاء والتمثيل البياني.', 'https://roadmap.sh/ai-data-scientist'],
    [LuNetwork, 'Networking', 'الشبكات', 'Design and run networks. Learn TCP/IP, routing and switching.', 'تصميم الشبكات وإدارتها. تعلّم TCP/IP والتوجيه والتبديل.', 'https://roadmap.sh/devops'],
    [LuGlobe, 'Web Development', 'تطوير الويب', 'Create websites and web apps with HTML, CSS, JavaScript and a backend.', 'إنشاء المواقع وتطبيقات الويب.', 'https://roadmap.sh/frontend'],
  ];
  const guides: [string, string, [string, string][]][] = [
    ['Resume and CV', 'السيرة الذاتية', [['Keep it to one page as a student.', 'اجعلها صفحة واحدة كطالب.'], ['List projects with GitHub links and what you built.', 'اذكر مشاريعك مع روابط GitHub وما أنجزته فيها.'], ['Name real skills only; be ready to discuss each one.', 'اذكر المهارات الحقيقية فقط وكن مستعداً لمناقشتها.']]],
    ['Interview preparation', 'التحضير للمقابلات', [['Practise data structure problems weekly.', 'تدرّب أسبوعياً على مسائل هياكل البيانات.'], ['Explain your thinking out loud while solving.', 'اشرح تفكيرك بصوت مسموع أثناء الحل.'], ['Prepare two stories about teamwork and problems you solved.', 'حضّر قصتين عن العمل الجماعي ومشكلات حللتها.']]],
  ];
  const links: [string, string][] = [['Google Summer of Code', 'https://summerofcode.withgoogle.com/'], ['Outreachy', 'https://www.outreachy.org/'], ['MLH Fellowship', 'https://fellowship.mlh.io/']];
  return (
    <Page title={t('Career Center', 'مركز المهن')} sub={t('Career paths and how to prepare for them.', 'المسارات المهنية وكيفية الاستعداد لها.')}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{paths.map(([I, en, ar, d, da, url]) => <article key={en} className="card card-hover"><span className="icon-box mb-3"><I /></span><h2 className="font-bold">{t(en, ar)}</h2><p className="mt-1 text-sm text-muted">{t(d, da)}</p><a className="btn-ghost mt-3" href={url} target="_blank" rel="noopener noreferrer"><LuExternalLink />{t('Roadmap', 'خارطة الطريق')}</a></article>)}</div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">{guides.map(([en, ar, list]) => <section key={en} className="card"><h2 className="font-extrabold">{t(en, ar)}</h2><ul className="mt-2 list-disc ps-5 text-sm space-y-1">{list.map((l) => <li key={l[0]}>{t(...l)}</li>)}</ul></section>)}</div>
      <section className="card mt-6"><h2 className="font-extrabold">{t('Internship resources', 'فرص التدريب')}</h2><p className="text-sm text-muted">{t('Check each programme for current dates and eligibility.', 'راجع كل برنامج لمعرفة المواعيد وشروط التقديم.')}</p><div className="mt-3 flex flex-wrap gap-2">{links.map(([n, u]) => <a key={n} className="btn-ghost" href={u} target="_blank" rel="noopener noreferrer"><LuExternalLink />{n}</a>)}</div></section>
    </Page>
  );
}

export function Support() {
  const { t, user, toast } = useApp();
  const faqs: [string, string, string, string][] = [
    ['Do I need an account?', 'هل أحتاج إلى حساب؟', 'You can browse without one. Quizzes, favorites, the planner and project submission need an account.', 'يمكنك التصفح بدونه. الاختبارات والمفضلة والمنظّم وإرسال المشاريع تحتاج حساباً.'],
    ['Is this an official university website?', 'هل هذا موقع رسمي للجامعة؟', 'No. It is an independent student initiative.', 'لا، إنه مبادرة طلابية مستقلة.'],
    ['When will my project appear?', 'متى يظهر مشروعي؟', 'After an administrator reviews and approves it.', 'بعد أن يراجعه المشرف ويوافق عليه.'],
    ['I forgot my password.', 'نسيت كلمة المرور.', 'Use “Forgot password” on the sign-in page.', 'استخدم «نسيت كلمة المرور» في صفحة الدخول.'],
  ];
  return (
    <Page title={t('Contact & support', 'الاتصال والدعم')}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Form key={user?.id} className="card" submit={t('Send', 'إرسال')} onSubmit={async (f, el) => {
          await db.insert('feedback', { kind: f.get('kind'), name: String(f.get('name')).trim(), email: f.get('email'), message: String(f.get('message')).trim() });
          el.reset(); toast(t('Thank you. Your message was received.', 'شكراً، وصلت رسالتك.'));
        }}>
          <Field label={t('Type', 'النوع')}><select name="kind" className="input"><option value="contact">{t('Contact', 'تواصل')}</option><option value="suggestion">{t('Suggestion', 'اقتراح')}</option><option value="broken_link">{t('Report a broken link', 'إبلاغ عن رابط معطّل')}</option><option value="resource_request">{t('Request a resource', 'طلب مورد دراسي')}</option></select></Field>
          <Field label={t('Name', 'الاسم')}><input name="name" className="input" required minLength={2} maxLength={100} defaultValue={user?.full_name} /></Field>
          <Field label={t('Email', 'البريد الإلكتروني')}><input name="email" type="email" className="input" required defaultValue={user?.email} dir="ltr" /></Field>
          <Field label={t('Message (at least 10 characters)', 'الرسالة (10 أحرف على الأقل)')}><textarea name="message" className="input" rows={5} required minLength={10} maxLength={3000} /></Field>
        </Form>
        <section><h2 className="mb-3 text-xl font-extrabold">{t('Frequently asked questions', 'الأسئلة الشائعة')}</h2>{faqs.map(([q, qa, a, aa]) => <details key={q} className="card mb-2"><summary className="cursor-pointer font-bold">{t(q, qa)}</summary><p className="mt-2 text-muted">{t(a, aa)}</p></details>)}</section>
      </div>
    </Page>
  );
}

export function About() {
  const { t } = useApp();
  return (
    <Page title={t('About CS Portal', 'حول CS Portal')} sub="Learn. Code. Innovate. Succeed.">
      <p className="card">{t('CS Portal is a student platform for the four Computer Science stages. It is independent and is not officially endorsed by any university.', 'CS Portal منصة طلابية لمراحل علوم الحاسوب الأربع، وهي مستقلة وغير معتمدة رسمياً من أي جامعة.')}</p>
      <section className="card mt-4 flex flex-col items-center text-center">
        <h2 className="text-sm font-bold text-primary">{t('About the Developer', 'عن المطوّرة')}</h2>
        <span className="my-4 grid size-20 place-items-center rounded-full bg-linear-to-br from-primary to-cyan text-2xl font-extrabold text-white">ZS</span>
        <p className="text-2xl font-extrabold">Zahraa Sameer</p><p className="font-semibold text-muted">Founder &amp; Developer</p>
        <p className="mt-3 max-w-xl" dir="ltr">“CS Portal is an educational initiative created to support Computer Science students by bringing academic resources, programming education, and student services together in one accessible platform.”</p>
        <p className="mt-4 text-sm font-bold">Designed &amp; Developed by Zahraa Sameer</p>
      </section>
    </Page>
  );
}
