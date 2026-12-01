const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authMiddleware');
const { uploadImage } = require('../middlewares/uploadMiddleware');
const {
  getDashboardSummary,
  getAllProgramsAdmin,
  createProgram,
  updateProgram,
  deleteProgram,
  getSettingsAdmin,
  updateSettingsAdmin,
} = require('../controllers/adminController');
const {
  getAllRegistrations,
  updateRegistrationStatus,
  getAllNewsAdmin,
  createNews,
  updateNews,
  deleteNews,
  getAllTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
  getAllInstructorsAdmin,
  createInstructor,
  updateInstructor,
  deleteInstructor,
  getAllDocumentationsAdmin,
  createDocumentation,
  updateDocumentation,
  deleteDocumentation,
  getAllPartnersAdmin,
  createPartner,
  updatePartner,
  deletePartner,
  getAllStatisticsAdmin,
  upsertYearlyStatistic,
  deleteYearlyStatistic,
  getChatSessionsAdmin,
  getChatSessionDetailAdmin,
  getAllUsersAdmin,
  createUserAdmin,
  toggleUserActiveAdmin,
} = require('../controllers/adminCmsController');

router.use(verifyToken);

// Upload Gambar CMS (field form-data: "image")
router.post('/upload', uploadImage.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ status: 'error', message: 'File gambar wajib dipilih.' });
  }
  const filePath = `/uploads/${req.file.filename}`;
  const fullUrl = `${req.protocol}://${req.get('host')}${filePath}`;
  return res.status(201).json({
    status: 'success',
    message: 'Gambar berhasil diunggah.',
    data: {
      filename: req.file.filename,
      path: filePath,
      url: fullUrl,
    },
  });
});

// Dashboard & Pengaturan Situs
router.get('/dashboard', getDashboardSummary);
router.get('/settings', getSettingsAdmin);
router.put('/settings', updateSettingsAdmin);

// Program Pelatihan
router.get('/programs', getAllProgramsAdmin);
router.post('/programs', createProgram);
router.put('/programs/:id', updateProgram);
router.delete('/programs/:id', deleteProgram);

// Pendaftar Pelatihan
router.get('/registrations', getAllRegistrations);
router.put('/registrations/:id/status', updateRegistrationStatus);

// Berita & Artikel
router.get('/news', getAllNewsAdmin);
router.post('/news', createNews);
router.put('/news/:id', updateNews);
router.delete('/news/:id', deleteNews);

// Testimoni Alumni
router.get('/testimonials', getAllTestimonialsAdmin);
router.post('/testimonials', createTestimonial);
router.put('/testimonials/:id', updateTestimonial);
router.delete('/testimonials/:id', deleteTestimonial);

// Instruktur
router.get('/instructors', getAllInstructorsAdmin);
router.post('/instructors', createInstructor);
router.put('/instructors/:id', updateInstructor);
router.delete('/instructors/:id', deleteInstructor);

// Galeri Dokumentasi
router.get('/documentations', getAllDocumentationsAdmin);
router.post('/documentations', createDocumentation);
router.put('/documentations/:id', updateDocumentation);
router.delete('/documentations/:id', deleteDocumentation);

// Mitra Kerja Sama
router.get('/partners', getAllPartnersAdmin);
router.post('/partners', createPartner);
router.put('/partners/:id', updatePartner);
router.delete('/partners/:id', deletePartner);

// Statistik Tahunan
router.get('/statistics', getAllStatisticsAdmin);
router.post('/statistics', upsertYearlyStatistic);
router.delete('/statistics/:id', deleteYearlyStatistic);

// Pemantauan Riwayat Chat SIKA
router.get('/chats', getChatSessionsAdmin);
router.get('/chats/:sessionId', getChatSessionDetailAdmin);

// Manajemen Akun Admin
router.get('/users', getAllUsersAdmin);
router.post('/users', createUserAdmin);
router.patch('/users/:id/toggle-active', toggleUserActiveAdmin);

module.exports = router;