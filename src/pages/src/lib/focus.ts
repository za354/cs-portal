import { useApp } from './app';

// true: visitors and students see the roadmaps only. Change to false to bring every section back.
export const FOCUS = true;
// Pages that stay open so people can still sign in and save their progress.
export const FOCUS_PAGES = ['academy', 'subjects', 'subject', 'quiz', 'login', 'reset', 'dashboard', 'about'];

/** Staff always see the whole site. */
export function useFocus() {
  const { user } = useApp();
  return FOCUS && (!user || user.role === 'student');
}
