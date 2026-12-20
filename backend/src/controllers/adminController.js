const { pool } = require('../config/db');
const { validateSettingValue } = require('../utils/settingsValidation');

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

function parseOpenStatus(value, fallback = 1) {
  if (value === undefined) return fallback ? 1 : 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (typeof value === 'number') return value !== 0 ? 1 : 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (['false', '0', 'off', 'no', 'closed'].includes(normalized)) return 0;
    if (['true', '1', 'on', 'yes', 'open'].includes(normalized)) return 1;
  }
  return fallback ? 1 : 0;
}

// Tautan pendaftaran (Google Form) wajib diisi saat pendaftaran dibuka; bila diisi harus https.
// Pendaftaran resmi LPK memakai Google Form — website tidak menyimpan data pendaftar.
function registrationLinkError(link, isOpen) {
  const value = String(link || '').trim();
  if (!value) return isOpen ? 'Tautan pendaftaran wajib diisi jika pendaftaran program dibuka.' : null;
  if (!/^https:\/\/[^\s]+$/i.test(value)) return 'Tautan pendaftaran harus diawali https:// (contoh: https://forms.gle/...).';
  return null;
}

// Ringkasan jumlah data untuk kartu statistik di Dashboard Admin
async function getDashboardSummary(req, res) {
  try {
    const [[programs]] = await pool.query('SELECT COUNT(*) AS total FROM training_programs');
    const [[testimonials]] = await pool.query('SELECT COUNT(*) AS total FROM testimonials');
    const [[news]] = await pool.query('SELECT COUNT(*) AS total FROM news_articles');

    return res.json({
      status: 'success',
      data: {
        total_programs: programs.total,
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
      is_open,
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

    const openStatus = parseOpenStatus(is_open, 1);
    const finalLink = typeof gform_url === 'string' ? gform_url.trim() : '';
    const linkError = registrationLinkError(finalLink, openStatus === 1);
    if (linkError) {
      return res.status(400).json({ status: 'error', message: linkError });
    }

    await pool.query(
      `INSERT INTO training_programs (
        id, created_by, title, slug, description, requirements, duration,
        price, cover_image_url, registration_type, gform_url,
        is_open, is_recommended, recommendation_order, status
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        finalSlug,
        description.trim(),
        requirements ? requirements.trim() : null,
        duration ? duration.trim() : null,
        price !== undefined && price !== '' ? Number(price) : 0,
        cover_image_url || null,
        'gform',
        finalLink || null,
        openStatus,
        Boolean(is_recommended) ? 1 : 0,
        Number(recommendation_order) || 0,
        status || 'published',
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
      is_open,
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
    const updatedIsOpen = parseOpenStatus(is_open, current.is_open ? 1 : 0);
    const finalLink =
      gform_url !== undefined ? String(gform_url || '').trim() : String(current.gform_url || '').trim();
    const linkError = registrationLinkError(finalLink, updatedIsOpen === 1);
    if (linkError) {
      return res.status(400).json({ status: 'error', message: linkError });
    }

    const [result] = await pool.query(
      `UPDATE training_programs
       SET title = ?, slug = ?, description = ?, requirements = ?, duration = ?,
           price = ?, cover_image_url = ?, registration_type = ?, gform_url = ?,
           is_open = ?, is_recommended = ?, recommendation_order = ?, status = ?
       WHERE id = ?`,
      [
        updatedTitle,
        updatedSlug,
        description !== undefined ? description.trim() : current.description,
        requirements !== undefined ? requirements : current.requirements,
        duration !== undefined ? duration : current.duration,
        price !== undefined && price !== '' ? Number(price) : current.price,
        cover_image_url !== undefined ? cover_image_url : current.cover_image_url,
        'gform',
        finalLink || null,
        updatedIsOpen,
        is_recommended !== undefined ? (Boolean(is_recommended) ? 1 : 0) : current.is_recommended,
        recommendation_order !== undefined ? Number(recommendation_order) : current.recommendation_order,
        status || current.status,
        id,
      ]
    );

    return res.json({
      status: 'success',
      message: 'Program pelatihan berhasil diperbarui.',
      data: {
        id,
        affectedRows: result.affectedRows,
        is_open: Boolean(updatedIsOpen),
      },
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
    const invalidKey = entries.find(([key]) => !/^[a-z0-9_]{1,100}$/.test(key));
    if (invalidKey) {
      return res.status(400).json({
        status: 'error',
        message: `Kunci pengaturan tidak valid: ${invalidKey[0]}`,
      });
    }

    // Pengaturan yang tampil di website publik divalidasi sebelum disimpan (utils/settingsValidation)
    for (let i = 0; i < entries.length; i += 1) {
      const [key, raw] = entries[i];
      const checked = validateSettingValue(key, raw);
      if (checked.error) {
        return res.status(400).json({ status: 'error', message: checked.error });
      }
      entries[i] = [key, checked.value];
    }

    // Upsert: kunci yang belum ada (mis. home_statistik) dibuat, yang sudah ada diperbarui
    for (const [key, value] of entries) {
      const groupName = /^(home_|hero_)/.test(key) ? 'home' : 'general';
      await pool.query(
        `INSERT INTO site_settings (setting_key, setting_value, group_name, updated_by)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
        [key, String(value), groupName, req.user.id]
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
