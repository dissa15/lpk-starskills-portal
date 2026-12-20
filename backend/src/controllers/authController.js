const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { recordLoginFailure, resetLoginFailures } = require('../middlewares/loginRateLimit');

// Hash pembanding saat email tidak terdaftar: waktu respons tetap sama, sehingga
// orang tidak bisa menebak email mana yang terdaftar dari lamanya respons.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-tidak-dipakai', 10);
const INVALID_LOGIN = { status: 'error', message: 'Email atau kata sandi salah.' };

// Endpoint login admin CMS (POST /api/v1/auth/login)
async function login(req, res) {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
      return res.status(400).json({
        status: 'error',
        message: 'Email dan kata sandi wajib diisi.',
      });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, role, is_active, session_version FROM users WHERE email = ? LIMIT 1',
      [email.trim()]
    );

    const user = rows[0];
    // Kata sandi selalu dicek lebih dulu (juga saat email tidak terdaftar, memakai hash pembanding)
    const isPasswordMatch = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);
    if (!user || !isPasswordMatch) {
      recordLoginFailure(req, email);
      return res.status(401).json(INVALID_LOGIN);
    }

    // Status akun baru diberitahukan setelah kata sandi terbukti benar
    if (!user.is_active) {
      return res.status(403).json({
        status: 'error',
        message: 'Akun admin ini sedang dinonaktifkan.',
      });
    }

    resetLoginFailures(req, email);

    // sv = versi sesi; token ditolak bila versi di database sudah dinaikkan (logout, ganti sandi, nonaktif)
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role,
      sv: user.session_version,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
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

    let newToken = null;
    if (newPassword) {
      // Ganti kata sandi: naikkan versi sesi → semua token lama akun ini (di perangkat lain) ditolak.
      // Perangkat yang sedang dipakai mendapat token baru agar tidak ikut keluar.
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await pool.query(
        'UPDATE users SET name = ?, email = ?, password_hash = ?, session_version = session_version + 1 WHERE id = ?',
        [name, email, passwordHash, req.user.id]
      );
      const [[fresh]] = await pool.query('SELECT id, email, role, session_version FROM users WHERE id = ? LIMIT 1', [req.user.id]);
      newToken = jwt.sign(
        { id: fresh.id, email: fresh.email, role: fresh.role, sv: fresh.session_version },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
      );
    } else {
      await pool.query('UPDATE users SET name = ?, email = ? WHERE id = ?', [name, email, req.user.id]);
    }

    const [updated] = await pool.query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    return res.json({
      status: 'success',
      message: 'Akun admin berhasil diperbarui.',
      data: updated[0],
      ...(newToken ? { token: newToken } : {}),
    });
  } catch (error) {
    console.error('Error pada authController.updateMe:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memperbarui akun admin.' });
  }
}

// Keluar (POST /api/v1/auth/logout): naikkan versi sesi agar token ini & token lain akun ini tidak berlaku
async function logout(req, res) {
  try {
    await pool.query('UPDATE users SET session_version = session_version + 1 WHERE id = ?', [req.user.id]);
    return res.json({ status: 'success', message: 'Berhasil keluar.' });
  } catch (error) {
    console.error('Error pada authController.logout:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal memproses keluar.' });
  }
}

module.exports = { login, getMe, updateMe, logout };