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

// Seluruh rute di bawah ini wajib menyertakan Bearer Token JWT yang valid
router.use(verifyToken);

router.get('/dashboard', getDashboardSummary);

router.get('/programs', getAllProgramsAdmin);
router.post('/programs', createProgram);
router.put('/programs/:id', updateProgram);
router.delete('/programs/:id', deleteProgram);

router.get('/settings', getSettingsAdmin);
router.put('/settings', updateSettingsAdmin);

module.exports = router;