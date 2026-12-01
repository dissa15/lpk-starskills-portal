const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authMiddleware');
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
  deleteInstructor,
  getAllDocumentationsAdmin,
  createDocumentation,
  deleteDocumentation,
  getAllPartnersAdmin,
  createPartner,
  deletePartner,
  upsertYearlyStatistic,
  getChatSessionsAdmin,
  getChatSessionDetailAdmin,
} = require('../controllers/adminCmsController');

router.use(verifyToken);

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

// Instruktur, Galeri, Mitra & Statistik
router.get('/instructors', getAllInstructorsAdmin);
router.post('/instructors', createInstructor);
router.delete('/instructors/:id', deleteInstructor);

router.get('/documentations', getAllDocumentationsAdmin);
router.post('/documentations', createDocumentation);
router.delete('/documentations/:id', deleteDocumentation);

router.get('/partners', getAllPartnersAdmin);
router.post('/partners', createPartner);
router.delete('/partners/:id', deletePartner);

router.post('/statistics', upsertYearlyStatistic);

// Pemantauan Riwayat Chat SIKA
router.get('/chats', getChatSessionsAdmin);
router.get('/chats/:sessionId', getChatSessionDetailAdmin);

module.exports = router;