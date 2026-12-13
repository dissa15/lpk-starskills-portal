import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

export async function getPartners() {
  if (hasBackendToken()) {
    const res = await api.get('/admin/partners');
    return { mode: 'api', items: res.data?.data || [] };
  }
  return { mode: 'demo', items: readDemoStore().partners };
}

export async function createPartner(payload) {
  const body = {
    name: payload.name.trim(),
    description: payload.description.trim(),
    logo_url: payload.logo_url || '',
    website_url: payload.website_url.trim(),
    is_active: Boolean(payload.is_active),
    display_order: Number(payload.display_order) || 1,
  };

  if (hasBackendToken()) {
    await api.post('/admin/partners', body);
    return { mode: 'api' };
  }

  const created = { id: generateDemoId('part'), ...body };
  updateDemoSection('partners', (prev) => [...prev, created]);
  return { mode: 'demo', data: created };
}

export async function updatePartner(id, payload) {
  const body = {
    name: payload.name.trim(),
    description: payload.description.trim(),
    logo_url: payload.logo_url || '',
    website_url: payload.website_url.trim(),
    is_active: Boolean(payload.is_active),
    display_order: Number(payload.display_order) || 1,
  };

  if (hasBackendToken()) {
    await api.put(`/admin/partners/${id}`, body);
    return { mode: 'api' };
  }

  updateDemoSection('partners', (prev) =>
    prev.map((item) => (String(item.id) === String(id) ? { ...item, ...body } : item))
  );
  return { mode: 'demo' };
}

export async function deletePartner(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/partners/${id}`);
    return { mode: 'api' };
  }

  updateDemoSection('partners', (prev) => prev.filter((item) => String(item.id) !== String(id)));
  return { mode: 'demo' };
}
