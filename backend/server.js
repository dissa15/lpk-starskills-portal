require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const publicRoutes = require('./src/routes/publicRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const chatRoutes = require('./src/routes/chatRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Jangan umumkan teknologi server
app.disable('x-powered-by');
// Hosting memakai satu proxy di depan aplikasi: baca IP pengunjung asli untuk pembatas percobaan
app.set('trust proxy', 1);

// Header keamanan standar untuk setiap respons
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff', // browser tidak boleh menebak jenis file
    'X-Frame-Options': 'DENY', // tidak boleh dimuat di dalam frame situs lain
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // API hanya mengirim JSON & gambar, jadi tidak perlu memuat skrip/gaya apa pun
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  });
  next();
});

// Middleware global
// CORS_ORIGIN = daftar alamat website yang boleh memakai API (pisahkan dengan koma). Kosong = semua,
// hanya untuk pengembangan di laptop.
const allowedOrigins = (process.env.CORS_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean);
app.use(cors(allowedOrigins.length ? { origin: allowedOrigins, credentials: true } : undefined));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Rute API v1
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/chat', chatRoutes);

// Endpoint cek status server
app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'API LPK Star Skills Portal aktif. Gunakan endpoint /api/v1.',
  });
});

app.get('/api/v1/status', (req, res) => {
  res.json({
    status: 'success',
    message: 'API LPK Star Skills Portal aktif.',
  });
});

// Handler 404 untuk endpoint yang tidak terdaftar
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Handler error global (termasuk error upload Multer & JSON tidak valid)
app.use((err, req, res, next) => {
  console.error('Server Error:', err.message);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      status: 'error',
      message: 'Ukuran gambar maksimal 5MB.',
    });
  }
  const status = err.status || err.statusCode || 500;
  // Detail error tak terduga hanya dicatat di server, tidak dikirim ke pengguna
  return res.status(status).json({
    status: 'error',
    message: status < 500 && err.message ? err.message : 'Terjadi kesalahan internal pada server.',
  });
});

// Jalankan server setelah memastikan koneksi database berhasil
async function startServer() {
  try {
    await testConnection();
    app.listen(PORT, () => {
      console.log(`Server Back-End berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Gagal terhubung ke database MySQL:', error.message);
    process.exit(1);
  }
}

startServer();