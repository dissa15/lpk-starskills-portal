/**
 * Penyimpanan sesi login admin.
 * Token disimpan di localStorage (dipakai bersama semua tab), DITAMBAH cookie sesi penanda
 * yang otomatis dihapus browser saat browser ditutup. Bila penandanya hilang, token ikut
 * dihapus → admin otomatis keluar setelah browser ditutup (aman untuk komputer bersama).
 */
const TOKEN_KEY = 'lpk_admin_token';
const USER_KEY = 'lpk_admin_user';
const MODE_KEY = 'lpk_admin_mode';
const SESSION_COOKIE = 'lpk_admin_session';
const LAST_ACTIVITY_KEY = 'lpk_admin_last_activity'; // dipakai juga oleh hooks/useIdleLogout

const hasSessionCookie = () =>
  typeof document !== 'undefined' && document.cookie.split('; ').some((c) => c === `${SESSION_COOKIE}=1`);

export function getAdminToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !hasSessionCookie()) {
    // Browser sempat ditutup: sesi berakhir
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.setItem(MODE_KEY, 'logged_out');
    return null;
  }
  return token;
}

export function saveAdminSession(token, user) {
  // Cookie tanpa expires/max-age = cookie sesi (hilang saat browser ditutup)
  document.cookie = `${SESSION_COOKIE}=1; path=/; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(MODE_KEY, 'api');
}

export function clearAdminSession() {
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Strict`;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LAST_ACTIVITY_KEY);
  localStorage.setItem(MODE_KEY, 'logged_out');
}
