import api from '../api/axiosInstance';
import { slugify } from '../utils/validation';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

export async function getProgramsData() {
  const store = readDemoStore();
  if (hasBackendToken()) {
    const res = await api.get('/admin/programs');
    return {
      mode: 'api',
      section: store.programSection,
      items: res.data?.data || [],
    };
  }
  return {
    mode: 'demo',
    section: store.programSection,
    items: [...store.programs].sort(
      (a, b) => (a.recommendation_order || 0) - (b.recommendation_order || 0)
    ),
  };
}

export async function saveProgramSectionHeader(sectionPayload) {
  const saved = updateDemoSection('programSection', sectionPayload);
  return { mode: hasBackendToken() ? 'api' : 'demo', data: saved };
}

export async function createProgram(payload) {
  const body = {
    title: payload.title.trim(),
    slug: slugify(payload.title),
    description: payload.description.trim(),
    cover_image_url: payload.cover_image_url || '',
    registration_type: payload.gform_url ? 'gform' : 'internal',
    gform_url: payload.gform_url ? payload.gform_url.trim() : '',
    recommendation_order: Number(payload.recommendation_order) || 1,
    is_recommended: Boolean(payload.is_recommended),
    status: payload.is_recommended ? 'published' : 'draft',
  };

  if (hasBackendToken()) {
    await api.post('/admin/programs', body);
    return { mode: 'api' };
  }

  const created = { id: generateDemoId('prog'), ...body };
  updateDemoSection('programs', (prev) => [...prev, created]);
  return { mode: 'demo', data: created };
}

export async function updateProgram(id, payload) {
  const body = {
    title: payload.title.trim(),
    slug: slugify(payload.title),
    description: payload.description.trim(),
    cover_image_url: payload.cover_image_url || '',
    registration_type: payload.gform_url ? 'gform' : 'internal',
    gform_url: payload.gform_url ? payload.gform_url.trim() : '',
    recommendation_order: Number(payload.recommendation_order) || 1,
    is_recommended: Boolean(payload.is_recommended),
    status: payload.is_recommended ? 'published' : 'draft',
  };

  if (hasBackendToken()) {
    await api.put(`/admin/programs/${id}`, body);
    return { mode: 'api' };
  }

  updateDemoSection('programs', (prev) =>
    prev.map((item) => (item.id === id ? { ...item, ...body } : item))
  );
  return { mode: 'demo' };
}

export async function deleteProgram(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/programs/${id}`);
    return { mode: 'api' };
  }

  updateDemoSection('programs', (prev) => prev.filter((item) => item.id !== id));
  return { mode: 'demo' };
}
