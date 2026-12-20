/**
 * Validasi isi "Apa itu" & "Visi Misi" (site_settings `home_profil`, JSON) sebelum disimpan.
 * Mengembalikan { error } bila tidak valid, atau { value } berisi JSON yang sudah dirapikan.
 */
const TEXT_LIMITS = {
  judul: 80,
  kata_beraksen: 120,
  paragraf_1: 2000,
  paragraf_2: 2000,
  paragraf_3: 2000,
  kutipan: 800,
  tombol_teks: 60,
  tombol_tautan: 500,
  logo_url: 500,
  visi_kalimat: 300,
  visi_aksen: 300,
  visi_lanjutan: 600,
};
const MAX_PHOTOS = 12;
const MAX_MISSIONS = 6;

const isSafeMediaUrl = (v) => /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(v);
const isSafeLink = (v) => /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*|#[^\s]*)$/i.test(v);

function validateProfileSetting(raw) {
  let data;
  try {
    data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { error: 'Format isi profil tidak valid (bukan JSON).' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { error: 'Format isi profil tidak valid.' };
  }

  const clean = {};
  for (const [key, max] of Object.entries(TEXT_LIMITS)) {
    const value = data[key] === undefined || data[key] === null ? '' : data[key];
    if (typeof value !== 'string') return { error: `Isian "${key}" harus berupa teks.` };
    if (value.length > max) return { error: `Isian "${key}" terlalu panjang (maks. ${max} karakter).` };
    clean[key] = value;
  }
  if (!clean.judul.trim()) return { error: 'Judul profil wajib diisi.' };
  if (!clean.paragraf_1.trim()) return { error: 'Paragraf 1 wajib diisi.' };
  if (!clean.visi_kalimat.trim()) return { error: 'Kalimat visi wajib diisi.' };
  if (clean.tombol_tautan && !isSafeLink(clean.tombol_tautan.trim())) {
    return { error: 'Tautan tombol galeri harus diawali https:// atau berupa rute (/).' };
  }
  if (clean.logo_url && !isSafeMediaUrl(clean.logo_url.trim())) {
    return { error: 'Alamat logo tidak valid.' };
  }

  const photos = data.foto_profil ?? [];
  if (!Array.isArray(photos) || photos.length > MAX_PHOTOS) {
    return { error: `Foto profil maksimal ${MAX_PHOTOS} buah.` };
  }
  clean.foto_profil = [];
  for (const item of photos) {
    if (!item || typeof item.url !== 'string' || !isSafeMediaUrl(item.url.trim()) || item.url.length > 500) {
      return { error: 'Alamat salah satu foto profil tidak valid.' };
    }
    clean.foto_profil.push({
      id: String(item.id || '').slice(0, 64),
      url: item.url.trim(),
      name: String(item.name || '').slice(0, 200),
    });
  }

  const missions = data.misi ?? [];
  if (!Array.isArray(missions) || missions.length > MAX_MISSIONS) {
    return { error: `Misi maksimal ${MAX_MISSIONS} butir.` };
  }
  clean.misi = [];
  for (const item of missions) {
    if (!item || typeof item.judul !== 'string' || typeof item.deskripsi !== 'string') {
      return { error: 'Setiap misi harus berisi judul dan deskripsi berupa teks.' };
    }
    if (item.judul.length > 150 || item.deskripsi.length > 600) {
      return { error: 'Judul misi maks. 150 karakter dan deskripsi maks. 600 karakter.' };
    }
    clean.misi.push({ id: String(item.id || '').slice(0, 64), judul: item.judul, deskripsi: item.deskripsi });
  }

  if (typeof data.updated_at === 'string') clean.updated_at = data.updated_at.slice(0, 40);
  return { value: JSON.stringify(clean) };
}

module.exports = { validateProfileSetting };
