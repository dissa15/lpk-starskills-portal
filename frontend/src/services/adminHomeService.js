import api from '../api/axiosInstance';
import { readRawDemoSection, removeDemoSection } from './adminStorage';
import { DEFAULT_HOME, hasSetting, homeFromSettings } from '../utils/siteContent';
import { isSafeMediaUrl } from '../utils/profileContent';

/**
 * Isian Admin → Beranda disimpan di server (site_settings) dan dibaca website publik:
 * hero_title, hero_accent, hero_subtitle, hero_image_url, hero_cta_text, home_statistik.
 * Dulu sebagian isian hanya tersimpan di browser admin; bila server masih kosong untuk isian
 * itu, nilai lama dari browser dimuat ke form (fromBrowser) agar admin bisa menyimpannya.
 */
const FIELD_TO_KEY = {
  judul_utama: 'hero_title',
  kata_beraksen: 'hero_accent',
  kalimat_pembuka: 'hero_subtitle',
  foto_latar_url: 'hero_image_url',
  tombol_2_teks: 'hero_cta_text',
};

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const fileNameOf = (url) => (url ? decodeURIComponent(String(url).split('/').pop() || '') : '');

async function readSettingsMap() {
  const res = await api.get('/admin/settings');
  const map = {};
  for (const row of res.data?.data || []) map[row.setting_key] = row.setting_value;
  return map;
}

export async function getHomeSettings() {
  const map = await readSettingsMap();
  const data = homeFromSettings(map);
  const local = readRawDemoSection('home');
  const fromBrowser = [];
  if (local) {
    for (const [field, key] of Object.entries(FIELD_TO_KEY)) {
      const value = text(local[field]);
      const usable = field === 'foto_latar_url' ? isSafeMediaUrl(value) : Boolean(value);
      if (!hasSetting(map, key) && usable && value !== DEFAULT_HOME[field]) {
        data[field] = value;
        fromBrowser.push(field);
      }
    }
    if (!fromBrowser.length) removeDemoSection('home');
  }
  return {
    mode: 'api',
    data: { ...data, foto_latar_name: fileNameOf(data.foto_latar_url) },
    fromBrowser: fromBrowser.length > 0,
  };
}

export async function saveHomeSettings(payload) {
  await api.put('/admin/settings', {
    settings: {
      hero_title: text(payload.judul_utama),
      hero_accent: text(payload.kata_beraksen),
      hero_subtitle: text(payload.kalimat_pembuka),
      hero_image_url: text(payload.foto_latar_url),
      hero_cta_text: text(payload.tombol_2_teks),
      home_statistik: JSON.stringify(payload.statistik ?? []),
    },
  });
  removeDemoSection('home');
  return { mode: 'api', data: { ...payload, updated_at: new Date().toISOString() } };
}
