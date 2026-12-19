import api from '../api/axiosInstance';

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
  return Boolean(localStorage.getItem(TOKEN_KEY));
}

export function getAdminMode() {
  if (hasBackendToken()) return 'api';
  return localStorage.getItem(MODE_KEY) || 'demo';
}

export function getCurrentAdminUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Abaikan parse error
  }
  return DEFAULT_DEMO_USER;
}

export function isAdminLoggedOut() {
  return localStorage.getItem(MODE_KEY) === 'logged_out' && !hasBackendToken();
}

export async function loginAdmin({ email, password }) {
  const response = await api.post('/auth/login', { email, password });
  const data = response.data?.data;
  if (!data?.token) {
    throw new Error('Respons login tidak memuat token autentikasi.');
  }
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user || DEFAULT_DEMO_USER));
  localStorage.setItem(MODE_KEY, 'api');
  return data;
}

export async function fetchCurrentAdmin() {
  if (!hasBackendToken()) {
    return getCurrentAdminUser();
  }
  const response = await api.get('/auth/me');
  const user = response.data?.data;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  return user || getCurrentAdminUser();
}

export function enterDemoMode() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.setItem(USER_KEY, JSON.stringify(DEFAULT_DEMO_USER));
  localStorage.setItem(MODE_KEY, 'demo');
  return DEFAULT_DEMO_USER;
}

export function logoutAdmin() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.setItem(MODE_KEY, 'logged_out');
}

// Perbarui akun admin. Mode API: PUT /auth/me (wajib kata sandi saat ini).
// Mode demo: hanya nama & email yang disimpan di localStorage.
export async function updateAdminAccount({ name, email, currentPassword, newPassword }) {
  if (!hasBackendToken()) {
    const user = { ...getCurrentAdminUser(), name, email };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    return user;
  }
  const response = await api.put('/auth/me', {
    name,
    email,
    current_password: currentPassword,
    new_password: newPassword || undefined,
  });
  const user = response.data?.data;
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  return user || getCurrentAdminUser();
}
