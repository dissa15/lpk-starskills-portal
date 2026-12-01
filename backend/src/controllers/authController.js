const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

// Endpoint login admin CMS (POST /api/v1/auth/login)
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email dan kata sandi wajib diisi.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ? LIMIT 1',
      [email.trim()]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        status: 'error',
        message: 'Email atau kata sandi salah.',
      });
    }

    const user = rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        status: 'error',
        message: 'Akun admin ini sedang dinonaktifkan.',
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Email atau kata sandi salah.',
      });
    }

    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    });

    return res.json({
      status: 'success',
      message: 'Login berhasil.',
      data: {
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    console.error('Error pada authController.login:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan pada server saat proses login.',
    });
  }
}

// Endpoint mengambil profil admin yang sedang login (GET /api/v1/auth/me)
async function getMe(req, res) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        status: 'error',
        message: 'Data pengguna tidak ditemukan.',
      });
    }

    return res.json({
      status: 'success',
      data: rows[0],
    });
  } catch (error) {
    console.error('Error pada authController.getMe:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat profil pengguna.',
    });
  }
}

module.exports = { login, getMe };