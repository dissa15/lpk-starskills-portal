/**
 * Penyimpanan sesi login admin.
 * Disimpan di sessionStorage: milik satu tab saja dan otomatis hilang saat tab ditutup.
 * Jadi menutup tab = keluar, dan membuka link admin di tab baru meminta login lagi.
 * Me-refresh halaman tetap masuk; memulihkan tab yang sudah ditutup tidak. (Batas tidak aktif 30 menit: hooks/useIdleLogout.)
 */
export const adminStore = sessionStorage;

const TOKEN_KEY = 'lpk_admin_token';
const USER_KEY = 'lpk_admin_user';
const MODE_KEY = 'lpk_admin_mode';
const LAST_ACTIVITY_KEY = 'lpk_admin_last_activity'; // dipakai juga oleh hooks/useIdleLogout

// Versi lama menyimpan sesi di localStorage + cookie penanda: hapus sisanya agar token lama
// tidak tertinggal di browser
[TOKEN_KEY, USER_KEY, MODE_KEY, LAST_ACTIVITY_KEY].forEach((key) => localStorage.removeItem(key));
if (typeof document !== 'undefined' && document.cookie.includes('lpk_admin_session=')) {
  document.cookie = 'lpk_admin_session=; path=/; max-age=0; SameSite=Strict';
}

export function getAdminToken() {
  return adminStore.getItem(TOKEN_KEY);
}

export function saveAdminSession(token, user) {
  adminStore.setItem(TOKEN_KEY, token);
  adminStore.setItem(LAST_ACTIVITY_KEY, String(Date.now()));
  adminStore.setItem(USER_KEY, JSON.stringify(user));
  adminStore.setItem(MODE_KEY, 'api');
}

export function clearAdminSession() {
  adminStore.removeItem(TOKEN_KEY);
  adminStore.removeItem(USER_KEY);
  adminStore.removeItem(LAST_ACTIVITY_KEY);
  adminStore.setItem(MODE_KEY, 'logged_out');
}

// Browser ikut mengembalikan isi sessionStorage saat tab yang ditutup dipulihkan (Ctrl+Shift+T),
// tab diduplikat, atau browser dibuka ulang dengan tab lama. Semuanya dimuat sebagai "back_forward"
// (refresh = "reload"), jadi sesinya dihapus di sini, sebelum halaman admin sempat tampil.
// wasDiscarded: tab masih terbuka, hanya ditidurkan browser untuk menghemat memori.
const [navigation] = performance.getEntriesByType('navigation');
if (getAdminToken() && navigation?.type === 'back_forward' && !document.wasDiscarded) {
  clearAdminSession();
}
