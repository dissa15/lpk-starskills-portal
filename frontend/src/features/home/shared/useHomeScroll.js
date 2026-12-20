import { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HERO_CTA_ID, RETURN_TO_HERO_KEY } from '../../../utils/returnToHero';

/**
 * Perilaku gulir beranda yang sama di versi desktop & mobile:
 * - dibuka lewat "/#section" dari halaman lain → gulir ke section itu
 * - kembali dari /rekomendasi → tombol "Cek Rekomendasi Jurusan" di tengah layar
 * Dipanggil di dalam HomeDesktop/HomeMobile agar elemen tujuan sudah ada di DOM.
 */
// Navigasi (location.key) yang hash-nya sudah digulir. Saat versi desktop/mobile berganti,
// komponen beranda dipasang ulang: jangan gulir lagi (posisi sudah dipulihkan saat berganti).
let handledHashKey = null;

export function useHomeScroll() {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (!hash || handledHashKey === key) return undefined;
    handledHashKey = key;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      document
        .getElementById(decodeURIComponent(hash.slice(1)))
        ?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }, 350);
    return () => {
      clearTimeout(timer);
      // Dibatalkan sebelum sempat menggulir (mis. StrictMode) → izinkan dicoba lagi
      if (handledHashKey === key) handledHashKey = null;
    };
  }, [hash, key]);

  useLayoutEffect(() => {
    if (!sessionStorage.getItem(RETURN_TO_HERO_KEY)) return;
    sessionStorage.removeItem(RETURN_TO_HERO_KEY);
    document.getElementById(HERO_CTA_ID)?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, []);
}
