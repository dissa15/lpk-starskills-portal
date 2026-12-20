import { applyAutoStats, parseStatSetting, programSectionTitle } from '../../../utils/homeStats';
import { COLLAGE_FALLBACK, DEFAULT_LPK_DRIVE_URL, fotoBersama, pemasanganCvt, pesertaUjian5 } from '../shared/constants';

/** Data uji yang tidak boleh tampil di website publik. */
export const isTestEntry = (item) =>
  /^\s*\[TES\]/i.test(item?.alumni_name || '') || /^\s*\[TES\]/i.test(item?.title || '');

/** Hanya testimoni yang terbit, tanpa data uji "[TES]" (maks. 9). */
export function selectTestimonials(testimonials, storeData) {
  return (testimonials.length > 0 ? testimonials : storeData.testimonials || [])
    .filter((item) => item && item.is_published !== false && item.is_published !== 0 && !isTestEntry(item))
    .slice(0, 9);
}

export function selectHeroText(settings, homeCms) {
  const isLegacySeedTitle =
    settings.hero_title === 'Tingkatkan Kompetensi Kerja Bersama LPK Star Skills Innovations';
  const isLegacySeedSubtitle =
    settings.hero_subtitle ===
    'Lembaga pelatihan kerja berbasis praktik industri untuk mencetak talenta siap kerja dan berdaya saing.';

  return {
    heroLine1:
      !isLegacySeedTitle && settings.hero_title
        ? settings.hero_title
        : homeCms.judul_utama || 'Tingkatkan Keahlian',
    heroLine2Accent: homeCms.kata_beraksen || 'Bersama Star Skills Innovations',
    heroSubtitle:
      !isLegacySeedSubtitle && settings.hero_subtitle
        ? settings.hero_subtitle
        : homeCms.kalimat_pembuka ||
          'Pelatihan kerja gratis bersertifikat BNSP. Siapkan dirimu menjadi tenaga kerja terampil dan profesional siap kerja di dunia industri.',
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
export function selectStats({ settings, homeCms, storeData, partners, programs, programsSynced, partnersSynced }) {
  const activePartnersCount =
    partners.length > 0
      ? partners.length
      : Array.isArray(storeData.partners)
        ? storeData.partners.filter((p) => p.is_active !== false).length
        : 0;

  const serverStats = parseStatSetting(settings.home_statistik);
  const rawStats = serverStats
    ? serverStats
    : Array.isArray(homeCms.statistik) && homeCms.statistik.length > 0
      ? homeCms.statistik
      : [
          { id: 's1', value: '2', label: 'Program Pelatihan' },
          { id: 's3', value: String(activePartnersCount), label: 'Mitra Disnaker' },
          { id: 's4', value: '100%', label: 'Gratis & Bersertifikat BNSP' },
        ];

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
