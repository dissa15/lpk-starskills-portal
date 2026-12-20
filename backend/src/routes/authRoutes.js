const express = require('express');
const router = express.Router();
const { login, getMe, updateMe } = require('../controllers/authController');
const { verifyToken } = require('../middlewares/authMiddleware');
const { loginRateLimit } = require('../middlewares/loginRateLimit');

router.post('/login', loginRateLimit, login);
router.get('/me', verifyToken, getMe);
router.put('/me', verifyToken, updateMe);

module.exports = router;