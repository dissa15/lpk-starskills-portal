/**
 * Isian beranda & bagian program yang disimpan di server (site_settings), dibaca oleh
 * Admin dan website publik. Nilai bawaan dipakai bila server belum punya isi.
 *
 * Kunci server:
 *   hero_title, hero_accent, hero_subtitle, hero_image_url, hero_cta_text, home_statistik,
 *   program_section_subtitle
 */
import { parseStatSetting } from './homeStats';
import { isSafeMediaUrl } from './profileContent';

export const DEFAULT_HOME = {
  judul_utama: 'Tingkatkan Keahlian',
  kata_beraksen: 'Bersama Star Skills Innovations',
  kalimat_pembuka:
    'Pelatihan kerja gratis bersertifikat BNSP. Siapkan dirimu menjadi tenaga kerja terampil dan profesional siap kerja di dunia industri.',
  foto_latar_url: '',
  tombol_2_teks: 'Daftar Sekarang',
  tombol_3_teks: 'Cek Rekomendasi Jurusan',
  statistik: [
    { id: 'st-1', value: '2', label: 'Program Pelatihan' },
    { id: 'st-3', value: '0', label: 'Mitra Disnaker' },
    { id: 'st-4', value: '100%', label: 'Gratis & Bersertifikat BNSP' },
  ],
};

export const DEFAULT_PROGRAM_SUBTITLE =
  'Pilih Bidang Yang Sesuai Dengan Minatmu, Asah Kompetisimu, Dan Dapatkan Sertifikat BNSP Secara Gratis';

const text = (value) => (typeof value === 'string' ? value.trim() : '');

// Teks contoh dari seed database lama: dianggap kosong agar teks bawaan yang tampil
const LEGACY_SEED = {
  hero_title: 'Tingkatkan Kompetensi Kerja Bersama LPK Star Skills Innovations',
  hero_subtitle:
    'Lembaga pelatihan kerja berbasis praktik industri untuk mencetak talenta siap kerja dan berdaya saing.',
};
const setting = (settings, key) => {
  const value = text(settings[key]);
  return value && value !== LEGACY_SEED[key] ? value : '';
};

/** Isian beranda dari pengaturan server (cadangan: nilai bawaan). */
export function homeFromSettings(settings = {}) {
  const image = text(settings.hero_image_url);
  return {
    judul_utama: setting(settings, 'hero_title') || DEFAULT_HOME.judul_utama,
    kata_beraksen: setting(settings, 'hero_accent') || DEFAULT_HOME.kata_beraksen,
    kalimat_pembuka: setting(settings, 'hero_subtitle') || DEFAULT_HOME.kalimat_pembuka,
    foto_latar_url: isSafeMediaUrl(image) ? image : '',
    tombol_2_teks: setting(settings, 'hero_cta_text') || DEFAULT_HOME.tombol_2_teks,
    tombol_3_teks: DEFAULT_HOME.tombol_3_teks,
    statistik: parseStatSetting(settings.home_statistik) || DEFAULT_HOME.statistik,
  };
}

/** Sub-judul bagian Program Unggulan dari pengaturan server (cadangan: nilai bawaan). */
/** true bila kunci server berisi nilai nyata (bukan kosong / teks seed lama). */
export const hasSetting = (settings, key) => Boolean(setting(settings, key));

export function programSectionFromSettings(settings = {}) {
  return { subjudul: text(settings.program_section_subtitle) || DEFAULT_PROGRAM_SUBTITLE };
}
