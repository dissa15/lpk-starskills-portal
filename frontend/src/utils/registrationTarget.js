import { getSiteInfo } from '../layouts/siteInfo';

/**
 * Satu aturan tujuan tombol "Daftar" untuk seluruh website (kartu program desktop & HP,
 * halaman detail program, hasil rekomendasi):
 * - program punya link Google Form → buka Google Form;
 * - link kosong (data lama) → cadangan: WhatsApp admin.
 * Pendaftaran resmi LPK memakai Google Form; website tidak menyimpan data pendaftar.
 */

/** Atribut wajib untuk link pendaftaran: selalu tab baru & tanpa akses balik ke halaman ini. */
export const EXTERNAL_LINK_PROPS = { target: '_blank', rel: 'noopener noreferrer' };

const isWebUrl = (value) => /^https?:\/\/[^\s]+$/i.test(String(value || '').trim());

export function whatsappRegistrationUrl(settings, programTitle) {
  const { cleanWa } = getSiteInfo(settings);
  const text = programTitle
    ? `Halo Admin LPK Star Skills Innovations, saya ingin mendaftar program ${programTitle}.`
    : 'Halo Admin LPK Star Skills Innovations, saya ingin mendaftar pelatihan.';
  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(text)}`;
}

/** @returns {{ href: string, kind: 'gform' | 'whatsapp' }} */
export function getRegistrationTarget(program, settings) {
  const gform = String(program?.gform_url || '').trim();
  if (isWebUrl(gform)) return { href: gform, kind: 'gform' };
  return { href: whatsappRegistrationUrl(settings, program?.title), kind: 'whatsapp' };
}

/**
 * Validasi Admin → Program (sama dengan backend): tautan wajib bila pendaftaran dibuka,
 * dan bila diisi harus https. Mengembalikan pesan error atau '' bila valid.
 */
export function registrationLinkError(link, isOpen) {
  const value = String(link || '').trim();
  if (!value) return isOpen ? 'Tautan pendaftaran wajib diisi jika pendaftaran program dibuka.' : '';
  if (!/^https:\/\/[^\s]+$/i.test(value)) return 'Tautan pendaftaran harus diawali https:// (contoh: https://forms.gle/...).';
  return '';
}
