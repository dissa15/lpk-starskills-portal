import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('lpk_admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = String(error?.config?.url || '');
    const isAdminRequest = url.includes('/admin') || url.includes('/auth/me');

    if (status === 401 && isAdminRequest) {
      localStorage.removeItem('lpk_admin_token');
      localStorage.removeItem('lpk_admin_user');
      localStorage.setItem('lpk_admin_mode', 'logged_out');
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/admin/login')
      ) {
        window.location.replace('/admin/login?expired=1');
      }
    }

    return Promise.reject(error);
  }
);

export default api;
