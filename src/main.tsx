import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

const VERIFY_HASH = '#verify';

const Verify = import.meta.env.DEV
  ? lazy(() => import('./verify/Verify').then(({ Verify }) => ({ default: Verify })))
  : null;

function useLocationHash() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onHash = () => setHash(location.hash);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  return hash;
}

function Root() {
  const hash = useLocationHash();
  if (Verify && hash === VERIFY_HASH)
    return (
      <Suspense>
        <Verify />
      </Suspense>
    );
  return <App />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
