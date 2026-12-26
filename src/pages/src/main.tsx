import { createRoot } from 'react-dom/client';
import { AppProvider, useApp } from './lib/app';
import { useRoute } from './lib/router';
import { configured } from './lib/supabase';
import { Header, Footer } from './components/layout';
import { useFocus, FOCUS_PAGES } from './lib/focus';
import { Page } from './components/ui';
import Welcome from './pages/welcome';
import { Subjects, Subject, Library, Search, Academy } from './pages/learn';
import { Quizzes, TakeQuiz } from './pages/quiz';
import { Projects, News, Notifications, useNotifications } from './pages/community';
import Fun from './pages/fun';
import { LessonPage } from './pages/lessons';
import Planner from './pages/planner';
import { Career, Support, About } from './pages/info';
import { Login, Reset, Dashboard } from './pages/account';
import Admin from './pages/admin';

function App() {
  const { parts, query } = useRoute();
  const { t } = useApp();
  const [page = '', id] = parts;
  const notes = useNotifications();
  const focused = useFocus();
  const view = () => {
    if (focused && page && !FOCUS_PAGES.includes(page)) return <Academy />;
    switch (page) {
      case '': return <Welcome />;
      case 'subjects': return <Subjects stage={id} />;
      case 'subject': return parts[2] ? <LessonPage key={parts[2]} subjectId={id} n={Number(parts[2])} /> : <Subject id={id} />;
      case 'academy': return <Academy id={id} />;
      case 'library': return <Library />;
      case 'search': return <Search query={query.get('q') ?? ''} />;
      case 'quizzes': return <Quizzes />;
      case 'quiz': return <TakeQuiz key={id} id={id} />;
      case 'projects': return <Projects />;
      case 'news': return <News />;
      case 'fun': return <Fun tab={id} />;
      case 'planner': return <Planner />;
      case 'career': return <Career />;
      case 'support': return <Support />;
      case 'about': return <About />;
      case 'login': return <Login />;
      case 'reset': return <Reset />;
      case 'dashboard': return <Dashboard />;
      case 'notifications': return <Notifications n={notes} />;
      case 'admin': return <Admin tab={id} />;
      default: return <Page title={t('Page not found', 'الصفحة غير موجودة')}><a className="btn" href="#/">{t('Go home', 'الرئيسية')}</a></Page>;
    }
  };
  return (<><Header page={page} unread={notes.unread} /><div className="min-h-[60vh]">{view()}</div><Footer /></>);
}

createRoot(document.getElementById('root')!).render(
  configured
    ? <AppProvider><App /></AppProvider>
    : <div style={{ padding: 24, fontFamily: 'sans-serif' }}><h1>CS Portal needs setup</h1><p>Set SUPABASE_URL and SUPABASE_ANON_KEY, then rebuild. See README.md.</p></div>,
);
