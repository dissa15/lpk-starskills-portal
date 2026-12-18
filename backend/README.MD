Backend API — Portal LPK StarSkills & Chatbot SIKA
Layanan backend berbasis Node.js, Express, dan MySQL untuk Portal LPK StarSkills serta integrasi chatbot SIKA (penyimpanan sesi, riwayat percakapan, pengaturan kontak WhatsApp, dan fallback layanan AI).

Prasyarat
Node.js v18+

MySQL 8.0+ / Laragon

Layanan AI SIKA (FastAPI) berjalan di port yang dikonfigurasi (opsional saat mode fallback)

Instalasi & Menjalankan Server
Masuk ke folder backend:

Bash
cd backend
Pasang dependensi:

Bash
npm install
Salin file contoh konfigurasi menjadi .env:

Windows (CMD):

DOS
copy .env.example .env
Linux / macOS / Git Bash / PowerShell:

Bash
cp .env.example .env
Sesuaikan nilai variabel di dalam .env, lalu jalankan server:

Bash
npm run dev
Konfigurasi Environment (.env)
Variabel	Contoh Nilai	Keterangan
PORT	5000	Port server Express
NODE_ENV	development	Mode lingkungan aplikasi
DB_HOST	127.0.0.1	Host database MySQL
DB_PORT	3306	Port database MySQL
DB_USER	root	Username database
DB_PASS	``	Password database
DB_NAME	lpk_starskills_db	Nama database proyek
JWT_SECRET	ganti_dengan_secret_key	Kunci token JWT untuk admin CMS
JWT_EXPIRES_IN	1d	Masa berlaku token JWT
AI_SERVICE_URL	[http://127.0.0.1:8000](http://127.0.0.1:8000)	Base URL layanan FastAPI SIKA
AI_CHAT_PATH	/api/v1/chat	Path endpoint chat di FastAPI
AI_SERVICE_TIMEOUT_MS	25000	Batas waktu tunggu respons AI (ms)
AI_INTERNAL_KEY	``	Kunci internal header X-Internal-Key (jika diaktifkan)
Setup Database
Buat database bernama lpk_starskills_db di MySQL/HeidiSQL.

Impor file skema tabel dan seed.sql.

Pastikan pada tabel site_settings terdapat kunci whatsapp_number dengan nilai nomor admin resmi (6281907035915).

Endpoint Utama Chatbot SIKA
POST /api/v1/chat — Menerima pesan pengunjung, meneruskan ke layanan FastAPI, menyimpan pesan ke chat_sessions & chat_messages, serta mengembalikan balasan atau fallback WhatsApp jika layanan AI tidak aktif/timeout.

GET /api/v1/chat/history/:sessionId — Mengambil riwayat percakapan berdasarkan sessionId agar tetap tampil setelah halaman di-refresh.