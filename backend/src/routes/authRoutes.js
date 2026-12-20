const express = require('express');
const router = express.Router();
const { login, getMe, updateMe, logout } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddleware');
const { loginRateLimit } = require('../middlewares/loginRateLimit');

router.post('/login', loginRateLimit, login);
router.get('/me', verifyToken, getMe);
router.put('/me', verifyToken, updateMe);
router.post('/logout', verifyToken, logout);

module.exports = router;