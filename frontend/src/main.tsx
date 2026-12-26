import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/newsreader/latin-500.css';
import '@fontsource/newsreader/latin-400-italic.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import './index.css';
import './field.css';
const Page = /^\/app(\/|$)/.test(location.pathname) ? lazy(() => import('./App')) : lazy(() => import('./Home'));
createRoot(document.getElementById('root')!).render(
  <StrictMode><Suspense fallback={<div className="start" role="status">Loading the field guide…</div>}><Page /></Suspense></StrictMode>
);
