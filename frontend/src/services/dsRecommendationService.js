import axios from 'axios';
import api from '../api/axiosInstance';

export const DS_API_BASE_URL =
  import.meta.env.VITE_DS_API_URL || 'https://lpk-rekomendasi-api-production.up.railway.app';

// Kunci lama di browser admin (sebelum teks kuis disimpan di server)
const LEGACY_CONFIG_STORAGE_KEY = 'lpk_ds_recommendation_config_v1';
// Kunci server (site_settings)
export const DS_CONFIG_SETTING_KEY = 'ds_quiz_config';

export const DS_MAJOR_CATALOG = {
  'Teknik Pendingin AC':
    'Instalasi, perawatan, dan perbaikan AC split/central, sistem refrigerasi, pengisian freon, serta troubleshooting kompresor dan kelistrikan AC.',
  'Practical Office Advance':
    'Microsoft Office tingkat lanjut: Excel (rumus, pivot table, chart), Word, PowerPoint, pengolahan data, dan laporan kantor.',
  'Pengelola Administrasi Perkantoran':
    'Administrasi kantor: surat-menyurat, kearsipan, agenda, pelayanan tamu, pengelolaan dokumen, dan tata kelola kantor.',
  'Pemeliharaan Kendaraan Ringan Sistem Injeksi':
    'Servis mobil/kendaraan ringan, sistem EFI (injeksi), tune up, diagnosis scanner, mesin bensin, dan kelistrikan otomotif.',
  'Instalasi Tenaga Listrik':
    'Instalasi listrik rumah/gedung/industri, panel listrik, PUIL, pengukuran, K3 kelistrikan, dan motor listrik.',
  'Digital Marketing dan Content Creator':
    'Pemasaran digital: media sosial, SEO, iklan online, copywriting, fotografi/videografi, editing konten, dan analitik.',
};

export const DS_INTEREST_OPTIONS = [
  { value: 'Technology', label: 'Teknologi, Teknik & Otomotif' },
  { value: 'Arts', label: 'Seni, Desain & Konten Kreatif' },
  { value: 'Others', label: 'Administrasi, Bisnis & Perkantoran' },
  { value: 'Sports', label: 'Olahraga & Aktivitas Fisik' },
  { value: 'Unknown', label: 'Belum Yakin / Masih Eksplorasi' },
];

export const DEFAULT_DS_CONFIG = {
  subtitle:
    'Isi data singkat, jawab 4 pertanyaan gaya kerja, dan unggah CV kamu. Kami akan menyarankan 3 jurusan yang paling cocok.',
  pakai_llm_default: false,
  allow_user_llm_toggle: true,
  dimensions: [
    {
      key: 'introversionScore',
      apiField: 'Introversion_Score',
      title: 'Fokus Energi & Interaksi Kerja',
      question: 'Seberapa nyaman kamu bekerja fokus secara mandiri dibanding berdiskusi ramai dalam tim?',
      leftLabel: 'Sangat Ekstrovert (Suka ramai & koordinasi)',
      rightLabel: 'Sangat Introvert (Nyaman fokus mandiri)',
    },
    {
      key: 'sensingScore',
      apiField: 'Sensing_Score',
      title: 'Cara Memahami Pekerjaan',
      question: 'Apakah kamu lebih suka praktik langsung dengan langkah teknis yang jelas dibanding teori konseptual?',
      leftLabel: 'Konseptual & Eksplorasi Ide',
      rightLabel: 'Praktis, Detail & Langkah Nyata',
    },
    {
      key: 'thinkingScore',
      apiField: 'Thinking_Score',
      title: 'Dasar Pengambilan Keputusan',
      question: 'Saat menyelesaikan masalah, seberapa dominan kamu memakai logika teknis dibanding pertimbangan perasaan?',
      leftLabel: 'Empati & Harmoni Tim',
      rightLabel: 'Logika, Fakta & Analisis Teknis',
    },
    {
      key: 'judgingScore',
      apiField: 'Judging_Score',
      title: 'Gaya Mengatur Pekerjaan',
      question: 'Apakah kamu lebih nyaman bekerja dengan jadwal serta SOP terstruktur dibanding gaya kerja fleksibel?',
      leftLabel: 'Fleksibel & Spontan',
      rightLabel: 'Terstruktur, Rapi & Terjadwal',
    },
  ],
};

const text = (value, fallback) => (typeof value === 'string' && value.trim() ? value : fallback);

/**
 * Teks halaman/kuis rekomendasi dari pengaturan server (JSON) digabung dengan nilai bawaan.
 * Kunci & nama field ML tiap pertanyaan selalu dari nilai bawaan (tidak bisa diubah admin).
 */
export function parseDsConfig(raw) {
  let parsed = null;
  try {
    parsed = typeof raw === 'string' && raw.trim() ? JSON.parse(raw) : raw && typeof raw === 'object' ? raw : null;
  } catch {
    parsed = null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return DEFAULT_DS_CONFIG;
  const dims = Array.isArray(parsed.dimensions) ? parsed.dimensions : [];
  return {
    subtitle: text(parsed.subtitle, DEFAULT_DS_CONFIG.subtitle),
    pakai_llm_default:
      typeof parsed.pakai_llm_default === 'boolean' ? parsed.pakai_llm_default : DEFAULT_DS_CONFIG.pakai_llm_default,
    allow_user_llm_toggle:
      typeof parsed.allow_user_llm_toggle === 'boolean'
        ? parsed.allow_user_llm_toggle
        : DEFAULT_DS_CONFIG.allow_user_llm_toggle,
    dimensions: DEFAULT_DS_CONFIG.dimensions.map((base) => {
      const saved = dims.find((d) => d && d.key === base.key) || {};
      return {
        ...base,
        title: text(saved.title, base.title),
        question: text(saved.question, base.question),
        leftLabel: text(saved.leftLabel, base.leftLabel),
        rightLabel: text(saved.rightLabel, base.rightLabel),
      };
    }),
    ...(typeof parsed.updated_at === 'string' ? { updated_at: parsed.updated_at } : {}),
  };
}

/** Admin: baca teks kuis dari server. `fromBrowser` = isian lama di browser ini dipakai karena server kosong. */
export async function getAdminDsConfig() {
  const res = await api.get('/admin/settings');
  const row = (res.data?.data || []).find((item) => item.setting_key === DS_CONFIG_SETTING_KEY);
  if (row?.setting_value) {
    clearLegacyDsConfig();
    return { config: parseDsConfig(row.setting_value), fromBrowser: false };
  }
  let legacy = null;
  try {
    legacy = localStorage.getItem(LEGACY_CONFIG_STORAGE_KEY);
  } catch {
    legacy = null;
  }
  if (legacy) {
    const config = parseDsConfig(legacy);
    const changed = JSON.stringify({ ...config, updated_at: undefined }) !== JSON.stringify({ ...DEFAULT_DS_CONFIG, updated_at: undefined });
    if (changed) return { config, fromBrowser: true };
    clearLegacyDsConfig();
  }
  return { config: DEFAULT_DS_CONFIG, fromBrowser: false };
}

/** Admin: simpan teks kuis ke server. */
export async function saveAdminDsConfig(config) {
  const next = { ...parseDsConfig(config), updated_at: new Date().toISOString() };
  await api.put('/admin/settings', { settings: { [DS_CONFIG_SETTING_KEY]: JSON.stringify(next) } });
  clearLegacyDsConfig();
  return next;
}

function clearLegacyDsConfig() {
  try {
    localStorage.removeItem(LEGACY_CONFIG_STORAGE_KEY);
  } catch {
    // abaikan
  }
}

export async function checkDsApiHealth() {
  const res = await axios.get(`${DS_API_BASE_URL}/openapi.json`, { timeout: 10000 });
  const paths = Object.keys(res.data?.paths || {});
  return {
    ok: paths.includes('/predict-rekomendasi'),
    title: res.data?.info?.title || 'API Rekomendasi DS',
    paths,
  };
}

/**
 * Mengirim data profil, skor MBTI, dan file PDF CV ke API FastAPI tim Data Science.
 */
export async function predictProgramRecommendation({
  age,
  gender,
  education,
  introversionScore,
  sensingScore,
  thinkingScore,
  judgingScore,
  interest,
  cvFile,
  pakaiLlm = false,
}) {
  const formData = new FormData();
  formData.append('Age', String(Number(age)));
  formData.append('Gender', gender);
  formData.append('Education', String(Number(education)));
  formData.append('Introversion_Score', String(Number(introversionScore)));
  formData.append('Sensing_Score', String(Number(sensingScore)));
  formData.append('Thinking_Score', String(Number(thinkingScore)));
  formData.append('Judging_Score', String(Number(judgingScore)));
  formData.append('Interest', interest);
  formData.append('cv_file', cvFile);
  formData.append('pakai_llm', String(Boolean(pakaiLlm)));

  const response = await axios.post(`${DS_API_BASE_URL}/predict-rekomendasi`, formData, {
    timeout: 35000,
  });

  return response.data;
}
