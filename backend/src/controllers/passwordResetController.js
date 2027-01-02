const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { resetLoginFailures } = require('../middlewares/loginRateLimit');
const { isMailConfigured, sendMail } = require('../utils/mailer');

const TOKEN_MINUTES = 30;
const LINK_INVALID = {
  status: 'error',
  code: 'RESET_LINK_INVALID',
  message: 'Link reset tidak berlaku atau sudah kedaluwarsa. Silakan minta link baru.',
};

// Batas email per akun: jeda 2 menit & maks. 5 per jam, agar kotak masuk admin tidak bisa dibanjiri
const MAIL_GAP_MS = 2 * 60 * 1000;
const MAIL_WINDOW_MS = 60 * 60 * 1000;
const MAIL_MAX = 5;
const sentAt = new Map(); // user.id -> waktu pengiriman dalam 1 jam terakhir

function takeMailSlot(userId) {
  const now = Date.now();
  const recent = (sentAt.get(userId) || []).filter((at) => now - at < MAIL_WINDOW_MS);
  if (recent.length >= MAIL_MAX || (recent.length && now - recent.at(-1) < MAIL_GAP_MS)) return false;
  sentAt.set(userId, [...recent, now]);
  return true;
}

/**
 * Kunci tanda tangan link memuat hash kata sandi & email saat ini. Begitu salah satunya berubah,
 * semua link lama hangus: link hanya bisa dipakai sekali tanpa perlu tabel tambahan.
 * Kuncinya juga berbeda dari token login, jadi link reset tidak bisa dipakai sebagai sesi.
 */
const resetKey = (user) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET).update(`reset:${user.email}:${user.password_hash}`).digest('hex');

const frontendUrl = () => String(process.env.FRONTEND_URL || '').trim().replace(/\/+$/, '');
const isLocalFrontend = () => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(frontendUrl());

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function buildEmail(name, link) {
  const text = [
    `Halo ${name},`,
    '',
    'Ada permintaan untuk mengatur ulang kata sandi Panel Admin LPK Star Skills Innovations.',
    `Buka link ini untuk membuat kata sandi baru (berlaku ${TOKEN_MINUTES} menit, sekali pakai):`,
    '',
    link,
    '',
    'Jika Anda tidak merasa memintanya, abaikan email ini. Kata sandi Anda tidak berubah.',
  ].join('\n');
  const html = `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1b130d;line-height:1.6">
  <h2 style="margin:0 0 16px;font-size:20px">Atur ulang kata sandi</h2>
  <p>Halo ${escapeHtml(name)},</p>
  <p>Ada permintaan untuk mengatur ulang kata sandi Panel Admin LPK Star Skills Innovations.</p>
  <p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 28px;border-radius:999px;background:#845a24;color:#ffffff;font-weight:bold;text-decoration:none">Buat kata sandi baru</a></p>
  <p style="font-size:14px">Link berlaku ${TOKEN_MINUTES} menit dan hanya bisa dipakai sekali.</p>
  <p style="font-size:14px;color:#6e6256">Jika Anda tidak merasa memintanya, abaikan email ini. Kata sandi Anda tidak berubah.</p>
</div>`;
  return { subject: 'Atur ulang kata sandi Panel Admin', text, html };
}

async function sendResetLink(email) {
  const [rows] = await pool.query(
    'SELECT id, name, email, password_hash, is_active FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  const user = rows[0];
  if (!user || !user.is_active || !takeMailSlot(user.id)) return;

  const token = jwt.sign({ id: user.id }, resetKey(user), { expiresIn: `${TOKEN_MINUTES}m` });
  // Token di belakang "#": tidak pernah dikirim browser ke server, jadi tidak tercatat di log hosting
  const link = `${frontendUrl()}/admin/reset-password#token=${token}`;

  if (isMailConfigured()) await sendMail({ to: user.email, ...buildEmail(user.name, link) });
  else console.log(`[LOKAL] SMTP belum diisi, link reset kata sandi:\n${link}`);
}

// Minta link reset (POST /api/v1/auth/forgot-password)
function forgotPassword(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
    return res.status(400).json({ status: 'error', message: 'Format email tidak valid.' });
  }
  // Tanpa SMTP hanya boleh jalan di laptop (link dicetak ke log), tidak pernah di server online
  if (!frontendUrl() || (!isMailConfigured() && !isLocalFrontend())) {
    console.error('Lupa kata sandi belum aktif: isi FRONTEND_URL dan SMTP_* di .env.');
    return res.status(503).json({
      status: 'error',
      message: 'Pengiriman email belum diaktifkan. Hubungi pengelola website.',
    });
  }

  // Dijawab sebelum email dicari & dikirim: isi dan lama respons sama untuk email terdaftar maupun
  // tidak, sehingga orang lain tidak bisa menebak email admin
  res.json({
    status: 'success',
    message: 'Jika email itu terdaftar, link untuk membuat kata sandi baru sudah dikirim.',
  });
  return sendResetLink(email).catch((error) => {
    console.error('Gagal mengirim email reset kata sandi:', error.message);
  });
}

// Simpan kata sandi baru (POST /api/v1/auth/reset-password)
async function resetPassword(req, res) {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token : '';
    const newPassword = typeof req.body?.new_password === 'string' ? req.body.new_password : '';
    if (newPassword.length < 8) {
      return res.status(400).json({ status: 'error', message: 'Kata sandi baru minimal 8 karakter.' });
    }

    // Isi token dibaca dulu untuk tahu akunnya; keasliannya diperiksa setelah kunci akun itu didapat
    const userId = jwt.decode(token)?.id;
    if (typeof userId !== 'string') return res.status(400).json(LINK_INVALID);
    const [rows] = await pool.query(
      'SELECT id, email, password_hash, is_active FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    const user = rows[0];
    if (!user || !user.is_active) return res.status(400).json(LINK_INVALID);
    try {
      jwt.verify(token, resetKey(user), { algorithms: ['HS256'] });
    } catch {
      return res.status(400).json(LINK_INVALID);
    }

    // Syarat password_hash lama: bila link dikirim dua kali bersamaan, hanya satu yang berhasil.
    // Versi sesi dinaikkan agar semua perangkat yang masih masuk ikut keluar.
    const [result] = await pool.query(
      'UPDATE users SET password_hash = ?, session_version = session_version + 1 WHERE id = ? AND password_hash = ?',
      [await bcrypt.hash(newPassword, 10), user.id, user.password_hash]
    );
    if (!result.affectedRows) return res.status(400).json(LINK_INVALID);

    resetLoginFailures(req, user.email);
    return res.json({ status: 'success', message: 'Kata sandi berhasil diganti. Silakan masuk.' });
  } catch (error) {
    console.error('Error pada passwordResetController.resetPassword:', error);
    return res.status(500).json({ status: 'error', message: 'Gagal mengganti kata sandi. Coba lagi.' });
  }
}

module.exports = { forgotPassword, resetPassword };
