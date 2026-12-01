const express = require('express');
const router = express.Router();
const {
  getSiteSettings,
  getPublishedPrograms,
  getProgramBySlug,
  getPublishedTestimonials,
  getPublishedNews,
  getNewsBySlug,
  getYearlyStatistics,
  getPublishedInstructors,
  getPublishedDocumentations,
  getPublishedPartners,
  submitRegistration,
} = require('../controllers/publicController');

router.get('/settings', getSiteSettings);
router.get('/programs', getPublishedPrograms);
router.get('/programs/:slug', getProgramBySlug);
router.get('/testimonials', getPublishedTestimonials);
router.get('/news', getPublishedNews);
router.get('/news/:slug', getNewsBySlug);
router.get('/statistics', getYearlyStatistics);
router.get('/instructors', getPublishedInstructors);
router.get('/documentations', getPublishedDocumentations);
router.get('/partners', getPublishedPartners);
router.post('/registrations', submitRegistration);

module.exports = router;