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

// Endpoint memperbarui akun admin yang sedang login (PUT /api/v1/auth/me)
// Wajib kata sandi saat ini; kata sandi baru opsional (min. 8 karakter)
async function updateMe(req, res) {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const currentPassword = String(req.body.current_password || '');
    const newPassword = String(req.body.new_password || '');

    if (!name || name.length > 150) {
      return res.status(400).json({ status: 'error', message: 'Nama wajib diisi (maks. 150 karakter).' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
      return res.status(400).json({ status: 'error', message: 'Format email tidak valid.' });
    }
    if (!currentPassword) {
      return res.status(400).json({ status: 'error', message: 'Masukkan kata sandi saat ini untuk menyimpan perubahan.' });
    }
    if (newPassword && newPassword.length < 8) {
      return res.status(400).json({ status: 'error', message: 'Kata sandi baru minimal 8 karakter.' });
    }

    const [rows] = await pool.query('SELECT id, password_hash FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    if (rows.length === 0) {
      return res.status(404).json({ status: 'error', message: 'Data pengguna tidak ditemukan.' });
    }
    const isPasswordMatch = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!isPasswordMatch) {
      // 400 (bukan 401) agar interceptor frontend tidak menganggap sesi kedaluwarsa
      return res.status(400).json({ status: 'error', message: 'Kata sandi saat ini salah.' });
    }

    const [dupes] = await pool.query('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1', [email, req.user.id]);
    if (dupes.length > 0) {
      return res.status(409).json({ status: 'error', message: 'Email sudah dipakai akun lain.' });
    }

    if (newPassword) {
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?', [name, email, passwordHash, req.user.id]);
    } else {
      await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]);
    }

    const [updated] = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    return res.json({ status: 'success', message: 'Akun admin berhasil diperbarui.', data: updated[0] });
  } catch (error) {
    console.error('Error pada authController.updateMe:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui akun admin.' });
  }
}

module.exports = { login, getMe, updateMe };