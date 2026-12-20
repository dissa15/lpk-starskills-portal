import { useEffect, useRef, useState } from 'react';
import { hasBackendToken } from '../services/adminAuthService';

/**
 * Keluar otomatis setelah 30 menit tanpa aktivitas (klik, ketik, gulir) di halaman admin.
 * Aktivitas dihitung lintas tab admin: waktu aktivitas terakhir disimpan di localStorage dan
 * disiarkan lewat BroadcastChannel (cadangan: event storage), jadi aktivitas di satu tab
 * menyegarkan semua tab. 1 menit sebelum habis, `secondsLeft` berisi hitung mundur.
 */
export const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
export const IDLE_WARNING_MS = 60 * 1000;
export const LAST_ACTIVITY_KEY = 'lpk_admin_last_activity';
const CHANNEL_NAME = 'lpk-admin-session';
const WRITE_THROTTLE_MS = 5000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'];

const readLastActivity = () => Number(localStorage.getItem(LAST_ACTIVITY_KEY)) || 0;

/** Catat aktivitas sekarang (dipakai juga saat login & tombol "Tetap masuk"). */
export function markAdminActivity(channel) {
  const now = Date.now();
  localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
  try {
    const ch = channel || ('BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null);
    ch?.postMessage({ type: 'activity', at: now });
    if (!channel) ch?.close();
  } catch {
    // BroadcastChannel tidak tersedia: tab lain tetap tahu lewat event storage
  }
  return now;
}

/** Beri tahu tab admin lain bahwa sesi sudah berakhir karena tidak aktif. */
function announceIdleLogout(channel) {
  try {
    channel?.postMessage({ type: 'idle-logout' });
  } catch {
    // abaikan
  }
}

/**
 * @param {(info: { fromOtherTab: boolean }) => void} onTimeout dipanggil sekali saat waktu habis
 * @returns {{ secondsLeft: number | null, stayLoggedIn: () => void }}
 */
export function useIdleLogout(onTimeout) {
  const [secondsLeft, setSecondsLeft] = useState(null);
  const onTimeoutRef = useRef(onTimeout);
  const channelRef = useRef(null);
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  });

  useEffect(() => {
    if (!hasBackendToken()) return undefined;
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null;
    channelRef.current = channel;
    if (!readLastActivity()) markAdminActivity(channel);

    let finished = false;
    let warning = false;
    let lastWrite = 0;

    const finish = (fromOtherTab) => {
      if (finished) return;
      finished = true;
      setSecondsLeft(null);
      if (!fromOtherTab) announceIdleLogout(channel);
      onTimeoutRef.current?.({ fromOtherTab });
    };

    const tick = () => {
      if (finished) return;
      const left = readLastActivity() + IDLE_TIMEOUT_MS - Date.now();
      if (left <= 0) {
        finish(false);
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
      markAdminActivity(channel);
    };
    const onScroll = () => onActivity();
    const onMessage = (event) => {
      if (event.data?.type === 'idle-logout') finish(true);
      else tick();
    };
    const onStorage = (event) => {
      if (event.key === LAST_ACTIVITY_KEY) tick();
    };

    ACTIVITY_EVENTS.forEach((type) => window.addEventListener(type, onActivity, { passive: true }));
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', tick);
    if (channel) channel.onmessage = onMessage;
    const interval = window.setInterval(tick, 1000);
    tick();

    return () => {
      finished = true;
      window.clearInterval(interval);
      ACTIVITY_EVENTS.forEach((type) => window.removeEventListener(type, onActivity));
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', tick);
      channel?.close();
      channelRef.current = null;
    };
  }, []);

  const stayLoggedIn = () => {
    markAdminActivity(channelRef.current);
    setSecondsLeft(null);
  };

  return { secondsLeft, stayLoggedIn };
}
