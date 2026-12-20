const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Pastikan folder backend/uploads tersedia otomatis
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanName = path
      .basename(file.originalname, ext)
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .slice(0, 30);
    cb(null, `${Date.now()}-${cleanName}${ext}`);
  },
});

// Jenis file (dari browser) DAN ekstensi nama file harus gambar: file .html/.svg/.js yang
// mengaku "gambar" ditolak, sehingga tidak bisa disajikan sebagai halaman dari server.
const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ALLOWED_MIME.includes(file.mimetype) && ALLOWED_EXT.includes(ext)) {
    cb(null, true);
  } else {
    const error = new Error('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.');
    error.status = 400;
    cb(error, false);
  }
}

const uploadImage = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // Maksimal 5MB
});

module.exports = { uploadImage };