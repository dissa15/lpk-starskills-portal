import { useEffect, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Apakah hero beranda ([data-hero]) masih terlihat di layar.
 * SATU IntersectionObserver dipakai bersama (tombol Daftar di header HP & tombol kontak).
 */
let snapshot = { path: '', visible: false };
const listeners = new Set();
let observer = null;
let observedPath = null;
let retryTimer = 0;
let users = 0;

function emit(next) {
  snapshot = next;
  listeners.forEach((listener) => listener());
}

function stop() {
  window.clearTimeout(retryTimer);
  observer?.disconnect();
  observer = null;
  observedPath = null;
}

function observe(pathname) {
  if (observedPath === pathname) return;
  stop();
  observedPath = pathname;
  let tries = 0;
  const attach = () => {
    const hero = document.querySelector('[data-hero]');
    if (!hero) {
      // Beranda dimuat bertahap: coba lagi sebentar; halaman lain memang tanpa hero
      if (tries++ < 15) retryTimer = window.setTimeout(attach, 200);
      return;
    }
    observer = new IntersectionObserver(([entry]) => emit({ path: pathname, visible: entry.isIntersecting }));
    observer.observe(hero);
  };
  attach();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const getSnapshot = () => snapshot;

export function useHeroVisible(enabled = true) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === 'undefined') return undefined;
    users += 1;
    observe(pathname);
    return () => {
      users -= 1;
      if (users === 0) stop();
    };
  }, [enabled, pathname]);
  const state = useSyncExternalStore(subscribe, getSnapshot);
  // Status dicatat bersama halamannya agar tidak terbawa ke halaman lain (tanpa hero)
  return enabled && state.visible && state.path === pathname;
}
