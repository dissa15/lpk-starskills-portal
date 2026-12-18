const { pool } = require('../config/db');

const getAllPrograms = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, slug, description, requirements, duration, price,
              cover_image_url, registration_type, gform_url, is_open,
              is_recommended, recommendation_order, status, created_at
       FROM training_programs
       WHERE status = 'published'
       ORDER BY is_recommended DESC, recommendation_order ASC, created_at DESC
       LIMIT 6`
    );
    res.status(200).json({ status: 'success', data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ status: 'error', message: 'Gagal mengambil data' });
  }
};

module.exports = { getAllPrograms };