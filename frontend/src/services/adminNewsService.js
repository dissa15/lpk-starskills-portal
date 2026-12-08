import api from '../api/axiosInstance';
import { slugify } from '../utils/validation';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

export async function getNewsList() {
  if (hasBackendToken()) {
    const res = await api.get('/admin/news');
    const items = (res.data?.data || []).filter((item) => item.content_type !== 'career_trend');
    return { mode: 'api', items };
  }

  const store = readDemoStore();
  return { mode: 'demo', items: store.news };
}

export async function getNewsById(id) {
  const { mode, items } = await getNewsList();
  const found = items.find((item) => String(item.id) === String(id)) || null;
  return { mode, item: found };
}

export async function createNews(payload) {
  const body = {
    content_type: 'news',
    title: payload.title.trim(),
    slug: slugify(payload.slug || payload.title),
    category: payload.category,
    excerpt: payload.excerpt.trim(),
    content: payload.content,
    cover_image_url: payload.cover_image_url || '',
    status: payload.status || 'draft',
    show_at_home: payload.status === 'published',
    published_at: payload.published_at || new Date().toISOString().slice(0, 10),
  };

  if (hasBackendToken()) {
    await api.post('/admin/news', body);
    return { mode: 'api' };
  }

  const created = { id: generateDemoId('news'), ...body };
  updateDemoSection('news', (prev) => [created, ...prev]);
  return { mode: 'demo', data: created };
}

export async function updateNews(id, payload) {
  const body = {
    content_type: 'news',
    title: payload.title.trim(),
    slug: slugify(payload.slug || payload.title),
    category: payload.category,
    excerpt: payload.excerpt.trim(),
    content: payload.content,
    cover_image_url: payload.cover_image_url || '',
    status: payload.status || 'draft',
    show_at_home: payload.status === 'published',
    published_at: payload.published_at || new Date().toISOString().slice(0, 10),
  };

  if (hasBackendToken()) {
    await api.put(`/admin/news/${id}`, body);
    return { mode: 'api' };
  }

  updateDemoSection('news', (prev) =>
    prev.map((item) => (String(item.id) === String(id) ? { ...item, ...body } : item))
  );
  return { mode: 'demo' };
}

export async function deleteNews(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/news/${id}`);
    return { mode: 'api' };
  }

  updateDemoSection('news', (prev) => prev.filter((item) => String(item.id) !== String(id)));
  return { mode: 'demo' };
}
