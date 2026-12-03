import { useEffect, useState } from 'react';
import CatalogApp from './CatalogApp';
import DefensePage from './defense/DefensePage';
import { getPathname } from './lib/nav';

function usePathname() {
  const [path, setPath] = useState(() => getPathname());
  useEffect(() => {
    const onPop = () => setPath(getPathname());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return path;
}

export default function App() {
  const path = usePathname();
  const isDefense = path === '/defense' || path.startsWith('/defense/');

  if (isDefense) {
    return <DefensePage />;
  }

  return <CatalogApp />;
}
