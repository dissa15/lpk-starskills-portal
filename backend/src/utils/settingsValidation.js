/**
 * Validasi pengaturan situs yang tampil di website publik, sebelum disimpan ke site_settings.
 * Mengembalikan { error } bila tidak valid, atau { value } (teks yang akan disimpan).
 * Kunci yang tidak tercantum di sini disimpan apa adanya (perilaku lama).
 */
const { validateProfileSetting } = require('./profileValidation');

const isSafeMediaUrl = (v) => /^(https?:\/\/[^\s]+|\/(?!\/)[^\s]*)$/i.test(v);

const textRule = (label, max, { required = false } = {}) => (raw) => {
  if (raw !== null && raw !== undefined && typeof raw !== 'string') return { error: `${label} harus berupa teks.` };
  const value = String(raw ?? '').trim();
  if (required && !value) return { error: `${label} wajib diisi.` };
  if (value.length > max) return { error: `${label} terlalu panjang (maks. ${max} karakter).` };
  return { value };
};

// Teks kuis rekomendasi: kunci & nama field ML tetap; hanya teks yang boleh diubah
const DS_DIMENSION_KEYS = ['introversionScore', 'sensingScore', 'thinkingScore', 'judgingScore'];
function validateDsQuizConfig(raw) {
  let data;
  try {
    data = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { error: 'Format pengaturan kuis tidak valid (bukan JSON).' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: 'Format pengaturan kuis tidak valid.' };
  const clean = {};
  if (data.subtitle !== undefined) {
    if (typeof data.subtitle !== 'string' || data.subtitle.length > 400) {
      return { error: 'Teks pembuka kuis harus berupa teks (maks. 400 karakter).' };
    }
    clean.subtitle = data.subtitle;
  }
  for (const flag of ['pakai_llm_default', 'allow_user_llm_toggle']) {
    if (data[flag] !== undefined) {
      if (typeof data[flag] !== 'boolean') return { error: `Pengaturan "${flag}" harus benar/salah.` };
      clean[flag] = data[flag];
    }
  }
  const dims = data.dimensions ?? [];
  if (!Array.isArray(dims) || dims.length > DS_DIMENSION_KEYS.length) {
    return { error: 'Daftar pertanyaan kuis tidak valid.' };
  }
  clean.dimensions = [];
  for (const dim of dims) {
    if (!dim || !DS_DIMENSION_KEYS.includes(dim.key)) return { error: 'Pertanyaan kuis tidak dikenal.' };
    const item = { key: dim.key };
    for (const [field, max] of [['title', 120], ['question', 400], ['leftLabel', 120], ['rightLabel', 120]]) {
      if (dim[field] === undefined) continue;
      if (typeof dim[field] !== 'string' || dim[field].length > max) {
        return { error: `Isian "${field}" pada pertanyaan kuis harus teks (maks. ${max} karakter).` };
      }
      item[field] = dim[field];
    }
    clean.dimensions.push(item);
  }
  if (typeof data.updated_at === 'string') clean.updated_at = data.updated_at.slice(0, 40);
  return { value: JSON.stringify(clean) };
}

const RULES = {
  home_profil: (raw) => validateProfileSetting(raw),
  hero_title: textRule('Judul utama hero', 120),
  hero_accent: textRule('Kata beraksen hero', 120),
  hero_subtitle: textRule('Kalimat pembuka hero', 400),
  hero_cta_text: textRule('Teks tombol Daftar Sekarang', 40),
  hero_image_url: (raw) => {
    const checked = textRule('Alamat foto latar hero', 500)(raw);
    if (checked.error) return checked;
    if (checked.value && !isSafeMediaUrl(checked.value)) return { error: 'Alamat foto latar hero tidak valid.' };
    return checked;
  },
  program_section_subtitle: textRule('Sub-judul bagian Program Unggulan', 300),
  ds_quiz_config: validateDsQuizConfig,
};

function validateSettingValue(key, raw) {
  const rule = RULES[key];
  return rule ? rule(raw) : { value: raw };
}

module.exports = { validateSettingValue };
