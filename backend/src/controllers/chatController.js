const crypto = require('crypto');
const axios = require('axios');
const { pool } = require('../config/db');

// Mengirim pesan ke Chatbot SIKA dan menyimpan riwayat ke MySQL (POST /api/v1/chat)
async function sendMessage(req, res) {
  try {
    const { session_id, visitor_key, message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Pesan tidak boleh kosong.',
      });
    }

    const cleanMessage = message.trim();
    const activeVisitorKey =
      visitor_key && visitor_key.trim()
        ? visitor_key.trim()
        : `visitor-${crypto.randomUUID().slice(0, 8)}`;

    // 1. Cek sesi chat yang ada atau buat sesi baru di chat_sessions
    let activeSessionId = null;

    if (session_id) {
      const [sessions] = await pool.query(
        'SELECT id FROM chat_sessions WHERE id = ? LIMIT 1',
        [session_id]
      );
      if (sessions.length > 0) {
        activeSessionId = sessions[0].id;
      }
    }

    if (!activeSessionId) {
      activeSessionId = crypto.randomUUID();
      await pool.query(
        'INSERT INTO chat_sessions (id, visitor_key) VALUES (?, ?)',
        [activeSessionId, activeVisitorKey]
      );
    }

    // 2. Simpan pesan dari pengunjung ke chat_messages
    await pool.query(
      `INSERT INTO chat_messages (id, chat_session_id, sender_type, message_text)
       VALUES (?, ?, 'user', ?)`,
      [crypto.randomUUID(), activeSessionId, cleanMessage]
    );

    // 3. Ambil 6 riwayat pesan terakhir untuk konteks percakapan AI
    const [historyRows] = await pool.query(
      `SELECT sender_type, message_text
       FROM chat_messages
       WHERE chat_session_id = ?
       ORDER BY sent_at DESC
       LIMIT 6`,
      [activeSessionId]
    );
    const recentHistory = historyRows.reverse();

    // 4. Ambil nomor WhatsApp resmi LPK untuk kebutuhan handoff
    const [waRows] = await pool.query(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'whatsapp_number' LIMIT 1`
    );
    const whatsappNumber = waRows.length > 0 ? waRows[0].setting_value : '6281234567890';
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
      'Halo Admin LPK Star Skills Innovations, saya ingin bertanya lebih lanjut.'
    )}`;

    // 5. Teruskan pesan ke layanan FastAPI SIKA
    const aiBaseUrl = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
    let botReply = '';
    let action = 'none';
    let intentCategory = null;
    let aiModel = null;

    try {
      const aiResponse = await axios.post(
        `${aiBaseUrl}/api/v1/chat`,
        {
          session_id: activeSessionId,
          message: cleanMessage,
          history: recentHistory,
        },
        { timeout: 15000 }
      );

      const aiData = aiResponse.data?.data || aiResponse.data || {};
      botReply =
        aiData.reply ||
        aiData.response ||
        'Terima kasih telah menghubungi SIKA. Ada yang bisa saya bantu terkait program pelatihan?';
      action = aiData.action || 'none';
      intentCategory = aiData.intent_category || null;
      aiModel = aiData.ai_model || 'sika-fastapi';
    } catch (aiError) {
      // Fallback aman apabila layanan Python FastAPI belum dinyalakan saat pengujian lokal
      console.warn('Layanan AI FastAPI belum merespons:', aiError.message);
      botReply =
        'Halo! Saya SIKA, asisten virtual LPK Star Skills Innovations. Saat ini layanan AI sedang dalam mode siaga. Untuk informasi cepat atau pendaftaran langsung, silakan hubungi admin kami melalui WhatsApp.';
      action = 'handoff_whatsapp';
      intentCategory = 'system_fallback';
      aiModel = 'fallback-gateway';
    }

    // 6. Simpan balasan bot ke chat_messages
    await pool.query(
      `INSERT INTO chat_messages
       (id, chat_session_id, sender_type, message_text, action, intent_category, ai_model)
       VALUES (?, ?, 'bot', ?, ?, ?, ?)`,
      [crypto.randomUUID(), activeSessionId, botReply, action, intentCategory, aiModel]
    );

    return res.json({
      status: 'success',
      data: {
        session_id: activeSessionId,
        visitor_key: activeVisitorKey,
        reply: botReply,
        action,
        intent_category: intentCategory,
        whatsapp_url: action === 'handoff_whatsapp' ? whatsappUrl : null,
      },
    });
  } catch (error) {
    console.error('Error pada chatController.sendMessage:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Terjadi kesalahan saat memproses pesan chatbot.',
    });
  }
}

// Mengambil riwayat obrolan berdasarkan session_id (GET /api/v1/chat/history/:sessionId)
async function getChatHistory(req, res) {
  try {
    const { sessionId } = req.params;

    const [messages] = await pool.query(
      `SELECT id, sender_type, message_text, action, intent_category, sent_at
       FROM chat_messages
       WHERE chat_session_id = ?
       ORDER BY sent_at ASC`,
      [sessionId]
    );

    return res.json({
      status: 'success',
      data: messages,
    });
  } catch (error) {
    console.error('Error pada chatController.getChatHistory:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Gagal memuat riwayat percakapan.',
    });
  }
}

module.exports = { sendMessage, getChatHistory };