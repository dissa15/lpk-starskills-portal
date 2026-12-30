import api from '../api/axiosInstance';
import { adminStore, clearAdminSession, getAdminToken, saveAdminSession } from './adminSession';

const TOKEN_KEY = 'lpk_admin_token';
const USER_KEY = 'lpk_admin_user';
const MODE_KEY = 'lpk_admin_mode';

const DEFAULT_DEMO_USER = {
  id: 'demo-admin',
  name: 'Admin LPK',
  email: 'admin@gmail.com',
  role: 'super_admin',
};

export function hasBackendToken() {
  return Boolean(getAdminToken());
}

export function getAdminMode() {
  if (hasBackendToken()) return 'api';
  return adminStore.getItem(MODE_KEY) || 'demo';
}

export function getCurrentAdminUser() {
  try {
    const raw = adminStore.getItem(USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan parse error
  }
  return DEFAULT_DEMO_USER;
}

export function isAdminLoggedOut() {
  return adminStore.getItem(MODE_KEY) === 'logged_out' && !hasBackendToken();
}

export async function loginAdmin({ email, password }) {
  const response = await api.post('/auth/login', { email, password });
  const data = response.data?.data;
  if (!data?.token) {
    throw new Error('Respons login tidak memuat token autentikasi.');
  }
  saveAdminSession(data.token, data.user || DEFAULT_DEMO_USER);
  return data;
}

/** Pesan untuk pengguna dari error permintaan akun admin. */
export function authErrorMessage(err, fallback) {
  // Tanpa err.response berarti server tidak bisa dihubungi (backend belum dinyalakan/jaringan putus)
  if (!err?.response) return 'Tidak dapat terhubung ke server. Pastikan backend sudah dinyalakan, lalu coba lagi.';
  return err.response.data?.message || fallback;
}

export const requestPasswordReset = (email) => api.post('/auth/forgot-password', { email });

export const resetPassword = ({ token, newPassword }) =>
  api.post('/auth/reset-password', { token, new_password: newPassword });

export async function fetchCurrentAdmin() {
  if (!hasBackendToken()) {
    return getCurrentAdminUser();
  }
  const response = await api.get('/auth/me');
  const user = response.data?.data;
  if (user) {
    adminStore.setItem(USER_KEY, JSON.stringify(user));
  }
  return user || getCurrentAdminUser();
}

export function enterDemoMode() {
  adminStore.removeItem(TOKEN_KEY);
  adminStore.setItem(USER_KEY, JSON.stringify(DEFAULT_DEMO_USER));
  adminStore.setItem(MODE_KEY, 'demo');
  return DEFAULT_DEMO_USER;
}

/** Keluar: server menaikkan versi sesi (token lama ditolak), lalu sesi di browser dihapus. */
export async function logoutAdmin() {
  if (getAdminToken()) {
    try {
      await api.post('/auth/logout');
    } catch {
      // Tetap keluar di browser walau server tidak bisa dihubungi
    }
  }
  clearAdminSession();
}

// Perbarui akun admin. Mode API: PUT /auth/me (wajib kata sandi saat ini).
// Mode demo: hanya nama & email yang disimpan di adminStore.
export async function updateAdminAccount({ name, email, currentPassword, newPassword }) {
  if (!hasBackendToken()) {
    const user = { ...getCurrentAdminUser(), name, email };
    adminStore.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }
  const response = await api.put('/auth/me', {
    name,
    email,
    current_password: currentPassword,
    new_password: newPassword || undefined,
  });
  const user = response.data?.data;
  // Ganti kata sandi membatalkan semua token lama; server memberi token baru untuk perangkat ini
  if (response.data?.token) {
    saveAdminSession(response.data.token, user || getCurrentAdminUser());
  } else if (user) {
    adminStore.setItem(USER_KEY, JSON.stringify(user));
  }
  return user || getCurrentAdminUser();
}
