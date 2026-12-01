require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { testConnection } = require('./src/config/db');
const authRoutes = require('./src/routes/authRoutes');
const publicRoutes = require('./src/routes/publicRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const chatRoutes = require('./src/routes/chatRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware global
app.use(cors());
app.use(express.json());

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