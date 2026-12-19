# Bot Telegram SIKA

Jembatan antara Telegram dan chatbot SIKA LPK Star Skills Innovations.
Pesan dari Telegram diteruskan ke Back-End (POST /api/v1/chat), lalu balasan SIKA
dikirim kembali ke chat Telegram. Jika jawaban berupa pengalihan ke admin, bot
menampilkan tombol "Tanya Admin via WhatsApp".

## Cara kerja

Pengguna Telegram -> bot.py (polling) -> Back-End Express -> Layanan AI (FastAPI + Gemini) -> balasan ke Telegram

- Satu chat Telegram dipetakan ke satu sesi. Id chat di-hash dulu sebelum
  disimpan sebagai visitor_key, sehingga id Telegram mentah tidak masuk database.
- Riwayat percakapan tersimpan di MySQL lewat Back-End, sama seperti chat di web.
- Tautan WhatsApp dihapus dari teks balasan karena sudah ada tombolnya.

## Menjalankan

1. Buat bot lewat @BotFather di Telegram (/newbot) dan simpan tokennya.
2. Salin .env.example menjadi .env, lalu isi TELEGRAM_BOT_TOKEN.
   File .env diabaikan git. Jangan pernah mengunggah token ke repositori.
3. Pastikan MySQL, Back-End (port 5000), dan Layanan AI (port 8000) sudah menyala.
4. Jalankan:

   pip install requests python-dotenv
   python bot.py

5. Buka bot di Telegram, tekan Start, lalu ajukan pertanyaan.

## Variabel lingkungan

| Nama               | Keterangan                                                      |
| ------------------ | --------------------------------------------------------------- |
| TELEGRAM_BOT_TOKEN | Token dari BotFather (wajib, rahasia)                           |
| BACKEND_URL        | Alamat endpoint chat, default http://127.0.0.1:5000/api/v1/chat |

## Batasan

- Bot hanya aktif selama bot.py berjalan (belum dihosting).
- Memakai polling, sehingga tidak butuh alamat publik.
- Peta sesi disimpan di memori, jadi hilang jika bot dimatikan (riwayat di MySQL tetap ada).
- Integrasi WhatsApp Cloud API belum dikerjakan; pengalihan ke admin memakai tautan click to chat.
