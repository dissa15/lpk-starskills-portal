import { lazyWithPreload } from '../utils/lazyWithPreload';

// Bagian tampilan per versi, dimuat terpisah (HP tidak mengunduh kode desktop, dan sebaliknya)
const desktopLayout = () => import('./PublicLayoutDesktop');
const mobileLayout = () => import('./PublicLayoutMobile');

export const DesktopTop = lazyWithPreload(() => desktopLayout().then((m) => ({ default: m.DesktopTop })));
export const DesktopBottom = lazyWithPreload(() => desktopLayout().then((m) => ({ default: m.DesktopBottom })));
export const MobileTop = lazyWithPreload(() => mobileLayout().then((m) => ({ default: m.MobileTop })));
export const MobileBottom = lazyWithPreload(() => mobileLayout().then((m) => ({ default: m.MobileBottom })));
export const HomeDesktop = lazyWithPreload(() => import('../features/home/desktop/HomeDesktop'));
export const HomeMobile = lazyWithPreload(() => import('../features/home/mobile/HomeMobile'));
// Dipakai kedua versi; tetap terpasang saat berganti agar isi percakapan tidak hilang
export const ChatWidget = lazyWithPreload(() => import('../components/SikaChatWidget'));

/** Unduh semua bagian satu versi (layout + beranda) dan siapkan untuk dirender. */
export function preloadVersion(mobile) {
  const parts = mobile ? [MobileTop, MobileBottom, HomeMobile] : [DesktopTop, DesktopBottom, HomeDesktop];
  return Promise.all(parts.map((part) => part.preload()));
}
