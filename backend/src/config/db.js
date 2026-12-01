const mysql = require('mysql2/promise');

// Konfigurasi connection pool MySQL sesuai variabel di .env
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'lpk_starskills_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Fungsi untuk memastikan koneksi database siap saat server menyala
async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log('Koneksi database MySQL (lpk_starskills_db) berhasil.');
  } finally {
    connection.release();
  }
}

module.exports = { pool, testConnection };