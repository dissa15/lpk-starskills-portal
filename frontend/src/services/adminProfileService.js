import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore, readRawDemoSection, removeDemoSection, updateDemoSection } from './adminStorage';
import { DEFAULT_PROFILE, isDefaultProfile, normalizeProfile, parseProfileSetting } from '../utils/profileContent';

/**
 * Isi "Apa itu" & "Visi Misi" disimpan di server (site_settings `home_profil`, JSON).
 * Dulu tersimpan di localStorage browser admin; nilai lama itu bisa dipindahkan sekali ke server.
 *
 * Hasil getProfileData (mode API):
 * - data       : isi profil dari server (atau teks bawaan bila server masih kosong)
 * - migration  : { profile, updatedAt } bila server kosong & browser ini menyimpan isi yang diubah
 * - clearedLocal: true bila data profil lama di browser dibersihkan karena server sudah punya isi
 */
export async function getProfileData() {
  if (!hasBackendToken()) {
    return { mode: 'demo', data: normalizeProfile(readDemoStore().profile), migration: null, clearedLocal: false };
  }

  const res = await api.get('/admin/settings');
  const map = {};
  for (const row of res.data?.data || []) map[row.setting_key] = row.setting_value;

  const serverProfile = parseProfileSetting(map.home_profil);
  const localRaw = readRawDemoSection('profile');
  const localEdited = Boolean(localRaw) && !isDefaultProfile(localRaw);

  if (serverProfile) {
    // Server sudah punya isi: versi browser diabaikan & dibersihkan agar tidak membingungkan
    if (localRaw) removeDemoSection('profile');
    return { mode: 'api', data: serverProfile, migration: null, clearedLocal: localEdited };
  }

  return {
    mode: 'api',
    data: normalizeProfile(DEFAULT_PROFILE),
    migration: localEdited ? { profile: normalizeProfile(localRaw), updatedAt: localRaw.updated_at || null } : null,
    clearedLocal: false,
  };
}

export async function saveProfileData(payload) {
  const clean = { ...normalizeProfile(payload), updated_at: new Date().toISOString() };

  if (hasBackendToken()) {
    // Hanya home_profil yang disimpan (tidak lagi mengubah Nama lembaga di Admin → Kontak)
    await api.put('/admin/settings', { settings: { home_profil: JSON.stringify(clean) } });
    removeDemoSection('profile');
    return { mode: 'api', data: clean };
  }

  const saved = updateDemoSection('profile', clean);
  return { mode: 'demo', data: saved };
}

/** Admin memilih "Abaikan": data profil lama di browser ini dihapus. */
export function discardLocalProfile() {
  removeDemoSection('profile');
}
