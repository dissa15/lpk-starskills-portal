import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore, updateDemoSection } from './adminStorage';

export async function getHomeSettings() {
  const demoHome = readDemoStore().home;
  if (hasBackendToken()) {
    const res = await api.get('/admin/settings');
    const rows = res.data?.data || [];
    const map = {};
    for (const row of rows) {
      map[row.setting_key] = row.setting_value;
    }
    return {
      mode: 'api',
      data: {
        ...demoHome,
        judul_utama: map.hero_title || demoHome.judul_utama,
        kalimat_pembuka: map.hero_subtitle || demoHome.kalimat_pembuka,
        foto_latar_url: map.hero_image_url || demoHome.foto_latar_url,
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
      },
    });
    updateDemoSection('home', updated);
    return { mode: 'api', data: updated };
  }

  const saved = updateDemoSection('home', updated);
  return { mode: 'demo', data: saved };
}
