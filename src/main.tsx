import {Component, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import {installStaticHostApiBridge} from './services/apiBridge.ts';

installStaticHostApiBridge();

const isPreviewDevHost =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-'));

if (isPreviewDevHost) {
  // In preview/dev mode, passively clear any previously registered Service Worker
  // without triggering an automatic reload burst on the preview proxy.
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((registration) => registration.unregister())),
      )
      .then(() => {
        if (typeof caches !== 'undefined') {
          return caches
            .keys()
            .then((keys) => Promise.all(keys.map((key) => caches.delete(key))));
        }
        return undefined;
      })
      .catch(() => undefined);
  }
} else {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (registration) {
        window.setInterval(() => {
          void registration.update();
        }, 60_000);
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            void registration.update();
          }
        });
      }
    },
  });

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    let reloadingForSw = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloadingForSw) return;
      try {
        const key = 'jitdermtae_sw_reload_at';
        const last = Number(sessionStorage.getItem(key) || '0');
        if (last && Date.now() - last < 15_000) return;
        sessionStorage.setItem(key, String(Date.now()));
      } catch {
        // Ignore storage errors
      }
      reloadingForSw = true;
      window.location.reload();
    });
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    try {
      const guardKey = 'jitdermtae_chunk_reload_at';
      const last = Number(sessionStorage.getItem(guardKey) || '0');
      if (!last || Date.now() - last > 15_000) {
        sessionStorage.setItem(guardKey, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });
}

class RootErrorBoundary extends Component<
  {children: ReactNode},
  {hasError: boolean}
> {
  state = {hasError: false};

  static getDerivedStateFromError(): {hasError: boolean} {
    return {hasError: true};
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8FF] p-6 text-center font-sans">
          <div className="max-w-md rounded-2xl border border-[#E5DCFA] bg-white p-6 shadow-sm">
            <h1 className="text-lg font-bold text-[#3D2C7A]">
              หน้าแอปกำลังโหลดข้อมูลล่าสุดค่ะ
            </h1>
            <p className="mt-2 text-sm text-[#5F547F]">
              กรุณากดปุ่มด้านล่างเพื่อรีเฟรชหน้าจออีกครั้งนะคะ
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#5846B4] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#46359A]"
            >
              รีเฟรชหน้าแอป
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>,
);
