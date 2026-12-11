import {createRoot} from 'react-dom/client';
import AppView from './AppView.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  const isExtErr = (text: string) =>
    text.includes('chrome-extension://') ||
    text.includes('moz-extension://') ||
    text.includes('Failed to connect to MetaMask') ||
    text.includes('inpage.js');

  window.addEventListener(
    'error',
    (e) => {
      const info = `${e.message || ''} ${e.filename || ''} ${e.error?.stack || ''}`;
      if (isExtErr(info)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );

  window.addEventListener(
    'unhandledrejection',
    (e) => {
      const reason = e.reason;
      const info = `${reason?.message || String(reason || '')} ${reason?.stack || ''}`;
      if (isExtErr(info)) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore service worker registration errors in restricted iframe/preview contexts
      });
    });
  }
}

createRoot(document.getElementById('root')!).render(<AppView />);
