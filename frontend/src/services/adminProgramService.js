import api from '../api/axiosInstance';
import { slugify } from '../utils/validation';
import { hasBackendToken } from './adminAuthService';
import { generateDemoId, readDemoStore, updateDemoSection } from './adminStorage';

function normalizeBoolean(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const normalized = String(value).trim().toLowerCase();
  if (['false', '0', 'off', 'no'].includes(normalized)) return false;
  if (['true', '1', 'on', 'yes'].includes(normalized)) return true;
  return fallback;
}

function normalizeProgramItem(item) {
  return {
    ...item,
    is_open: normalizeBoolean(item?.is_open, true),
    is_recommended: normalizeBoolean(item?.is_recommended, false),
    recommendation_order: Number(item?.recommendation_order) || 1,
  };
}

function normalizeProgramsList(raw) {
  const list = Array.isArray(raw) ? raw.map(normalizeProgramItem) : [];
  return [...list].sort(
    (a, b) => (Number(a.recommendation_order) || 0) - (Number(b.recommendation_order) || 0)
  );
}

function buildProgramBody(payload) {
  const isOpen = normalizeBoolean(payload.is_open, true);
  const isRecommended = normalizeBoolean(payload.is_recommended, false);

  return {
    title: payload.title.trim(),
    slug: slugify(payload.title),
    description: payload.description.trim(),
    cover_image_url: payload.cover_image_url || '',
    // Pendaftaran selalu lewat Google Form (cadangan WhatsApp di website bila tautan kosong)
    registration_type: 'gform',
    gform_url: payload.gform_url ? payload.gform_url.trim() : '',
    recommendation_order: Number(payload.recommendation_order) || 1,
    is_recommended: isRecommended,
    is_open: isOpen,
    status: isRecommended ? 'published' : 'draft',
  };
}

function notifyProgramsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lpk-programs-updated'));
    window.dispatchEvent(new Event('lpk-home-updated'));
  }
}

export async function getProgramsData() {
  const store = readDemoStore();
  if (hasBackendToken()) {
    const res = await api.get('/admin/programs', {
      params: { _t: Date.now() },
    });
    const rawItems = Array.isArray(res.data?.data)
      ? res.data.data
      : Array.isArray(res.data?.data?.items)
      ? res.data.data.items
      : [];
    const items = normalizeProgramsList(rawItems);
    const section = res.data?.section || res.data?.data?.section || store.programSection;

    updateDemoSection('programs', items);
    if (section) {
      updateDemoSection('programSection', section);
    }

    return {
      mode: 'api',
      section,
      items,
    };
  }

  return {
    mode: 'demo',
    section: store.programSection,
    items: normalizeProgramsList(store.programs),
  };
}

export async function saveProgramSectionHeader(sectionPayload) {
  const saved = updateDemoSection('programSection', sectionPayload);
  if (hasBackendToken()) {
    try {
      await api.put('/admin/settings', {
        settings: {
          program_section_title: sectionPayload.judul_bagian || '',
          program_section_subtitle: sectionPayload.subjudul || '',
        },
      });
    } catch {
      // Pertahankan penyimpanan lokal jika endpoint settings tidak memakai key ini
    }
    notifyProgramsUpdated();
    return { mode: 'api', data: saved };
  }

  notifyProgramsUpdated();
  return { mode: 'demo', data: saved };
}

export async function createProgram(payload) {
  const body = buildProgramBody(payload);

  if (hasBackendToken()) {
    const res = await api.post('/admin/programs', body);
    const created = normalizeProgramItem(res.data?.data || { id: generateDemoId('prog'), ...body });
    updateDemoSection('programs', (prev) => normalizeProgramsList([...prev, created]));
    notifyProgramsUpdated();
    return { mode: 'api', data: created };
  }

  const created = normalizeProgramItem({ id: generateDemoId('prog'), ...body });
  updateDemoSection('programs', (prev) => normalizeProgramsList([...prev, created]));
  notifyProgramsUpdated();
  return { mode: 'demo', data: created };
}

export async function updateProgram(id, payload) {
  const body = buildProgramBody(payload);

  if (hasBackendToken()) {
    const res = await api.put(`/admin/programs/${id}`, body);
    const updatedItem = normalizeProgramItem({
      id,
      ...body,
      ...(res.data?.data && typeof res.data.data === 'object' ? res.data.data : {}),
      is_open:
        res.data?.data?.is_open !== undefined
          ? normalizeBoolean(res.data.data.is_open, body.is_open)
          : body.is_open,
    });

    updateDemoSection('programs', (prev) =>
      normalizeProgramsList(prev.map((item) => (item.id === id ? { ...item, ...updatedItem } : item)))
    );
    notifyProgramsUpdated();
    return { mode: 'api', data: updatedItem };
  }

  const updatedItem = normalizeProgramItem({ id, ...body });
  updateDemoSection('programs', (prev) =>
    normalizeProgramsList(prev.map((item) => (item.id === id ? { ...item, ...updatedItem } : item)))
  );
  notifyProgramsUpdated();
  return { mode: 'demo', data: updatedItem };
}

// force = true: hapus permanen walau program sudah punya pendaftar (data pendaftar ikut terhapus)
export async function deleteProgram(id) {
  if (hasBackendToken()) {
    await api.delete(`/admin/programs/${id}`);
    updateDemoSection('programs', (prev) => prev.filter((item) => item.id !== id));
    notifyProgramsUpdated();
    return { mode: 'api' };
  }

  updateDemoSection('programs', (prev) => prev.filter((item) => item.id !== id));
  notifyProgramsUpdated();
  return { mode: 'demo' };
}