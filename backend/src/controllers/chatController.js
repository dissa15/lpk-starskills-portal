const crypto = require('crypto');
const axios = require('axios');
const { pool } = require('../config/db');

const DEFAULT_LPK_WHATSAPP = '6285551500993';
const MAX_MESSAGE_LENGTH = 500;
const asText = (value) => (typeof value === 'string' ? value.trim() : '');

function buildWhatsappUrl(whatsappNumber, customText) {
  const cleanNumber = String(whatsappNumber || DEFAULT_LPK_WHATSAPP).replace(/\D/g, '') || DEFAULT_LPK_WHATSAPP;
  const text =
    customText ||
    'Halo Admin LPK Star Skills Innovations, saya ingin bertanya lebih lanjut.';
  return `https://wa.me/${cleanNumber}?text=${encodeURIComponent(text)}`;
}

// Mengirim pesan ke Chatbot SIKA dan menyimpan riwayat ke MySQL (POST /api/v1/chat)
async function sendMessage(req, res) {
  try {
    // Hanya terima teks (bukan objek/angka); kunci pengunjung & id sesi dibatasi panjangnya
    const cleanMessage = asText(req.body?.message);
    const visitor_key = asText(req.body?.visitor_key).slice(0, 100);
    const session_id = asText(req.body?.session_id).slice(0, 36);

    if (!cleanMessage) {
      return res.status(400).json({
        status: 'error',
        code: 'EMPTY_MESSAGE',
        message: 'Pesan tidak boleh kosong.',
      });
    }
    if (cleanMessage.length > MAX_MESSAGE_LENGTH) {
      return res.status(400).json({
        status: 'error',
        code: 'MESSAGE_TOO_LONG',
        message: `Pesan terlalu panjang. Maksimal ${MAX_MESSAGE_LENGTH} karakter, ya.`,
      });
    }

    const activeVisitorKey = visitor_key || `visitor-${crypto.randomUUID().slice(0, 8)}`;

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

    // 2. Ambil riwayat pesan sebelumnya SEBELUM menyimpan pesan baru (maks. 6 pesan)
    const [historyRows] = await pool.query(
      `SELECT sender_type, message_text
       FROM chat_messages
       WHERE chat_session_id = ?
       ORDER BY sent_at DESC
       LIMIT 6`,
      [activeSessionId]
    );

    const formattedHistory = historyRows.reverse().map((row) => ({
      role: row.sender_type === 'user' ? 'user' : 'assistant',
      content: row.message_text,
    }));

    // 3. Simpan pesan dari pengunjung ke chat_messages
    await pool.query(
      `INSERT INTO chat_messages (id, chat_session_id, sender_type, message_text)
       VALUES (?, ?, 'user', ?)`,
      [crypto.randomUUID(), activeSessionId, cleanMessage]
    );

    // 4. Ambil nomor WhatsApp resmi LPK untuk kebutuhan handoff
    const [waRows] = await pool.query(
      `SELECT setting_value FROM site_settings WHERE setting_key = 'whatsapp_number' LIMIT 1`
    );
    const whatsappNumber =
      waRows.length > 0 && waRows[0].setting_value
        ? waRows[0].setting_value
        : DEFAULT_LPK_WHATSAPP;
    const fallbackWaUrl = buildWhatsappUrl(whatsappNumber);

    // 5. Teruskan pesan ke layanan FastAPI SIKA
    const aiBaseUrl = (process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
    const rawChatPath = process.env.AI_CHAT_PATH || '/api/v1/chat';
    const aiChatPath = rawChatPath.startsWith('/') ? rawChatPath : `/${rawChatPath}`;
    const timeoutMs = Number(process.env.AI_SERVICE_TIMEOUT_MS || 25000);

    const headers = {};
    if (process.env.AI_INTERNAL_KEY) {
      headers['X-Internal-Key'] = process.env.AI_INTERNAL_KEY;
    }

    let botReply = '';
    let action = 'none';
    let intentCategory = null;
    let aiModel = null;
    let aiWhatsappUrl = null;

    try {
      const aiResponse = await axios.post(
        `${aiBaseUrl}${aiChatPath}`,
        {
          session_id: activeSessionId,
          message: cleanMessage,
          history: formattedHistory,
        },
        { timeout: timeoutMs, headers }
      );

      const aiData = aiResponse.data?.data || aiResponse.data || {};
      botReply =
        aiData.reply ||
        aiData.response ||
        'Terima kasih telah menghubungi SIKA. Ada yang bisa saya bantu terkait program pelatihan?';
      action = aiData.action || 'none';
      intentCategory = aiData.intent || aiData.intent_category || null;
      aiModel = aiData.ai_model || 'sika-fastapi';
      aiWhatsappUrl = aiData.whatsapp_url || null;
    } catch (aiError) {
      const status = aiError.response?.status;
      const errBody = aiError.response?.data;

      // Jika AI mengembalikan 503 atau 504 dengan payload balasan ramah di errBody.data
      if ((status === 503 || status === 504) && errBody?.data) {
        const aiErrData = errBody.data;
        botReply =
          aiErrData.reply ||
          'Halo! Saya SIKA, asisten virtual LPK Star Skills Innovations. Layanan AI sedang sibuk, silakan hubungi admin kami melalui WhatsApp.';
        action = aiErrData.action || 'handoff_admin';
        intentCategory = aiErrData.intent_category || aiErrData.intent || 'ai_fallback';
        aiModel = aiErrData.ai_model || `ai-${status}`;
        aiWhatsappUrl = aiErrData.whatsapp_url || null;
      } else {
        // Fallback aman apabila layanan Python FastAPI belum dinyalakan, error jaringan, atau timeout
        console.warn('Layanan AI FastAPI belum merespons:', aiError.message);
        botReply =
          'Halo! Saya SIKA, asisten virtual LPK Star Skills Innovations. Saat ini layanan AI sedang dalam mode siaga. Untuk informasi cepat atau pendaftaran langsung, silakan hubungi admin kami melalui WhatsApp.';
        action = 'handoff_admin';
        intentCategory = 'system_fallback';
        aiModel = 'fallback-gateway';
      }
    }

    const isWhatsappAction =
      Boolean(aiWhatsappUrl) ||
      ['handoff_whatsapp', 'handoff_admin', 'show_contact_whatsapp'].includes(action);

    const finalWhatsappUrl = isWhatsappAction
      ? aiWhatsappUrl || fallbackWaUrl
      : null;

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
        whatsapp_url: finalWhatsappUrl,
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