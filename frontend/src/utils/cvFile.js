/**
 * Validasi CV di form rekomendasi sebelum dikirim ke layanan rekomendasi (DS).
 * Hanya PDF, maksimal 2 MB. Isi awal file juga dicek ("%PDF-") agar file lain yang sekadar
 * diganti namanya menjadi .pdf ikut tertolak.
 */
export const MAX_CV_BYTES = 2 * 1024 * 1024;
export const CV_TOO_LARGE_MESSAGE = 'Ukuran CV maksimal 2 MB';
export const CV_NOT_PDF_MESSAGE = 'CV harus berupa file PDF. Simpan atau ekspor CV kamu sebagai PDF lalu coba lagi.';

async function hasPdfSignature(file) {
  try {
    const head = await file.slice(0, 5).arrayBuffer();
    return new TextDecoder('ascii').decode(head) === '%PDF-';
  } catch {
    return false;
  }
}

/** @returns {Promise<string>} pesan error, atau '' bila CV valid */
export async function validateCvFile(file) {
  if (!file) return CV_NOT_PDF_MESSAGE;
  const nameOk = /\.pdf$/i.test(file.name || '');
  const typeOk = file.type === 'application/pdf' || file.type === '';
  if (!nameOk || !typeOk) return CV_NOT_PDF_MESSAGE;
  if (file.size > MAX_CV_BYTES) return CV_TOO_LARGE_MESSAGE;
  if (!(await hasPdfSignature(file))) return CV_NOT_PDF_MESSAGE;
  return '';
}
