import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore, updateDemoSection } from './adminStorage';

export async function getProfileData() {
  const demoProfile = readDemoStore().profile;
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
        ...demoProfile,
        kata_beraksen: map.company_name ? `${map.company_name}?` : demoProfile.kata_beraksen,
      },
    };
  }
  return { mode: 'demo', data: demoProfile };
}

export async function saveProfileData(payload) {
  const updated = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  if (hasBackendToken()) {
    await api.put('/admin/settings', {
      settings: {
        company_name: payload.kata_beraksen.replace(/\?+$/, '').trim() || 'LPK Star Skills Innovations',
      },
    });
    updateDemoSection('profile', updated);
    return { mode: 'api', data: updated };
  }

  const saved = updateDemoSection('profile', updated);
  return { mode: 'demo', data: saved };
}
