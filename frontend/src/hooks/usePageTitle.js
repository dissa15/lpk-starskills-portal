import { useEffect } from 'react';

const SITE_NAME = 'LPK Star Skills Innovations';
// Sama dengan <title> di index.html
const DEFAULT_TITLE = `${SITE_NAME} — Pelatihan Kerja Gratis & Bersertifikat BNSP`;

/** Ganti judul tab browser sesuai halaman. Tanpa judul = judul bawaan (beranda). */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE_NAME}` : DEFAULT_TITLE;
  }, [title]);
}
