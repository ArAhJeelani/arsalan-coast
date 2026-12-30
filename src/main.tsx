import { hydrateRoot } from 'react-dom/client';
import { App } from './App.tsx';
import './styles/index.css';

hydrateRoot(document.getElementById('root')!, <App />, {
  onRecoverableError: (e) => { if (import.meta.env.DEV) console.debug('hydration', e); },
});
