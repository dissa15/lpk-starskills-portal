import { applyAutoStats, parseStatSetting, programSectionTitle } from '../../../utils/homeStats';
import { COLLAGE_FALLBACK, DEFAULT_LPK_DRIVE_URL, fotoBersama, pemasanganCvt, pesertaUjian5 } from '../shared/constants';

/** Data uji yang tidak boleh tampil di website publik. */
export const isTestEntry = (item) =>
  /^\s*\[TES\]/i.test(item?.alumni_name || '') || /^\s*\[TES\]/i.test(item?.title || '');

/** Hanya testimoni yang terbit, tanpa data uji "[TES]" (maks. 9). */
export function selectTestimonials(testimonials) {
  return testimonials
    .filter((item) => item && item.is_published !== false && item.is_published !== 0 && !isTestEntry(item))
    .slice(0, 9);
}

// homeCms sudah berisi nilai server (tanpa teks seed lama) atau nilai bawaan — lihat utils/siteContent
export function selectHeroText(homeCms) {
  return {
    heroLine1: homeCms.judul_utama,
    heroLine2Accent: homeCms.kata_beraksen,
    heroSubtitle: homeCms.kalimat_pembuka,
  };
}

export function selectCollagePhotos(profileCms) {
  return profileCms.foto_profil && profileCms.foto_profil.length >= 3
    ? profileCms.foto_profil.slice(0, 3).map((item, idx) => ({
        src: item.url,
        fallback: COLLAGE_FALLBACK[idx % COLLAGE_FALLBACK.length],
      }))
    : [
        { src: '', fallback: fotoBersama },
        { src: '', fallback: pesertaUjian5 },
        { src: '', fallback: pemasanganCvt },
      ];
}

/**
 * Statistik pita beranda. Sumber utama: pengaturan home_statistik di server (diubah dari admin).
 * "Staf Operasional" disaring; Program Pelatihan & Mitra Disnaker dihitung otomatis.
 */
export function selectStats({ settings, homeCms, partners, programs, programsSynced, partnersSynced }) {
  // homeCms.statistik sudah berisi home_statistik dari server atau nilai bawaan (utils/siteContent)
  const rawStats = parseStatSetting(settings.home_statistik) || homeCms.statistik || [];

  return applyAutoStats(
    rawStats.filter((stat) => !/staf\s*operasional/i.test(stat.label || '')),
    {
      programs: programsSynced ? programs.length : null,
      partners: partnersSynced ? partners.length : null,
    }
  );
}

export function selectGallery(profileCms) {
  const rawGalleryUrl = (profileCms?.tombol_tautan || '').trim();
  const isValidCustomGallery =
    rawGalleryUrl &&
    rawGalleryUrl !== '/#berita-acara' &&
    rawGalleryUrl !== '/#Foto-Kegiatan' &&
    !/drive\.google\.com\/drive\/home/i.test(rawGalleryUrl) &&
    !/^https?:\/\/drive\.google\.com\/?$/i.test(rawGalleryUrl);

  const galleryUrl = isValidCustomGallery ? rawGalleryUrl : DEFAULT_LPK_DRIVE_URL;
  return { galleryUrl, isExternalGallery: /^https?:\/\//i.test(galleryUrl) };
}

export { programSectionTitle };
