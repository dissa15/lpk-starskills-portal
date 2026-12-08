import axios from 'axios';

export const DS_API_BASE_URL =
  import.meta.env.VITE_DS_API_URL || 'https://lpk-rekomendasi-api-production.up.railway.app';

const DS_CONFIG_STORAGE_KEY = 'lpk_ds_recommendation_config_v1';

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
    'Lengkapi data diri, profil gaya kerja, dan unggah CV PDF kamu agar sistem AI & Machine Learning kami merekomendasikan 3 jurusan paling cocok.',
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

export function getDsRecommendationConfig() {
  try {
    const raw = localStorage.getItem(DS_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_DS_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DS_CONFIG,
      ...parsed,
      dimensions:
        Array.isArray(parsed.dimensions) && parsed.dimensions.length === 4
          ? parsed.dimensions
          : DEFAULT_DS_CONFIG.dimensions,
    };
  } catch {
    return DEFAULT_DS_CONFIG;
  }
}

export function saveDsRecommendationConfig(config) {
  const next = {
    ...DEFAULT_DS_CONFIG,
    ...config,
    updated_at: new Date().toISOString(),
  };
  localStorage.setItem(DS_CONFIG_STORAGE_KEY, JSON.stringify(next));
  return next;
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
