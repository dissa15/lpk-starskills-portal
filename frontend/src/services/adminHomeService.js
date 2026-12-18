import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore, updateDemoSection } from './adminStorage';

function parseStatistik(raw, fallback) {
  if (Array.isArray(raw) && raw.length > 0) return raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // abaikan jika bukan JSON valid
    }
  }
  return fallback;
}

export async function getHomeSettings() {
  const demoHome = readDemoStore().home;
  if (hasBackendToken()) {
    const res = await api.get('/admin/settings');
    const rows = res.data?.data || [];
    const map = {};
    for (const row of rows) {
      map[row.setting_key] = row.setting_value;
    }

    const statistik = parseStatistik(map.home_statistik ?? map.statistik, demoHome.statistik);

    return {
      mode: 'api',
      data: {
        ...demoHome,
        judul_utama: map.hero_title || demoHome.judul_utama,
        kalimat_pembuka: map.hero_subtitle || demoHome.kalimat_pembuka,
        foto_latar_url: map.hero_image_url || demoHome.foto_latar_url,
        statistik,
      },
    };
  }
  return { mode: 'demo', data: demoHome };
}

export async function saveHomeSettings(payload) {
  const updated = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  if (hasBackendToken()) {
    await api.put('/admin/settings', {
      settings: {
        hero_title: payload.judul_utama,
        hero_subtitle: payload.kalimat_pembuka,
        home_statistik: JSON.stringify(payload.statistik ?? []),
      },
    });
    const saved = updateDemoSection('home', updated);
    return { mode: 'api', data: saved };
  }

  const saved = updateDemoSection('home', updated);
  return { mode: 'demo', data: saved };
}