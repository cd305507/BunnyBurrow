import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { loadSignFonts } from './game/signLettering';
import './index.css';

// Prevent accidental iOS Safari left/right-edge swipe-back & macOS trackpad horizontal back navigation
if (typeof window !== 'undefined') {
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      const x = e.touches[0].clientX;
      const w = window.innerWidth;
      if (x <= 32 || x >= w - 32) {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button, a, input, textarea, select, [role="button"]')) {
          return;
        }
        e.preventDefault();
      }
    },
    { passive: false },
  );

  window.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        let el = e.target as HTMLElement | null;
        while (el && el !== document.body) {
          const style = window.getComputedStyle(el);
          if (
            (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
            el.scrollWidth > el.clientWidth + 1
          ) {
            return;
          }
          el = el.parentElement;
        }
        e.preventDefault();
      }
    },
    { passive: false },
  );
  // Safari/WebKit can abort background IndexedDB transactions (e.g. Firebase heartbeat
  // storage when switching tabs or locking the screen), emitting a benign DOMException.
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    if (!reason || typeof reason !== 'object') return;
    const name = 'name' in reason ? String((reason as { name?: unknown }).name ?? '') : '';
    const message =
      'message' in reason ? String((reason as { message?: unknown }).message ?? '') : '';
    const stack = 'stack' in reason ? String((reason as { stack?: unknown }).stack ?? '') : '';
    const isBenignSafariIdbAbort =
      (name === 'AbortError' &&
        (message === '' ||
          message === 'AbortError' ||
          message.toLowerCase().includes('abort') ||
          message.toLowerCase().includes('indexed') ||
          stack.includes('index.esm') ||
          stack.includes('wrap-idb-value'))) ||
      ((name === 'UnknownError' || name === 'InvalidStateError') &&
        (message.toLowerCase().includes('indexed database') ||
          message.toLowerCase().includes('transaction') ||
          stack.includes('wrap-idb-value')));
    if (isBenignSafariIdbAbort) {
      event.preventDefault();
    }
  });
}

// Signs are drawn on canvas, so their fonts must be ready before the world is built
void loadSignFonts()
  .catch(() => {})
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <ErrorBoundary>
        <App />
      </ErrorBoundary>,
    );
  });
