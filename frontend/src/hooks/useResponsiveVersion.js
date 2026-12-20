import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { preloadVersion } from '../layouts/versionComponents';
import { VERSION_SWITCH_EVENT } from '../utils/versionSwitch';

// Hysteresis: ke desktop saat >= 800px, kembali ke mobile saat < 768px
const ENTER_DESKTOP = 800;
const ENTER_MOBILE = 768;
const DEBOUNCE_MS = 150;
// .is-resizing dilepas 200ms setelah resize/transisi selesai
const RESIZING_RELEASE_MS = 200;
const CONTENT_FADE_MS = 200;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function nextVersion(isMobileNow) {
  const width = window.innerWidth;
  if (isMobileNow && width >= ENTER_DESKTOP) return false;
  if (!isMobileNow && width < ENTER_MOBILE) return true;
  return isMobileNow;
}

// Garis baca: 24px di bawah header (header desktop & mobile beda tinggi)
const readingLine = () => (document.querySelector('header')?.getBoundingClientRect().bottom ?? 0) + 24;

// Section yang sedang dibaca (yang memotong garis baca) + seberapa jauh sudah digulir di dalamnya.
// Disimpan sebagai proporsi, karena tinggi section versi desktop & mobile berbeda.
function captureAnchor() {
  if (window.scrollY < 8) return { top: true };
  const line = readingLine();
  const sections = [...document.querySelectorAll('main section[id], footer[id]')];
  for (const el of sections) {
    const rect = el.getBoundingClientRect();
    if (rect.top <= line && rect.bottom > line) {
      return { id: el.id, progress: (line - rect.top) / Math.max(rect.height, 1) };
    }
  }
  // Garis baca di area tanpa id (mis. hero): pakai section berikutnya, jarak dari garis tetap
  const below = sections.find((el) => el.getBoundingClientRect().top > line);
  return below ? { id: below.id, gap: below.getBoundingClientRect().top - line } : { top: true };
}

function restoreAnchor(anchor) {
  if (!anchor || anchor.top) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  const el = document.getElementById(anchor.id);
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const line = readingLine();
  const targetTop = anchor.gap !== undefined ? line + anchor.gap : line - anchor.progress * rect.height;
  window.scrollTo({ top: Math.max(0, rect.top + window.scrollY - targetTop), behavior: 'instant' });
}

const toFocusRecord = (element) =>
  element && element !== document.body
    ? { element, navId: element.closest?.('[data-nav-id]')?.dataset.navId || null }
    : null;

// Elemen fokus hilang karena berganti versi → fokus ke padanannya, atau ke section yang terlihat
function restoreFocus(saved, anchor) {
  if (!saved || (document.contains(saved.element) && saved.element.getClientRects().length)) return;
  const twin = saved.navId && document.querySelector(`[data-nav-id="${saved.navId}"]`);
  if (twin) {
    twin.focus({ preventScroll: true });
    return;
  }
  const section = anchor?.id && document.getElementById(anchor.id);
  if (section) {
    section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
    section.addEventListener('blur', () => section.removeAttribute('tabindex'), { once: true });
  }
}

/**
 * Versi tampilan publik (true = mobile). Awal dibuka: langsung versi yang sesuai tanpa animasi.
 * Saat resize/rotasi melewati batas: tunggu resize berhenti, siapkan modul versi tujuan,
 * lalu ganti dengan View Transition (fallback crossfade; tanpa animasi bila reduced motion).
 * Section yang sedang dibaca & fokus keyboard dipertahankan.
 */
export function useResponsiveVersion() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < ENTER_MOBILE);
  const currentRef = useRef(isMobile);
  // Posisi baca terakhir, diukur dari layout SEBELUM jendela berubah ukuran
  const lastAnchorRef = useRef(null);
  const { key: locationKey } = useLocation();

  // Pindah halaman: posisi baca halaman lama tidak berlaku lagi
  useEffect(() => {
    lastAnchorRef.current = null;
  }, [locationKey]);

  useEffect(() => {
    let timer = 0;
    let switching = false;
    // Dibekukan di awal rangkaian resize: saat resize, layout versi lama sudah "terjepit"
    // di lebar baru sehingga posisinya tidak lagi mencerminkan yang dilihat pengguna.
    let frozen = null;
    let lastFocused = null;
    let scrollTimer = 0;
    let resizingTimer = 0;
    const root = document.documentElement;

    // Selama resize & transisi: efek mahal dimatikan lewat CSS (html.is-resizing)
    const markResizing = () => {
      window.clearTimeout(resizingTimer);
      root.classList.add('is-resizing');
    };
    const releaseResizing = () => {
      window.clearTimeout(resizingTimer);
      resizingTimer = window.setTimeout(() => {
        if (!switching) root.classList.remove('is-resizing');
      }, RESIZING_RELEASE_MS);
    };
    // Isi halaman: fade opacity 0 -> 1 (200ms) setelah berganti versi
    const fadeIn = async (className) => {
      root.classList.add(className);
      await wait(CONTENT_FADE_MS);
      root.classList.remove(className);
    };

    const freeze = () => {
      if (frozen) return;
      const active = document.activeElement;
      // Fokus bisa sudah lepas karena elemennya disembunyikan CSS di lebar baru
      const focusEl =
        active && active !== document.body ? active : lastFocused && !lastFocused.getClientRects().length ? lastFocused : null;
      frozen = { anchor: lastAnchorRef.current, focus: toFocusRecord(focusEl) };
    };
    const settle = () => {
      frozen = null;
      lastAnchorRef.current = captureAnchor();
    };

    const switchTo = async (next) => {
      switching = true;
      markResizing();
      try {
        await preloadVersion(next);
        // Tutup bottom sheet / popup dulu agar tidak ikut terbawa ke versi lain
        flushSync(() => window.dispatchEvent(new Event(VERSION_SWITCH_EVENT)));
        freeze();
        const anchor = frozen.anchor || captureAnchor();
        const focus = frozen.focus;
        const apply = () => {
          flushSync(() => setIsMobile(next));
          currentRef.current = next;
          restoreAnchor(anchor);
        };

        if (reducedMotion()) {
          apply();
          restoreFocus(focus, anchor);
        } else if (typeof document.startViewTransition === 'function') {
          // Hanya navbar & tombol melayang yang dipotret (html.lpk-vt mengeluarkan root dari transisi)
          root.classList.add('lpk-vt');
          try {
            const transition = document.startViewTransition(() => {
              apply();
              root.classList.add('lpk-content-in');
            });
            // focus() diabaikan browser selama callback transisi berjalan → pulihkan setelah siap
            await transition.ready.catch(() => {});
            restoreFocus(focus, anchor);
            await Promise.all([transition.finished.catch(() => {}), wait(CONTENT_FADE_MS)]);
          } finally {
            root.classList.remove('lpk-vt', 'lpk-content-in');
          }
        } else {
          // Fallback (browser tanpa View Transitions): cukup fade opacity 200ms
          apply();
          restoreFocus(focus, anchor);
          await fadeIn('lpk-switch-in');
        }
      } finally {
        switching = false;
        settle();
        releaseResizing();
      }
      // Lebar sempat berubah lagi selama animasi → periksa ulang
      if (nextVersion(currentRef.current) !== currentRef.current) onResize();
    };

    function onResize() {
      markResizing();
      releaseResizing();
      freeze();
      const target = nextVersion(currentRef.current);
      // Mulai unduh versi tujuan sedini mungkin (sebelum resize berhenti)
      if (target !== currentRef.current) preloadVersion(target).catch(() => {});
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (switching) return;
        const next = nextVersion(currentRef.current);
        if (next !== currentRef.current) switchTo(next);
        else settle();
      }, DEBOUNCE_MS);
    }

    // Posisi baca dicatat setelah scroll berhenti (bukan tiap frame: hemat layout saat menggulir)
    const onScroll = () => {
      if (frozen) return;
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        if (!frozen) lastAnchorRef.current = captureAnchor();
      }, 120);
    };
    const onFocusIn = (event) => {
      lastFocused = event.target;
    };

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('focusin', onFocusIn);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(scrollTimer);
      window.clearTimeout(resizingTimer);
      root.classList.remove('is-resizing');
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, []);

  return isMobile;
}
