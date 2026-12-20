# Panduan menjalankan website LPK Star Skills di laptop sendiri

Panduan ini untuk anggota tim yang baru mengambil (clone/pull) proyek dari branch `main`.
Contoh perintah ditulis untuk Windows. Jalankan di terminal VS Code, Git Bash, atau PowerShell.

## 1. Yang perlu dipasang

| Aplikasi | Wajib? | Untuk apa | Catatan |
|---|---|---|---|
| [Git](https://git-scm.com/downloads) | Wajib | Mengambil kode | — |
| [Node.js](https://nodejs.org) versi LTS (20 ke atas) | Wajib | Menjalankan frontend & backend | Cek dengan `node -v` |
| [XAMPP](https://www.apachefriends.org) | Wajib | Database MySQL/MariaDB | Cukup nyalakan **MySQL**; Apache tidak perlu |
| [Python](https://www.python.org/downloads/) 3.11 ke atas | Opsional | Chatbot SIKA (`ai/`) dan bot Telegram | Centang "Add Python to PATH" saat memasang |
| [VS Code](https://code.visualstudio.com) | Disarankan | Editor kode | — |

Fitur **Rekomendasi Jurusan** memakai layanan milik tim DS yang sudah online, jadi tidak perlu dipasang apa pun.

## 2. Ambil kode

Pertama kali:

```bash
git clone https://github.com/dissa15/lpk-starskills-portal.git
cd lpk-starskills-portal
```

Kalau sudah pernah clone:

```bash
git switch main
git pull origin main
```

## 3. Siapkan database

1. Buka **XAMPP Control Panel**, lalu klik **Start** pada **MySQL**.
2. Buka phpMyAdmin (`http://localhost/phpmyadmin`; Apache harus menyala) atau HeidiSQL, lalu buat database
   bernama **`lpk_starskills_db`**.
3. Buat kata sandi admin. Dari folder `backend/`, setelah langkah 4.2 (`npm install`), jalankan:

   ```bash
   node -e "console.log(require('bcryptjs').hashSync('KATA_SANDI_PILIHANMU', 10))"
   ```

   Salin hasilnya ke `password_hash` di `backend/database/seed.sql`, **tapi jangan commit perubahan itu**.
4. Impor dua file ini berurutan ke `lpk_starskills_db` (lewat menu Import di phpMyAdmin):
   1. `backend/database/schema.sql`
   2. `backend/database/seed.sql`

   Atau lewat terminal, dari folder `backend/`:

   ```bash
   C:\xampp\mysql\bin\mysql.exe -u root lpk_starskills_db < database/schema.sql
   C:\xampp\mysql\bin\mysql.exe -u root lpk_starskills_db < database/seed.sql
   ```

Kalau database kamu **sudah ada dari sebelumnya**, jangan impor ulang `schema.sql` karena isinya bisa hilang.
Jalankan file migrasi yang belum pernah kamu jalankan, sesuai urutan di
[`DEPLOY_CHECKLIST.md`](DEPLOY_CHECKLIST.md) bagian "Database lama".

## 4. Jalankan backend (port 5000)

```bash
cd backend
npm install
copy .env.example .env        # Git Bash: cp .env.example .env
```

Buka `backend/.env` dan isi **`JWT_SECRET`** dengan teks acak yang panjang. Cara membuatnya:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Nilai lain biasanya sudah cocok untuk XAMPP (user `root`, kata sandi kosong). Lalu jalankan:

```bash
npm run dev
```

Cek dengan membuka `http://localhost:5000/api/v1/status` di browser. Kalau berhasil, muncul status `success`.

## 5. Jalankan frontend (port 5173)

Buka terminal **baru** (backend tetap jalan):

```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Halaman admin ada di `http://localhost:5173/admin`. Login dengan
`admin@lpkstarskills.id` dan kata sandi yang kamu pilih di langkah 3.

Frontend otomatis memakai backend `http://localhost:5000/api/v1`. Kalau backend jalan di alamat lain,
buat file `frontend/.env` berisi `VITE_API_BASE_URL=http://alamat-backend/api/v1`.

## 6. Opsional: chatbot SIKA (port 8000)

Tanpa layanan ini, chat di website tetap muncul, tapi selalu menyarankan pengunjung menghubungi WhatsApp.

```bash
cd ai
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

Isi `GEMINI_API_KEY` dan `GEMINI_MODEL` di `ai/.env` (kunci dibuat di Google AI Studio). Lalu jalankan:

```bash
python -m sika.train
uvicorn api.main:app --reload --port 8000
```

Detail lengkapnya ada di `ai/README.md` dan `ai/api/README.md`.

## 7. Opsional: bot Telegram

```bash
cd telegram_bot
pip install requests python-dotenv
copy .env.example .env
python bot.py
```

Isi `TELEGRAM_BOT_TOKEN` di `telegram_bot/.env`. **Pakai bot milikmu sendiri** (buat lewat @BotFather).
Satu token tidak bisa dijalankan di dua laptop sekaligus, dan token tidak boleh dibagikan atau di-commit.

## 8. Isi website masih kosong, itu normal

Kode ada di git, tapi **isi website tidak ada di git**. Yang termasuk isi website:

- program;
- berita & artikel;
- testimoni & mitra;
- foto-foto di `backend/uploads/`.

Setelah setup, isinya hanya data awal dari `seed.sql`. Kamu bisa menambah isi lewat halaman admin.

Kalau perlu data yang sama persis dengan anggota tim lain, minta mereka mengirim file ekspor database
(`mysqldump`) dan isi folder `backend/uploads/` lewat Google Drive atau sejenisnya, **bukan lewat git**.

## 9. Setiap kali selesai `git pull`

1. Kalau `package.json` atau `package-lock.json` berubah, jalankan lagi `npm install` di folder yang berubah
   (`backend/` dan/atau `frontend/`).
2. Kalau ada file baru di `backend/database/migrations/`, jalankan file itu ke database (lihat
   `DEPLOY_CHECKLIST.md`).
3. Kalau ada nama baru di `.env.example`, tambahkan ke `.env` milikmu.
4. Matikan lalu jalankan ulang backend dan frontend.

## 10. Kalau ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| Backend: `ECONNREFUSED 127.0.0.1:3306` | MySQL di XAMPP belum dinyalakan |
| Backend: `Unknown database 'lpk_starskills_db'` | Database belum dibuat (langkah 3) |
| Backend: `Table ... doesn't exist` | `schema.sql` belum diimpor, atau ada migrasi yang belum dijalankan |
| `EADDRINUSE` / port sudah dipakai | Backend atau frontend lama masih jalan; tutup terminalnya dulu |
| Login admin gagal | Kata sandi tidak cocok dengan hash di `seed.sql`; buat hash baru (langkah 3) lalu perbarui tabel `users` |
| Login admin gagal dengan pesan kesalahan server | `JWT_SECRET` di `backend/.env` kosong; isi lalu jalankan ulang backend |
| Halaman publik kosong / "Belum ada …" | Normal untuk database baru (lihat langkah 8) |
| Chat selalu menyarankan WhatsApp | Layanan AI SIKA (langkah 6) tidak berjalan; ini normal bila tidak dipasang |

**Jangan pernah commit:** file `.env` apa pun, isi `backend/uploads/`, dan file cadangan database.
