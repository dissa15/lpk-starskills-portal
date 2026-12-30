import { useEffect, useRef, useState } from 'react';
import { hasBackendToken } from '../services/adminAuthService';
import { adminStore } from '../services/adminSession';

/**
 * Keluar otomatis setelah 30 menit tanpa aktivitas (klik, ketik, gulir) di halaman admin.
 * Sesi admin milik satu tab (services/adminSession), jadi waktu aktivitas terakhir juga
 * dihitung per tab. 1 menit sebelum habis, `secondsLeft` berisi hitung mundur.
 */
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 60 * 1000;
export const LAST_ACTIVITY_KEY = 'lpk_admin_last_activity';
const WRITE_THROTTLE_MS = 5000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

const readLastActivity = () => Number(adminStore.getItem(LAST_ACTIVITY_KEY)) || 0;

/** Catat aktivitas sekarang (dipakai juga saat login & tombol "Tetap masuk"). */
export function markAdminActivity() {
  const now = Date.now();
  adminStore.setItem(LAST_ACTIVITY_KEY, String(now));
  return now;
}

/**
 * @param {() => void} onTimeout dipanggil sekali saat waktu habis
 * @returns {{ secondsLeft: number | null, stayLoggedIn: () => void }}
 */
export function useIdleLogout(onTimeout) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const onTimeoutRef = useRef(onTimeout);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  });

  useEffect(() => {
    if (!hasBackendToken()) return undefined;
    if (!readLastActivity()) markAdminActivity();

    let finished = false;
    let warning = false;
    let lastWrite = 0;

    const tick = () => {
      if (finished) return;
      const left = readLastActivity() + IDLE_TIMEOUT_MS - Date.now();
      if (left <= 0) {
        finished = true;
        setSecondsLeft(null);
        onTimeoutRef.current?.();
      } else if (left <= IDLE_WARNING_MS) {
        warning = true;
        setSecondsLeft(Math.ceil(left / 1000));
      } else if (warning) {
        warning = false;
        setSecondsLeft(null);
      }
    };

    // Saat peringatan tampil, hanya tombol "Tetap masuk" yang memperpanjang sesi
    const onActivity = () => {
      if (finished || warning) return;
      const now = Date.now();
      if (now - lastWrite < WRITE_THROTTLE_MS) return;
      lastWrite = now;
      markAdminActivity();
    };
    const onScroll = () => onActivity();

    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, onActivity, { passive: true }));
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    document.addEventListener('visibilitychange', tick);
    const interval = window.setInterval(tick, 1000);
    tick();

    return () => {
      finished = true;
      window.clearInterval(interval);
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, onActivity));
      window.removeEventListener('scroll', onScroll, { capture: true });
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const stayLoggedIn = () => {
    markAdminActivity();
    setSecondsLeft(null);
  };

  return { secondsLeft, stayLoggedIn };
}
