import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { saveMediaFileToIdb } from './adminStorage';

/**
 * Mengunggah gambar ke backend (`POST /api/v1/admin/upload` field `image`)
 * apabila sedang login ke backend, atau menyimpan file ke IndexedDB pada Mode Demo.
 */
export async function uploadAdminImage(file) {
  if (hasBackendToken()) {
    const formData = new FormData();
    formData.append('image', file);
    const response = await api.post('/admin/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    const payload = response.data?.data || {};
    return {
      url: payload.url || payload.path || '',
      filename: payload.filename || file.name,
      mode: 'api',
    };
  }

  const idbUri = await saveMediaFileToIdb(file);
  return {
    url: idbUri,
    filename: file.name,
    mode: 'demo',
  };
}
