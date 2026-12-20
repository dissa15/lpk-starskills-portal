const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const SESSION_INVALID = {
  status: 'error',
  message: 'Token tidak valid atau sudah kedaluwarsa.',
};

// Middleware untuk memverifikasi token JWT pada rute khusus admin.
// Selain token, status akun dicek ulang di database pada setiap permintaan:
// akun yang dinonaktifkan/dihapus langsung kehilangan akses walau tokennya belum kedaluwarsa.
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: 'error',
      message: 'Akses ditolak. Token autentikasi tidak ditemukan.',
    });
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json(SESSION_INVALID);
  }

  try {
    const [rows] = await pool.query(
      'SELECT id, email, role, is_active, session_version FROM users WHERE id = ? LIMIT 1',
      [decoded.id]
    );
    const user = rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({
        status: 'error',
        message: 'Akun admin tidak aktif atau sudah dihapus. Silakan masuk kembali.',
      });
    }
    // Versi sesi berbeda = token sudah dicabut (admin keluar, ganti kata sandi, atau dinonaktifkan)
    if (decoded.sv !== user.session_version) {
      return res.status(401).json({
        status: 'error',
        message: 'Sesi login sudah berakhir. Silakan masuk kembali.',
      });
    }
    // Data terbaru dari database (bukan dari isi token)
    req.user = { id: user.id, email: user.email, role: user.role };
    return next();
  } catch (error) {
    console.error('Error pada verifyToken:', error);
    return res.status(503).json({
      status: 'error',
      message: 'Layanan sedang tidak dapat memeriksa sesi. Coba lagi sebentar.',
    });
  }
}

module.exports = { verifyToken };
