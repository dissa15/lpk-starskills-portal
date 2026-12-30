const express = require('express');
const router = express.Router();
const { login, getMe, updateMe, logout } = require('../controllers/authController');
const { forgotPassword, resetPassword } = require('../controllers/passwordResetController');
const { verifyToken } = require('../middlewares/authMiddleware');
const { loginRateLimit } = require('../middlewares/loginRateLimit');
const { createRequestRateLimit } = require('../middlewares/requestRateLimit');

const resetRateLimit = createRequestRateLimit({
  name: 'reset-sandi',
  rules: [
    {
      windowMs: 15 * 60 * 1000,
      max: 20,
      message: (wait) => `Terlalu banyak permintaan. Coba lagi dalam ${Math.ceil(wait / 60)} menit.`,
    },
  ],
});

router.post('/login', loginRateLimit, login);
router.post('/forgot-password', resetRateLimit, forgotPassword);
router.post('/reset-password', resetRateLimit, resetPassword);
router.get('/me', verifyToken, getMe);
router.put('/me', verifyToken, updateMe);
router.post('/logout', verifyToken, logout);

module.exports = router;