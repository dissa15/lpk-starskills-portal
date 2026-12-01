const { pool } = require('../config/db');

// Helper untuk membuat slug URL otomatis dari judul
function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// Ringkasan jumlah data untuk kartu statistik di Dashboard Admin
async function getDashboardSummary(req, res) {
  try {
    const [[programs]] = await pool.query('SELECT COUNT(*) AS total FROM training_programs');
    const [[registrations]] = await pool.query('SELECT COUNT(*) AS total FROM registrations');
    const [[testimonials]] = await pool.query('SELECT COUNT(*) AS total FROM testimonials');
    const [[news]] = await pool.query('SELECT COUNT(*) AS total FROM news_articles');

    return res.json({
      status: 'success',
      data: {
        total_programs: programs.total,
        total_registrations: registrations.total,
        total_testimonials: testimonials.total,
        total_news: news.total,
      },
    });
  } catch (error) {
    console.error('Error pada getDashboardSummary:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat ringkasan dashboard admin.',
    });
  }
}

// Mengambil semua program pelatihan (termasuk draft & archived) untuk tabel CMS
async function getAllProgramsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, u.name AS created_by_name
       FROM training_programs p
       LEFT JOIN users u ON p.created_by = u.id
       ORDER BY p.created_at DESC`
    );

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getAllProgramsAdmin:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat data program pelatihan.',
    });
  }
}

// Menambah program pelatihan baru
async function createProgram(req, res) {
  try {
    const {
      title,
      slug,
      description,
      requirements,
      duration,
      price,
      cover_image_url,
      registration_type,
      gform_url,
      is_recommended,
      recommendation_order,
      status,
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({
        status: 'error',
        message: 'Judul dan deskripsi program wajib diisi.',
      });
    }

    let finalSlug = slug ? generateSlug(slug) : generateSlug(title);
    const [existingSlug] = await pool.query(
      'SELECT id FROM training_programs WHERE slug = ? LIMIT 1',
      [finalSlug]
    );
    if (existingSlug.length > 0) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    await pool.query(
      `INSERT INTO training_programs (
        id, created_by, title, slug, description, requirements, duration,
        price, cover_image_url, registration_type, gform_url,
        is_recommended, recommendation_order, status
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        finalSlug,
        description.trim(),
        requirements ? requirements.trim() : null,
        duration ? duration.trim() : null,
        price !== undefined && price !== '' ? Number(price) : 0,
        cover_image_url || null,
        registration_type || 'internal',
        gform_url || null,
        Boolean(is_recommended),
        Number(recommendation_order) || 0,
        status || 'draft',
      ]
    );

    return res.status(201).json({
      status: 'success',
      message: 'Program pelatihan berhasil ditambahkan.',
    });
  } catch (error) {
    console.error('Error pada createProgram:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menambahkan program pelatihan.',
    });
  }
}

// Memperbarui program pelatihan berdasarkan ID
async function updateProgram(req, res) {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      description,
      requirements,
      duration,
      price,
      cover_image_url,
      registration_type,
      gform_url,
      is_recommended,
      recommendation_order,
      status,
    } = req.body;

    const [existing] = await pool.query(
      'SELECT * FROM training_programs WHERE id = ? LIMIT 1',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Program pelatihan tidak ditemukan.',
      });
    }

    const current = existing[0];
    const updatedTitle = title ? title.trim() : current.title;
    const updatedSlug = slug ? generateSlug(slug) : current.slug;

    await pool.query(
      `UPDATE training_programs
       SET title = ?, slug = ?, description = ?, requirements = ?, duration = ?,
           price = ?, cover_image_url = ?, registration_type = ?, gform_url = ?,
           is_recommended = ?, recommendation_order = ?, status = ?
       WHERE id = ?`,
      [
        updatedTitle,
        updatedSlug,
        description !== undefined ? description.trim() : current.description,
        requirements !== undefined ? requirements : current.requirements,
        duration !== undefined ? duration : current.duration,
        price !== undefined && price !== '' ? Number(price) : current.price,
        cover_image_url !== undefined ? cover_image_url : current.cover_image_url,
        registration_type || current.registration_type,
        gform_url !== undefined ? gform_url : current.gform_url,
        is_recommended !== undefined ? Boolean(is_recommended) : current.is_recommended,
        recommendation_order !== undefined ? Number(recommendation_order) : current.recommendation_order,
        status || current.status,
        id,
      ]
    );

    return res.json({
      status: 'success',
      message: 'Program pelatihan berhasil diperbarui.',
    });
  } catch (error) {
    console.error('Error pada updateProgram:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memperbarui program pelatihan.',
    });
  }
}

// Menghapus program pelatihan berdasarkan ID
async function deleteProgram(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM training_programs WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Program pelatihan tidak ditemukan.',
      });
    }

    return res.json({
      status: 'success',
      message: 'Program pelatihan berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error pada deleteProgram:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menghapus program pelatihan.',
    });
  }
}

// Mengambil daftar pengaturan website untuk form CMS
async function getSettingsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT setting_key, setting_value, group_name FROM site_settings ORDER BY group_name ASC'
    );

    return res.json({
      status: 'success',
      data: rows,
    });
  } catch (error) {
    console.error('Error pada getSettingsAdmin:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat pengaturan website.',
    });
  }
}

// Memperbarui beberapa pengaturan website sekaligus (misal nomor WA, alamat, hero)
async function updateSettingsAdmin(req, res) {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({
        status: 'error',
        message: 'Format data pengaturan tidak valid.',
      });
    }

    const entries = Object.entries(settings);
    for (const [key, value] of entries) {
      await pool.query(
        `UPDATE site_settings
         SET setting_value = ?, updated_by = ?
         WHERE setting_key = ?`,
        [String(value), req.user.id, key]
      );
    }

    return res.json({
      status: 'success',
      message: 'Pengaturan website berhasil disimpan.',
    });
  } catch (error) {
    console.error('Error pada updateSettingsAdmin:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal menyimpan pengaturan website.',
    });
  }
}

module.exports = {
  getDashboardSummary,
  getAllProgramsAdmin,
  createProgram,
  updateProgram,
  deleteProgram,
  getSettingsAdmin,
  updateSettingsAdmin,
};