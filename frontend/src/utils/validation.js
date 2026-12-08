/**
 * Utilitas validasi input formulir dan unggahan berkas pada Admin CMS.
 */

export function isRequired(value) {
  return typeof value === 'string' ? value.trim().length > 0 : Boolean(value);
}

/**
 * Memvalidasi format URL (http/https atau rute internal diawali `/`).
 * Mengembalikan true bila kosong jika `allowEmpty = true`.
 */
export function isValidUrlOrPath(value, { allowEmpty = true, allowInternalPath = true } = {}) {
  const raw = (value || '').trim();
  if (!raw) return allowEmpty;
  if (allowInternalPath && (raw.startsWith('/') || raw.startsWith('#'))) {
    return true;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Khusus tautan artikel eksternal: wajib http:// atau https://.
 */
export function isValidExternalUrl(value, { allowEmpty = false } = {}) {
  return isValidUrlOrPath(value, { allowEmpty, allowInternalPath: false });
}

export function slugify(text) {
  return (text || '')
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

/**
 * Validasi tipe dan ukuran file gambar (default maks 2 MB sesuai desain CMS).
 */
export function validateImageFile(file, { maxSizeMB = 2, allowSvg = false } = {}) {
  if (!file) return 'Pilih file gambar terlebih dahulu.';
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowSvg) {
    allowedTypes.push('image/svg+xml');
  }
  if (!allowedTypes.includes(file.type)) {
    return allowSvg
      ? 'Format file harus JPG, PNG, WEBP, atau SVG.'
      : 'Format file harus JPG atau PNG.';
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return `Ukuran gambar maksimal ${maxSizeMB} MB.`;
  }
  return null;
}
