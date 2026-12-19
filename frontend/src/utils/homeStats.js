/**
 * Aturan hitungan otomatis yang dipakai bersama oleh website publik dan panel admin,
 * supaya angka di keduanya selalu sama.
 *
 * - "Program Pelatihan" = jumlah program berstatus terbit (published), sama dengan
 *   program yang tampil di website publik.
 * - "Mitra Disnaker"    = jumlah mitra aktif (is_active), sama dengan logo mitra di website.
 * - Judul bagian program = "<jumlah program terbit> PROGRAM UNGGULAN".
 * Nilai-nilai ini tidak bisa diubah manual dari admin.
 */

export function autoStatKind(label = '') {
  if (/program\s*pelatihan/i.test(label)) return 'programs';
  if (/mitra/i.test(label)) return 'partners';
  return null;
}

export function isPublishedProgram(item) {
  if (!item) return false;
  if (item.status) return item.status === 'published';
  return Boolean(item.is_recommended);
}

export function countPublishedPrograms(items) {
  return Array.isArray(items) ? items.filter(isPublishedProgram).length : 0;
}

export function countActivePartners(items) {
  return Array.isArray(items) ? items.filter((p) => p && p.is_active !== false && p.is_active !== 0).length : 0;
}

export function programSectionTitle(count) {
  return `${count} PROGRAM UNGGULAN`;
}

/** Ganti nilai statistik otomatis; counts berisi { programs, partners } (null = belum dimuat). */
export function applyAutoStats(stats, counts) {
  if (!Array.isArray(stats)) return [];
  return stats.map((stat) => {
    const kind = autoStatKind(stat?.label);
    if (!kind || counts?.[kind] === null || counts?.[kind] === undefined) return stat;
    return { ...stat, value: String(counts[kind]) };
  });
}

const ID_NUMBER = new Intl.NumberFormat('id-ID');

/** Angka murni (1650 atau "1650") diformat gaya Indonesia → "1.650"; teks lain ("100%") apa adanya. */
export function formatStatValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return ID_NUMBER.format(value);
  const text = String(value ?? '').trim();
  return /^\d+$/.test(text) ? ID_NUMBER.format(Number(text)) : text;
}

/** Simpan angka murni sebagai bilangan (mis. "1650" → 1650). */
export function normalizeStatValue(value) {
  const text = String(value ?? '').trim();
  return /^\d+$/.test(text) ? Number(text) : value;
}

/** Baca pengaturan home_statistik (teks JSON) dari server; null jika kosong/tidak valid. */
export function parseStatSetting(raw) {
  if (Array.isArray(raw)) return raw.length ? raw : null;
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : null;
  } catch {
    return null;
  }
}
