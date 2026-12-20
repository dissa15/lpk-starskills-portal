const express = require('express');
const router = express.Router();
const { sendMessage, getChatHistory } = require('../controllers/chatController');
const { createRequestRateLimit } = require('../middlewares/requestRateLimit');

// Batas pesan chatbot per IP: 20 per menit dan 200 per hari (mencegah spam & kuota AI habis)
const chatRateLimit = createRequestRateLimit({
  name: 'chat',
  rules: [
    {
      windowMs: 60 * 1000,
      max: 20,
      message: (wait) => `Kamu mengirim pesan terlalu cepat. Tunggu sekitar ${wait} detik, lalu coba lagi ya.`,
    },
    {
      windowMs: 24 * 60 * 60 * 1000,
      max: 200,
      message: () =>
        'Batas 200 pesan per hari sudah tercapai. Silakan lanjutkan besok, atau tanya admin langsung lewat WhatsApp.',
    },
  ],
});

router.post('/', chatRateLimit, sendMessage);
router.get('/history/:sessionId', getChatHistory);

module.exports = router;