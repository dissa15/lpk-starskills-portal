import api from '../api/axiosInstance';
import { slugify } from '../utils/validation';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

export async function getArticles() {
  if (hasBackendToken()) {
    const res = await api.get('/admin/news');
    const items = (res.data?.data || []).filter((item) => item.content_type === 'career_trend');
    return { mode: 'api', items };
  }

  return { mode: 'demo', items: readDemoStore().articles };
}

export async function createArticle(payload) {
  const body = {
    content_type: 'career_trend',
    title: payload.title.trim(),
    slug: slugify(`${payload.title}-${Date.now().toString().slice(-4)}`),
    external_url: payload.external_url.trim(),
    source_name: payload.source_name.trim(),
    category: payload.category,
    cover_image_url: payload.cover_image_url || '',
    show_at_home: Boolean(payload.show_at_home),
    status: 'published',
  };

  if (hasBackendToken()) {
    await api.post('/admin/news', body);
    return { mode: 'api' };
  }

  const created = { id: generateDemoId('art'), ...body };
  updateDemoSection('articles', (prev) => [created, ...prev]);
  return { mode: 'demo', data: created };
}

export async function updateArticle(id, payload) {
  const body = {
    content_type: 'career_trend',
    title: payload.title.trim(),
    external_url: payload.external_url.trim(),
    source_name: payload.source_name.trim(),
    category: payload.category,
    cover_image_url: payload.cover_image_url || '',
    show_at_home: Boolean(payload.show_at_home),
    status: 'published',
  };

  if (hasBackendToken()) {
    await api.put(`/admin/news/${id}`, body);
    return { mode: 'api' };
  }

  updateDemoSection('articles', (prev) =>
    prev.map((item) => (String(item.id) === String(id) ? { ...item, ...body } : item))
  );
  return { mode: 'demo' };
}

export async function deleteArticle(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/news/${id}`);
    return { mode: 'api' };
  }

  updateDemoSection('articles', (prev) => prev.filter((item) => String(item.id) !== String(id)));
  return { mode: 'demo' };
}
