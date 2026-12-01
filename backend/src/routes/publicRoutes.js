const express = require('express');
const router = express.Router();
const {
  getSiteSettings,
  getPublishedPrograms,
  getProgramBySlug,
  getPublishedTestimonials,
  getPublishedNews,
  getYearlyStatistics,
  submitRegistration,
} = require('../controllers/publicController');

router.get('/settings', getSiteSettings);
router.get('/programs', getPublishedPrograms);
router.get('/programs/:slug', getProgramBySlug);
router.get('/testimonials', getPublishedTestimonials);
router.get('/news', getPublishedNews);
router.get('/statistics', getYearlyStatistics);
router.post('/registrations', submitRegistration);

module.exports = router;