const { pool } = require('../config/db');

function generateSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

// ==========================================================
// 1. MANAJEMEN PENDAFTAR PELATIHAN (REGISTRATIONS)
// ==========================================================
async function getAllRegistrations(req, res) {
  try {
    const { status } = req.query;
    let query = `
      SELECT r.*, p.title AS program_title
      FROM registrations r
      LEFT JOIN training_programs p ON r.training_program_id = p.id
    `;
    const params = [];

    if (status) {
      query += ' WHERE r.status = ?';
      params.push(status);
    }

    query += ' ORDER BY r.created_at DESC';
    const [rows] = await pool.query(query, params);

    return res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error pada getAllRegistrations:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data pendaftar.' });
  }
}

async function updateRegistrationStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    const allowedStatus = ['pending', 'reviewed', 'accepted', 'rejected'];

    if (!allowedStatus.includes(status)) {
      return res.status(400).json({
        status: 'error',
        message: 'Status pendaftaran tidak valid.',
      });
    }

    const [result] = await pool.query(
      'UPDATE registrations SET status = ?, notes = ? WHERE id = ?',
      [status, notes !== undefined ? notes : null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Data pendaftar tidak ditemukan.' });
    }

    return res.json({ status: 'success', message: 'Status pendaftar berhasil diperbarui.' });
  } catch (error) {
    console.error('Error pada updateRegistrationStatus:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui status pendaftar.' });
  }
}

// ==========================================================
// 2. MANAJEMEN BERITA, ARTIKEL & TREN KARIR (NEWS_ARTICLES)
// ==========================================================
async function getAllNewsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT n.*, u.name AS author_name
       FROM news_articles n
       LEFT JOIN users u ON n.author_id = u.id
       ORDER BY n.created_at DESC`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error pada getAllNewsAdmin:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat daftar berita.' });
  }
}

async function createNews(req, res) {
  try {
    const {
      content_type,
      title,
      slug,
      category,
      excerpt,
      content,
      external_url,
      source_name,
      cover_image_url,
      status,
      show_at_home,
    } = req.body;

    if (!title) {
      return res.status(400).json({ status: 'error', message: 'Judul berita/artikel wajib diisi.' });
    }

    let finalSlug = slug ? generateSlug(slug) : generateSlug(title);
    const [existing] = await pool.query('SELECT id FROM news_articles WHERE slug = ? LIMIT 1', [finalSlug]);
    if (existing.length > 0) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    const finalStatus = status || 'draft';
    const publishedAt = finalStatus === 'published' ? new Date() : null;

    await pool.query(
      `INSERT INTO news_articles (
        id, author_id, content_type, title, slug, category, excerpt, content,
        external_url, source_name, cover_image_url, status, show_at_home, published_at
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        content_type || 'article',
        title.trim(),
        finalSlug,
        category || null,
        excerpt || null,
        content || null,
        external_url || null,
        source_name || null,
        cover_image_url || null,
        finalStatus,
        Boolean(show_at_home),
        publishedAt,
      ]
    );

    return res.status(201).json({ status: 'success', message: 'Berita/artikel berhasil ditambahkan.' });
  } catch (error) {
    console.error('Error pada createNews:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menambahkan berita/artikel.' });
  }
}

async function updateNews(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM news_articles WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Berita/artikel tidak ditemukan.' });
    }

    const cur = rows[0];
    const {
      content_type,
      title,
      slug,
      category,
      excerpt,
      content,
      external_url,
      source_name,
      cover_image_url,
      status,
      show_at_home,
    } = req.body;

    const nextStatus = status || cur.status;
    const nextPublishedAt =
      nextStatus === 'published' && !cur.published_at ? new Date() : cur.published_at;

    await pool.query(
      `UPDATE news_articles
       SET content_type = ?, title = ?, slug = ?, category = ?, excerpt = ?, content = ?,
           external_url = ?, source_name = ?, cover_image_url = ?, status = ?,
           show_at_home = ?, published_at = ?
       WHERE id = ?`,
      [
        content_type || cur.content_type,
        title ? title.trim() : cur.title,
        slug ? generateSlug(slug) : cur.slug,
        category !== undefined ? category : cur.category,
        excerpt !== undefined ? excerpt : cur.excerpt,
        content !== undefined ? content : cur.content,
        external_url !== undefined ? external_url : cur.external_url,
        source_name !== undefined ? source_name : cur.source_name,
        cover_image_url !== undefined ? cover_image_url : cur.cover_image_url,
        nextStatus,
        show_at_home !== undefined ? Boolean(show_at_home) : cur.show_at_home,
        nextPublishedAt,
        id,
      ]
    );

    return res.json({ status: 'success', message: 'Berita/artikel berhasil diperbarui.' });
  } catch (error) {
    console.error('Error pada updateNews:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui berita/artikel.' });
  }
}

async function deleteNews(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM news_articles WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Berita/artikel tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Berita/artikel berhasil dihapus.' });
  } catch (error) {
    console.error('Error pada deleteNews:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus berita/artikel.' });
  }
}

// ==========================================================
// 3. MANAJEMEN TESTIMONI ALUMNI (TESTIMONIALS)
// ==========================================================
async function getAllTestimonialsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, p.title AS program_title
       FROM testimonials t
       LEFT JOIN training_programs p ON t.training_program_id = p.id
       ORDER BY t.display_order ASC, t.created_at DESC`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error pada getAllTestimonialsAdmin:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data testimoni.' });
  }
}

async function createTestimonial(req, res) {
  try {
    const {
      training_program_id,
      alumni_name,
      graduation_year,
      title,
      story,
      achievement,
      photo_url,
      is_published,
      display_order,
    } = req.body;

    if (!alumni_name || !story) {
      return res.status(400).json({ status: 'error', message: 'Nama alumni dan cerita wajib diisi.' });
    }

    await pool.query(
      `INSERT INTO testimonials (
        id, created_by, training_program_id, alumni_name, graduation_year,
        title, story, achievement, photo_url, is_published, display_order
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        training_program_id || null,
        alumni_name.trim(),
        graduation_year ? Number(graduation_year) : null,
        title || null,
        story.trim(),
        achievement || null,
        photo_url || null,
        is_published !== undefined ? Boolean(is_published) : true,
        Number(display_order) || 0,
      ]
    );

    return res.status(201).json({ status: 'success', message: 'Testimoni alumni berhasil ditambahkan.' });
  } catch (error) {
    console.error('Error pada createTestimonial:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menambahkan testimoni.' });
  }
}

async function updateTestimonial(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM testimonials WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Testimoni tidak ditemukan.' });
    }

    const cur = rows[0];
    const {
      training_program_id,
      alumni_name,
      graduation_year,
      title,
      story,
      achievement,
      photo_url,
      is_published,
      display_order,
    } = req.body;

    await pool.query(
      `UPDATE testimonials
       SET training_program_id = ?, alumni_name = ?, graduation_year = ?, title = ?,
           story = ?, achievement = ?, photo_url = ?, is_published = ?, display_order = ?
       WHERE id = ?`,
      [
        training_program_id !== undefined ? training_program_id : cur.training_program_id,
        alumni_name ? alumni_name.trim() : cur.alumni_name,
        graduation_year !== undefined ? graduation_year : cur.graduation_year,
        title !== undefined ? title : cur.title,
        story !== undefined ? story.trim() : cur.story,
        achievement !== undefined ? achievement : cur.achievement,
        photo_url !== undefined ? photo_url : cur.photo_url,
        is_published !== undefined ? Boolean(is_published) : cur.is_published,
        display_order !== undefined ? Number(display_order) : cur.display_order,
        id,
      ]
    );

    return res.json({ status: 'success', message: 'Testimoni berhasil diperbarui.' });
  } catch (error) {
    console.error('Error pada updateTestimonial:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui testimoni.' });
  }
}

async function deleteTestimonial(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM testimonials WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Testimoni tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Testimoni berhasil dihapus.' });
  } catch (error) {
    console.error('Error pada deleteTestimonial:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus testimoni.' });
  }
}

// ==========================================================
// 4. MANAJEMEN INSTRUKTUR, GALERI, MITRA & STATISTIK TAHUNAN
// ==========================================================
async function getAllInstructorsAdmin(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM instructors ORDER BY display_order ASC, created_at DESC');
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data instruktur.' });
  }
}

async function createInstructor(req, res) {
  try {
    const { full_name, position, expertise, bio, photo_url, metric_percentage, is_active, display_order } = req.body;
    if (!full_name || !position) {
      return res.status(400).json({ status: 'error', message: 'Nama lengkap dan jabatan instruktur wajib diisi.' });
    }

    await pool.query(
      `INSERT INTO instructors (
        id, created_by, full_name, position, expertise, bio, photo_url,
        metric_percentage, is_active, display_order
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        full_name.trim(),
        position.trim(),
        expertise || null,
        bio || null,
        photo_url || null,
        metric_percentage !== undefined && metric_percentage !== '' ? Number(metric_percentage) : null,
        is_active !== undefined ? Boolean(is_active) : true,
        Number(display_order) || 0,
      ]
    );
    return res.status(201).json({ status: 'success', message: 'Data instruktur berhasil ditambahkan.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menambahkan instruktur.' });
  }
}

async function deleteInstructor(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM instructors WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Instruktur tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Instruktur berhasil dihapus.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus instruktur.' });
  }
}

async function getAllDocumentationsAdmin(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM documentations ORDER BY display_order ASC, activity_date DESC');
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat galeri dokumentasi.' });
  }
}

async function createDocumentation(req, res) {
  try {
    const { title, description, activity_date, thumbnail_url, drive_url, display_order } = req.body;
    if (!title || !thumbnail_url) {
      return res.status(400).json({ status: 'error', message: 'Judul dan URL thumbnail dokumentasi wajib diisi.' });
    }

    await pool.query(
      `INSERT INTO documentations (
        id, created_by, title, description, activity_date, thumbnail_url, drive_url, display_order
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        title.trim(),
        description || null,
        activity_date || null,
        thumbnail_url.trim(),
        drive_url || null,
        Number(display_order) || 0,
      ]
    );
    return res.status(201).json({ status: 'success', message: 'Dokumentasi kegiatan berhasil ditambahkan.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menambahkan dokumentasi.' });
  }
}

async function deleteDocumentation(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM documentations WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Dokumentasi tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Dokumentasi berhasil dihapus.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus dokumentasi.' });
  }
}

async function getAllPartnersAdmin(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM partners ORDER BY display_order ASC, created_at DESC');
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat data mitra.' });
  }
}

async function createPartner(req, res) {
  try {
    const { name, description, logo_url, website_url, is_active, display_order } = req.body;
    if (!name || !logo_url) {
      return res.status(400).json({ status: 'error', message: 'Nama mitra dan URL logo wajib diisi.' });
    }

    await pool.query(
      `INSERT INTO partners (
        id, created_by, name, description, logo_url, website_url, is_active, display_order
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        name.trim(),
        description || null,
        logo_url.trim(),
        website_url || null,
        is_active !== undefined ? Boolean(is_active) : true,
        Number(display_order) || 0,
      ]
    );
    return res.status(201).json({ status: 'success', message: 'Mitra kerja sama berhasil ditambahkan.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menambahkan mitra.' });
  }
}

async function deletePartner(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM partners WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Mitra tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Mitra berhasil dihapus.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus mitra.' });
  }
}

async function upsertYearlyStatistic(req, res) {
  try {
    const { year, instructor_total, participant_total, applicant_total, graduate_total, is_dummy } = req.body;
    if (!year) {
      return res.status(400).json({ status: 'error', message: 'Tahun statistik wajib diisi.' });
    }

    await pool.query(
      `INSERT INTO yearly_statistics (
        id, updated_by, year, instructor_total, participant_total, applicant_total, graduate_total, is_dummy
      ) VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        updated_by = VALUES(updated_by),
        instructor_total = VALUES(instructor_total),
        participant_total = VALUES(participant_total),
        applicant_total = VALUES(applicant_total),
        graduate_total = VALUES(graduate_total),
        is_dummy = VALUES(is_dummy)`,
      [
        req.user.id,
        Number(year),
        Number(instructor_total) || 0,
        Number(participant_total) || 0,
        Number(applicant_total) || 0,
        Number(graduate_total) || 0,
        Boolean(is_dummy),
      ]
    );

    return res.json({ status: 'success', message: 'Statistik tahunan berhasil disimpan.' });
  } catch (error) {
    console.error('Error pada upsertYearlyStatistic:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal menyimpan statistik tahunan.' });
  }
}

// ==========================================================
// 5. PEMANTAUAN RIWAYAT CHATBOT SIKA (CHAT_SESSIONS)
// ==========================================================
async function getChatSessionsAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      `SELECT s.id, s.visitor_key, s.started_at, s.created_at,
              COUNT(m.id) AS total_messages
       FROM chat_sessions s
       LEFT JOIN chat_messages m ON s.id = m.chat_session_id
       GROUP BY s.id
       ORDER BY s.created_at DESC
       LIMIT 100`
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    console.error('Error pada getChatSessionsAdmin:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat sesi chat SIKA.' });
  }
}

async function getChatSessionDetailAdmin(req, res) {
  try {
    const { sessionId } = req.params;
    const [messages] = await pool.query(
      `SELECT id, sender_type, message_text, action, intent_category, ai_model, sent_at
       FROM chat_messages
       WHERE chat_session_id = ?
       ORDER BY sent_at ASC`,
      [sessionId]
    );
    return res.json({ status: 'success', data: messages });
  } catch (error) {
    console.error('Error pada getChatSessionDetailAdmin:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memuat detail percakapan.' });
  }
}

const bcrypt = require('bcryptjs');

// Update Instruktur
async function updateInstructor(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM instructors WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Instruktur tidak ditemukan.' });
    }
    const cur = rows[0];
    const { full_name, position, expertise, bio, photo_url, metric_percentage, is_active, display_order } = req.body;

    await pool.query(
      `UPDATE instructors
       SET full_name = ?, position = ?, expertise = ?, bio = ?, photo_url = ?,
           metric_percentage = ?, is_active = ?, display_order = ?
       WHERE id = ?`,
      [
        full_name ? full_name.trim() : cur.full_name,
        position ? position.trim() : cur.position,
        expertise !== undefined ? expertise : cur.expertise,
        bio !== undefined ? bio : cur.bio,
        photo_url !== undefined ? photo_url : cur.photo_url,
        metric_percentage !== undefined ? metric_percentage : cur.metric_percentage,
        is_active !== undefined ? Boolean(is_active) : cur.is_active,
        display_order !== undefined ? Number(display_order) : cur.display_order,
        id,
      ]
    );
    return res.json({ status: 'success', message: 'Data instruktur berhasil diperbarui.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui data instruktur.' });
  }
}

// Update Galeri Dokumentasi
async function updateDocumentation(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM documentations WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Dokumentasi tidak ditemukan.' });
    }
    const cur = rows[0];
    const { title, description, activity_date, thumbnail_url, drive_url, display_order } = req.body;

    await pool.query(
      `UPDATE documentations
       SET title = ?, description = ?, activity_date = ?, thumbnail_url = ?, drive_url = ?, display_order = ?
       WHERE id = ?`,
      [
        title ? title.trim() : cur.title,
        description !== undefined ? description : cur.description,
        activity_date !== undefined ? activity_date : cur.activity_date,
        thumbnail_url ? thumbnail_url.trim() : cur.thumbnail_url,
        drive_url !== undefined ? drive_url : cur.drive_url,
        display_order !== undefined ? Number(display_order) : cur.display_order,
        id,
      ]
    );
    return res.json({ status: 'success', message: 'Dokumentasi berhasil diperbarui.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui dokumentasi.' });
  }
}

// Update Mitra Kerja Sama
async function updatePartner(req, res) {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM partners WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Mitra tidak ditemukan.' });
    }
    const cur = rows[0];
    const { name, description, logo_url, website_url, is_active, display_order } = req.body;

    await pool.query(
      `UPDATE partners
       SET name = ?, description = ?, logo_url = ?, website_url = ?, is_active = ?, display_order = ?
       WHERE id = ?`,
      [
        name ? name.trim() : cur.name,
        description !== undefined ? description : cur.description,
        logo_url ? logo_url.trim() : cur.logo_url,
        website_url !== undefined ? website_url : cur.website_url,
        is_active !== undefined ? Boolean(is_active) : cur.is_active,
        display_order !== undefined ? Number(display_order) : cur.display_order,
        id,
      ]
    );
    return res.json({ status: 'success', message: 'Data mitra berhasil diperbarui.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui data mitra.' });
  }
}

// Ambil & Hapus Statistik Tahunan
async function getAllStatisticsAdmin(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM yearly_statistics ORDER BY year DESC');
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat statistik tahunan.' });
  }
}

async function deleteYearlyStatistic(req, res) {
  try {
    const [result] = await pool.query('DELETE FROM yearly_statistics WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ status: 'error', message: 'Data statistik tidak ditemukan.' });
    }
    return res.json({ status: 'success', message: 'Statistik tahunan berhasil dihapus.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal menghapus statistik tahunan.' });
  }
}

// Manajemen Akun Admin (Khusus super_admin)
async function getAllUsersAdmin(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users ORDER BY created_at DESC'
    );
    return res.json({ status: 'success', data: rows });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal memuat daftar akun admin.' });
  }
}

async function createUserAdmin(req, res) {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ status: 'error', message: 'Hanya super admin yang dapat menambah akun.' });
    }
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ status: 'error', message: 'Nama, email, dan kata sandi wajib diisi.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    await pool.query(
      'INSERT INTO users (id, name, email, password_hash, role, is_active) VALUES (UUID(), ?, ?, ?, ?, TRUE)',
      [name.trim(), email.trim(), passwordHash, role === 'super_admin' ? 'super_admin' : 'admin']
    );
    return res.status(201).json({ status: 'success', message: 'Akun admin baru berhasil dibuat.' });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ status: 'error', message: 'Email sudah terdaftar.' });
    }
    return res.status(500).json({ status: 'error', message: 'Gagal membuat akun admin.' });
  }
}

async function toggleUserActiveAdmin(req, res) {
  try {
    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ status: 'error', message: 'Akses ditolak.' });
    }
    const { id } = req.params;
    if (id === req.user.id) {
      return res.status(400).json({ status: 'error', message: 'Tidak dapat menonaktifkan akun sendiri.' });
    }
    await pool.query('UPDATE users SET is_active = NOT is_active WHERE id = ?', [id]);
    return res.json({ status: 'success', message: 'Status aktif akun admin berhasil diubah.' });
  } catch (error) {
    return res.status(500).json({ status: 'error', message: 'Gagal mengubah status akun admin.' });
  }
}

module.exports = {
  getAllRegistrations,
  updateRegistrationStatus,
  getAllNewsAdmin,
  createNews,
  updateNews,
  deleteNews,
  getAllTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  getAllInstructorsAdmin,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getAllDocumentationsAdmin,
  createDocumentation,
  updateDocumentation,
  deleteDocumentation,
  getAllPartnersAdmin,
  createPartner,
  updatePartner,
  deletePartner,
  getAllStatisticsAdmin,
  upsertYearlyStatistic,
  deleteYearlyStatistic,
  getChatSessionsAdmin,
  getChatSessionDetailAdmin,
  getAllUsersAdmin,
  createUserAdmin,
  toggleUserActiveAdmin,
};