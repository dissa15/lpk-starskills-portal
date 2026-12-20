/**
 * Penyimpanan lokal terstruktur untuk Mode Demo CMS (localStorage)
 * dan penyimpanan file gambar permanen menggunakan IndexedDB.
 */

const STORAGE_KEY = 'lpk_cms_demo_store_v2';
const DB_NAME = 'lpk_cms_media_db';
const DB_VERSION = 1;
const STORE_NAME = 'media';

const DEFAULT_DEMO_STORE = {
  home: {
    judul_utama: 'Tingkatkan Keahlian',
    kata_beraksen: 'Bersama Star Skills Innovations',
    kalimat_pembuka:
      'Pelatihan kerja gratis bersertifikat BNSP. Siapkan dirimu menjadi tenaga kerja terampil dan profesional siap kerja di dunia industri.',
    foto_latar_url: '',
    foto_latar_name: 'foto-hero-saat-ini.jpg',
    tombol_1_teks: 'Lihat Program',
    tombol_1_tautan: '#program-unggulan',
    tombol_2_teks: 'Daftar Sekarang',
    tombol_2_tautan: 'https://forms.gle/',
    tombol_3_teks: 'Cek Rekomendasi Jurusan',
    tombol_3_tautan: '/rekomendasi',
    statistik: [
      { id: 'st-1', value: '2', label: 'Program Pelatihan' },
      { id: 'st-2', value: '10', label: 'Staf Operasional' },
      { id: 'st-3', value: '0', label: 'Mitra Disnaker' },
      { id: 'st-4', value: '100%', label: 'Gratis & Bersertifikat BNSP' },
    ],
    updated_at: '2026-12-06T09:00:00.000Z',
  },
  profile: {
    judul: 'Apa itu',
    kata_beraksen: 'Star Skills Innovations?',
    paragraf_1:
      'LPK Star Skills Innovations adalah lembaga pelatihan kerja terdepan di Kab. Sidoarjo yang menampung dan mewadahi masyarakat luas dalam mengembangkan minat, bakat, serta keterampilan kompetensi dasar maupun lanjutan yang sesuai dengan kebutuhan industri.',
    paragraf_2:
      'LPK Star Skills Innovations selalu terbuka bagi seluruh masyarakat yang ingin mengembangkan kemampuannya melalui program pelatihan gratis untuk menjadi sumber daya manusia yang unggul, kreatif, dan siap bersaing di era global.',
    paragraf_3:
      'Kami berdedikasi untuk mencetak tenaga kerja yang terampil, kompeten, dan siap pakai. Seluruh peserta yang menyelesaikan program pelatihan akan diarahkan untuk mengikuti uji kompetensi demi memperoleh sertifikat resmi BNSP',
    kutipan:
      'LPK Star Skills selalu terbuka bagi masyarakat luas yang ingin mengembangkan bakat, meningkatkan kompetensi, dan siap menghadapi dunia kerja maupun kewirausahaan.',
    tombol_teks: 'Lihat Galeri Kegiatan',
    tombol_tautan: 'https://drive.google.com/',
    foto_profil: [],
    logo_url: '',
    visi_kalimat: 'Menjadi perusahaan pengembangan',
    visi_aksen: 'keterampilan dan inovasi terdepan',
    visi_lanjutan:
      'yang mampu mencetak sumber daya manusia unggul, kreatif, dan siap bersaing di era global.',
    misi: [
      {
        id: 'misi-1',
        judul: 'Pelatihan Berbasis Kebutuhan Industri',
        deskripsi:
          'Menyediakan program pelatihan keterampilan yang berkualitas, relevan, dan berbasis kebutuhan industri.',
      },
      {
        id: 'misi-2',
        judul: 'Pengembangan Inovasi dan Potensi Berkelanjutan',
        deskripsi:
          'Mendorong inovasi, kreativitas, dan pengembangan potensi individu secara berkelanjutan.',
      },
      {
        id: 'misi-3',
        judul: 'Peningkatan Kesiapan Kerja dan Kewirausahaan',
        deskripsi:
          'Membantu peningkatan kompetensi peserta agar siap menghadapi dunia kerja dan kewirausahaan.',
      },
    ],
    updated_at: '2026-12-06T09:00:00.000Z',
  },
  programSection: {
    judul_bagian: '6 PROGRAM UNGGULAN',
    subjudul:
      'Pilih Bidang Yang Sesuai Dengan Minatmu, Asah Kompetisimu, Dan Dapatkan Sertifikat BNSP Secara Gratis',
  },
  programs: [],
  news: [],
  articles: [],
  testimonials: [],
  partners: [],
  quizQuestions: [
    {
      id: 'q-1',
      question: 'Lingkungan kerja seperti apa yang paling Anda sukai?',
      options: [
        {
          id: 'q1-o1',
          label: 'Bengkel, lapangan, atau praktik langsung dengan alat teknik & mesin',
          major: 'Kendaraan Ringan Injeksi',
        },
        {
          id: 'q1-o2',
          label: 'Pemasangan instalasi listrik & sistem pendingin ruangan gedung',
          major: 'Teknik Pendingin AC',
        },
        {
          id: 'q1-o3',
          label: 'Ruang kerja perkantoran yang rapi, terstruktur, dan mengelola dokumen',
          major: 'Admin Perkantoran',
        },
        {
          id: 'q1-o4',
          label: 'Kerja kreatif di bidang konten digital, media sosial, dan jualan online',
          major: 'Digital Marketing',
        },
      ],
    },
    {
      id: 'q-2',
      question: 'Keterampilan utama apa yang paling ingin Anda kuasai?',
      options: [
        {
          id: 'q2-o1',
          label: 'Pengolahan data Excel tingkat lanjut dan otomatisasi laporan kantor',
          major: 'Practical Office Advance',
        },
        {
          id: 'q2-o2',
          label: 'Instalasi kelistrikan bangunan dan panel tenaga listrik standar K3',
          major: 'Instalasi Tenaga Listrik',
        },
        {
          id: 'q2-o3',
          label: 'Servis dan diagnosa sistem injeksi kendaraan bermotor',
          major: 'Kendaraan Ringan Injeksi',
        },
        {
          id: 'q2-o4',
          label: 'Strategi pemasaran digital, copywriting, dan manajemen e-commerce',
          major: 'Digital Marketing',
        },
      ],
    },
    {
      id: 'q-3',
      question: 'Tujuan karir Anda setelah lulus pelatihan bersertifikat BNSP?',
      options: [
        {
          id: 'q3-o1',
          label: 'Menjadi teknisi servis AC / kelistrikan profesional atau buka usaha jasa',
          major: 'Teknik Pendingin AC',
        },
        {
          id: 'q3-o2',
          label: 'Menjadi staf administrasi kantor atau sekretariat perusahaan',
          major: 'Admin Perkantoran',
        },
        {
          id: 'q3-o3',
          label: 'Menjadi operator data perkantoran & analis spreadsheet bisnis',
          major: 'Practical Office Advance',
        },
        {
          id: 'q3-o4',
          label: 'Menjadi teknisi listrik industri atau konstruksi kelistrikan',
          major: 'Instalasi Tenaga Listrik',
        },
      ],
    },
  ],
  contact: {
    company_name: 'LPK Star Skills Innovations',
    company_address:
      'Gedung LPK Star Skills Innovations, Berbek, Kec. Waru, Kabupaten Sidoarjo, Jawa Timur',
    whatsapp_number: '6285551500993',
    company_email: 'LPKSSIHebat@gmail.com',
    instagram_url: 'https://instagram.com/starskillsinnovation',
    operational_hours: 'Senin - Sabtu, 08.00 - 16.00 WIB',
    updated_at: '2026-12-06T09:00:00.000Z',
  },
  galleryCount: 0,
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function readDemoStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = clone(DEFAULT_DEMO_STORE);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return { ...clone(DEFAULT_DEMO_STORE), ...JSON.parse(raw) };
  } catch {
    return clone(DEFAULT_DEMO_STORE);
  }
}

export function writeDemoStore(nextStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextStore));
  return nextStore;
}

export function updateDemoSection(sectionKey, updater) {
  const store = readDemoStore();
  const nextVal =
    typeof updater === 'function' ? updater(store[sectionKey]) : updater;
  store[sectionKey] = nextVal;
  writeDemoStore(store);
  return nextVal;
}

export function generateDemoId(prefix = 'item') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

// ---- IndexedDB untuk penyimpanan gambar unggahan pada Mode Demo ----

function openMediaDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveMediaFileToIdb(file) {
  const db = await openMediaDb();
  const id = generateDemoId('media');
  const record = {
    id,
    name: file.name,
    type: file.type,
    size: file.size,
    blob: file,
    createdAt: new Date().toISOString(),
  };

  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();

  return `idb://${id}`;
}

export async function loadMediaBlobFromIdb(mediaUri) {
  if (!mediaUri || !mediaUri.startsWith('idb://')) return null;
  const id = mediaUri.slice('idb://'.length);
  const db = await openMediaDb();

  const record = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
  db.close();

  return record?.blob || null;
}

export async function deleteMediaFromIdb(mediaUri) {
  if (!mediaUri || !mediaUri.startsWith('idb://')) return;
  const id = mediaUri.slice('idb://'.length);
  try {
    const db = await openMediaDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Abaikan jika IndexedDB tidak tersedia
  }
}
