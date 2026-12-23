import { useEffect, useState } from 'react';
// Hash routing: works on any static host without rewrite rules.
const read = () => {
  const [path, query = ''] = location.hash.slice(1).split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(query) };
};
export function useRoute() {
  const [route, set] = useState(read);
  useEffect(() => {
    const f = () => { set(read()); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return route;
}
export const go = (to: string) => { location.hash = to; };
