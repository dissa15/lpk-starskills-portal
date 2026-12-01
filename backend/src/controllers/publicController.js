const { pool } = require('../config/db');

// Mengambil seluruh pengaturan profil dan kontak website dalam format key-value
async function getSiteSettings(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT setting_key, setting_value, group_name FROM site_settings'
    );

    const settings = {};
    for (const row of rows) {
      settings[row.setting_key] = row.setting_value;
    }

    return res.json({
      status: 'success',
      data: settings,
    });
  } catch (error) {
    console.error('Error pada getSiteSettings:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat pengaturan website.',
    });
  }
}

// Mengambil daftar program pelatihan yang berstatus published
async function getPublishedPrograms(req, res) {
  try {
    const { recommended } = req.query;
    let query = `
      SELECT id, title, slug, description, requirements, duration, price,
             cover_image_url, registration_type, gform_url, is_recommended,
             recommendation_order, created_at
      FROM training_programs
      WHERE status = 'published'
    `;
    const params = [];

    if (recommended === 'true') {
      query += ' AND is_recommended = TRUE';
    }

    query += ' ORDER BY is_recommended DESC, recommendation_order ASC, created_at DESC';

    const [rows] = await pool.query(query, params);

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getPublishedPrograms:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat daftar program pelatihan.',
    });
  }
}

// Mengambil detail satu program pelatihan berdasarkan slug
async function getProgramBySlug(req, res) {
  try {
    const { slug } = req.params;
    const [rows] = await pool.query(
      `SELECT id, title, slug, description, requirements, duration, price,
              cover_image_url, registration_type, gform_url, is_recommended, created_at
       FROM training_programs
       WHERE slug = ? AND status = 'published'
       LIMIT 1`,
      [slug]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Program pelatihan tidak ditemukan.',
      });
    }

    return res.json({
      status: 'success',
      data: rows[0],
    });
  } catch (error) {
    console.error('Error pada getProgramBySlug:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat detail program pelatihan.',
    });
  }
}

// Mengambil testimoni alumni yang dipublikasikan
async function getPublishedTestimonials(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT t.id, t.alumni_name, t.graduation_year, t.title, t.story,
              t.achievement, t.photo_url, p.title AS program_title
       FROM testimonials t
       LEFT JOIN training_programs p ON t.training_program_id = p.id
       WHERE t.is_published = TRUE
       ORDER BY t.display_order ASC, t.created_at DESC`
    );

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getPublishedTestimonials:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat data testimoni.',
    });
  }
}

// Mengambil berita dan artikel yang sudah terbit
async function getPublishedNews(req, res) {
  try {
    const { home_only } = req.query;
    let query = `
      SELECT id, content_type, title, slug, category, excerpt, content,
             external_url, source_name, cover_image_url, show_at_home, published_at
      FROM news_articles
      WHERE status = 'published'
    `;

    if (home_only === 'true') {
      query += ' AND show_at_home = TRUE';
    }

    query += ' ORDER BY published_at DESC, created_at DESC';

    const [rows] = await pool.query(query);

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getPublishedNews:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat berita dan artikel.',
    });
  }
}

// Mengambil statistik tahunan LPK
async function getYearlyStatistics(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, year, instructor_total, participant_total,
              applicant_total, graduate_total, is_dummy
       FROM yearly_statistics
       ORDER BY year DESC`
    );

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getYearlyStatistics:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat data statistik.',
    });
  }
}

// Menyimpan formulir pendaftaran peserta baru dari publik
async function submitRegistration(req, res) {
  try {
    const {
      training_program_id,
      full_name,
      email,
      phone,
      education_level,
      motivation,
    } = req.body;

    if (!training_program_id || !full_name || !email || !phone) {
      return res.status(400).json({
        status: 'error',
        message: 'Program pelatihan, nama lengkap, email, dan nomor WhatsApp wajib diisi.',
      });
    }

    const [programs] = await pool.query(
      `SELECT id, title, registration_type, status
       FROM training_programs
       WHERE id = ? LIMIT 1`,
      [training_program_id]
    );

    if (programs.length === 0 || programs[0].status !== 'published') {
      return res.status(404).json({
        status: 'error',
        message: 'Program pelatihan tidak valid atau belum dibuka.',
      });
    }

    if (programs[0].registration_type !== 'internal') {
      return res.status(400).json({
        status: 'error',
        message: 'Program ini menggunakan tautan pendaftaran eksternal.',
      });
    }

    await pool.query(
      `INSERT INTO registrations
       (training_program_id, full_name, email, phone, education_level, motivation)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        training_program_id,
        full_name.trim(),
        email.trim(),
        phone.trim(),
        education_level ? education_level.trim() : null,
        motivation ? motivation.trim() : null,
      ]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Pendaftaran berhasil dikirim. Tim admin akan segera menghubungi Anda.',
    });
  } catch (error) {
    console.error('Error pada submitRegistration:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan saat menyimpan pendaftaran.',
    });
  }
}

// Mengambil detail artikel/berita berdasarkan slug
async function getNewsBySlug(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, content_type, title, slug, category, excerpt, content,
              external_url, source_name, cover_image_url, published_at
       FROM news_articles
       WHERE slug = ? AND status = 'published'
       LIMIT 1`,
      [req.params.slug]
    );
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Artikel tidak ditemukan.' });
    }
    return res.json({ status: 'success', data: rows[0] });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat detail artikel.' });
  }
}

// Mengambil daftar instruktur aktif
async function getPublishedInstructors(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, full_name, position, expertise, bio, photo_url, metric_percentage
       FROM instructors
       WHERE is_active = TRUE
       ORDER BY display_order ASC, created_at DESC`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data instruktur.' });
  }
}

// Mengambil daftar galeri dokumentasi
async function getPublishedDocumentations(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, description, activity_date, thumbnail_url, drive_url
       FROM documentations
       ORDER BY display_order ASC, activity_date DESC`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat galeri dokumentasi.' });
  }
}

// Mengambil daftar mitra aktif
async function getPublishedPartners(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, logo_url, website_url
       FROM partners
       WHERE is_active = TRUE
       ORDER BY display_order ASC, created_at DESC`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data mitra.' });
  }
}

module.exports = {
  getSiteSettings,
  getPublishedPrograms,
  getProgramBySlug,
  getPublishedTestimonials,
  getPublishedNews,
  getNewsBySlug,
  getYearlyStatistics,
  getPublishedInstructors,
  getPublishedDocumentations,
  getPublishedPartners,
  submitRegistration,
};

