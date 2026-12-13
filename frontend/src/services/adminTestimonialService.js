import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

export async function getTestimonials() {
  if (hasBackendToken()) {
    const res = await api.get('/admin/testimonials');
    return { mode: 'api', items: res.data?.data || [] };
  }

  return { mode: 'demo', items: readDemoStore().testimonials };
}

export async function createTestimonial(payload) {
  const body = {
    alumni_name: payload.alumni_name.trim(),
    title: payload.program_title.trim(),
    program_title: payload.program_title.trim(),
    achievement: payload.achievement.trim(),
    story: payload.story.trim(),
    photo_url: payload.photo_url || '',
    is_published: Boolean(payload.is_published),
  };

  if (hasBackendToken()) {
    await api.post('/admin/testimonials', body);
    return { mode: 'api' };
  }

  const created = { id: generateDemoId('testi'), ...body };
  updateDemoSection('testimonials', (prev) => [created, ...prev]);
  return { mode: 'demo', data: created };
}

export async function updateTestimonial(id, payload) {
  const body = {
    alumni_name: payload.alumni_name.trim(),
    title: payload.program_title.trim(),
    program_title: payload.program_title.trim(),
    achievement: payload.achievement.trim(),
    story: payload.story.trim(),
    photo_url: payload.photo_url || '',
    is_published: Boolean(payload.is_published),
  };

  if (hasBackendToken()) {
    await api.put(`/admin/testimonials/${id}`, body);
    return { mode: 'api' };
  }

  updateDemoSection('testimonials', (prev) =>
    prev.map((item) => (String(item.id) === String(id) ? { ...item, ...body } : item))
  );
  return { mode: 'demo' };
}

export async function deleteTestimonial(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/testimonials/${id}`);
    return { mode: 'api' };
  }

  updateDemoSection('testimonials', (prev) =>
    prev.filter((item) => String(item.id) !== String(id))
  );
  return { mode: 'demo' };
}
