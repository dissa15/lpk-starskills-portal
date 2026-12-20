import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore, updateDemoSection } from './adminStorage';

export async function getContactSettings() {
  const demoContact = readDemoStore().contact;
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
        ...demoContact,
        company_name: map.company_name || demoContact.company_name,
        company_address: map.company_address || demoContact.company_address,
        whatsapp_number: map.whatsapp_number || demoContact.whatsapp_number,
        company_email: map.company_email || demoContact.company_email,
        instagram_url: map.instagram_url || demoContact.instagram_url,
        operational_hours: map.operational_hours || demoContact.operational_hours,
        telegram_bot_username: map.telegram_bot_username || '',
      },
    };
  }
  return { mode: 'demo', data: demoContact };
}

export async function saveContactSettings(payload) {
  const updated = {
    ...payload,
    updated_at: new Date().toISOString(),
  };

  if (hasBackendToken()) {
    await api.put('/admin/settings', {
      settings: {
        company_name: payload.company_name.trim(),
        company_address: payload.company_address.trim(),
        whatsapp_number: payload.whatsapp_number.trim(),
        company_email: payload.company_email.trim(),
        instagram_url: String(payload.instagram_url || '').trim(),
        operational_hours: String(payload.operational_hours || '').trim(),
        telegram_bot_username: String(payload.telegram_bot_username || '').trim(),
      },
    });
    updateDemoSection('contact', updated);
    return { mode: 'api', data: updated };
  }

  const saved = updateDemoSection('contact', updated);
  return { mode: 'demo', data: saved };
}
