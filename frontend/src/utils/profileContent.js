/**
 * Isi bagian "Apa itu" & "Visi Misi" beranda.
 * Disimpan di server sebagai satu baris site_settings `home_profil` (JSON) — sama untuk
 * semua pengunjung. Modul ini dipakai admin (Admin → Profil) dan website publik.
 */

/** Teks bawaan bila server belum punya isi profil. */
export const DEFAULT_PROFILE = {
  judul: 'Apa itu',
  kata_beraksen: 'Star Skills Innovations?',
  paragraf_1:
    'LPK Star Skills Innovations adalah lembaga pelatihan kerja terdepan di Kab. Sidoarjo yang menampung dan mewadahi masyarakat luas dalam mengembangkan minat, bakat, serta keterampilan kompetensi dasar maupun lanjutan yang sesuai dengan kebutuhan industri.',
  paragraf_2:
    'LPK Star Skills Innovations selalu terbuka bagi seluruh masyarakat yang ingin mengembangkan kemampuannya melalui program pelatihan gratis untuk menjadi sumber daya manusia yang unggul, kreatif, dan siap bersaing di era global.',
  paragraf_3:
    'Kami berdedikasi untuk mencetak tenaga kerja yang terampil, kompeten, dan siap pakai. Seluruh peserta yang menyelesaikan program pelatihan akan diarahkan untuk mengikuti uji kompetensi demi memperoleh sertifikat resmi BNSP',
  kutipan:
    'LPK Star Skills selalu terbuka bagi masyarakat luas yang ingin mengembangkan bakat, meningkatkan kompetensi, dan siap menghadapi dunia kerja maupun kewirausahaan.',
  tombol_teks: 'Lihat Galeri Kegiatan',
  tombol_tautan: 'https://drive.google.com/',
  foto_profil: [],
  logo_url: '',
  visi_kalimat: 'Menjadi perusahaan pengembangan',
  visi_aksen: 'keterampilan dan inovasi terdepan',
  visi_lanjutan:
    'yang mampu mencetak sumber daya manusia unggul, kreatif, dan siap bersaing di era global.',
  misi: [
    {
      id: 'misi-1',
      judul: 'Pelatihan Berbasis Kebutuhan Industri',
      deskripsi:
        'Menyediakan program pelatihan keterampilan yang berkualitas, relevan, dan berbasis kebutuhan industri.',
    },
    {
      id: 'misi-2',
      judul: 'Pengembangan Inovasi dan Potensi Berkelanjutan',
      deskripsi:
        'Mendorong inovasi, kreativitas, dan pengembangan potensi individu secara berkelanjutan.',
    },
    {
      id: 'misi-3',
      judul: 'Peningkatan Kesiapan Kerja dan Kewirausahaan',
      deskripsi:
        'Membantu peningkatan kompetensi peserta agar siap menghadapi dunia kerja dan kewirausahaan.',
    },
  ],
};

/** Batas yang sama dengan validasi backend (backend/src/utils/profileValidation.js). */
export const MAX_PROFILE_PHOTOS = 12;
export const MAX_PROFILE_MISSIONS = 6;

const TEXT_FIELDS = [
  'judul',
  'kata_beraksen',
  'paragraf_1',
  'paragraf_2',
  'paragraf_3',
  'kutipan',
  'tombol_teks',
  'tombol_tautan',
  'logo_url',
  'visi_kalimat',
  'visi_aksen',
  'visi_lanjutan',
];

/** Gambar boleh dari URL http(s) atau jalur file server (/uploads/...); skema lain dibuang. */
export const isSafeMediaUrl = (value) => /^(https?:\/\/|\/(?!\/))/i.test(String(value || '').trim());

const text = (value, fallback = '') => (typeof value === 'string' ? value : fallback);

/** Bentuk isi profil yang rapi & aman dari data apa pun (server, browser lama, form admin). */
export function normalizeProfile(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  const profile = {};
  for (const key of TEXT_FIELDS) profile[key] = text(source[key], DEFAULT_PROFILE[key] ?? '');
  if (!isSafeMediaUrl(profile.logo_url)) profile.logo_url = '';
  profile.foto_profil = (Array.isArray(source.foto_profil) ? source.foto_profil : DEFAULT_PROFILE.foto_profil)
    .filter((item) => item && isSafeMediaUrl(item.url))
    .map((item, idx) => ({ id: text(item.id, `foto-${idx + 1}`), url: item.url.trim(), name: text(item.name) }));
  profile.misi = (Array.isArray(source.misi) ? source.misi : DEFAULT_PROFILE.misi)
    .filter((item) => item && typeof item === 'object')
    .map((item, idx) => ({ id: text(item.id, `misi-${idx + 1}`), judul: text(item.judul), deskripsi: text(item.deskripsi) }));
  if (typeof source.updated_at === 'string') profile.updated_at = source.updated_at;
  return profile;
}

/** Nilai site_settings `home_profil` (teks JSON) → isi profil, atau null bila kosong/rusak. */
export function parseProfileSetting(raw) {
  if (!raw) return null;
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? normalizeProfile(parsed) : null;
  } catch {
    return null;
  }
}

/** true bila isi profil sama dengan teks bawaan (tidak pernah diubah admin). */
export function isDefaultProfile(profile) {
  const strip = ({ updated_at, ...rest }) => rest; // eslint-disable-line no-unused-vars
  return JSON.stringify(strip(normalizeProfile(profile))) === JSON.stringify(strip(normalizeProfile(DEFAULT_PROFILE)));
}
