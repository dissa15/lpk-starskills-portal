# Checklist sebelum website LPK Star Skills online

Centang semua butir sebelum website dipasang di hosting.

## Data
- [ ] Hapus testimoni contoh: 9 testimoni berlabel **"[TES]"** dan 7 testimoni fiktif
      (urutan tampil 901–907) di Admin → Testimoni. Simpan dulu cadangan database.

- [ ] Pindahkan isi "Apa itu" & "Visi Misi" ke server: buka **Admin → Profil** di browser yang
      dulu dipakai mengedit profil, lalu klik **"Simpan ke server"** pada pemberitahuan yang muncul.
      (Sebelumnya isi ini hanya tersimpan di browser admin dan tidak terlihat pengunjung.)

- [ ] Pindahkan isian Beranda, Program, dan Kuis ke server: di browser yang dulu dipakai mengedit,
      buka **Admin → Halaman Beranda**, **Admin → Program Unggulan**, dan **Admin → Kuis Rekomendasi**.
      Bila muncul pemberitahuan "…lama dari browser ini dimuat", periksa isinya lalu klik **Simpan**
      (di Program: **Simpan judul bagian**). Yang dipindahkan: kata beraksen, foto latar & teks tombol
      "Daftar Sekarang" di hero; sub-judul Program Unggulan; teks pertanyaan kuis.
      Tidak muncul pemberitahuan = tidak ada yang perlu dipindahkan.

## Akun & rahasia
- [ ] Kata sandi admin sudah diganti dan tidak memakai hash contoh dari `backend/database/seed.sql`.
- [ ] **Cabut (revoke) token bot Telegram lama** lewat @BotFather (`/revoke`), lalu isi token baru
      di `telegram_bot/.env`. Token lama pernah tertempel di luar file `.env`.
- [ ] `JWT_SECRET` di backend hosting panjang & acak (bukan nilai yang dipakai saat pengembangan).
- [ ] File `.env` tidak ikut ter-upload ke repo maupun ke hosting publik.

## Lupa kata sandi admin (email)
Link reset dikirim otomatis oleh backend ke **email akun admin**. Tidak ada migrasi database.
- [ ] Email akun admin adalah kotak masuk yang aktif dan dipegang pemilik LPK (Admin → menu akun).
- [ ] Buat akun email pengirim di cPanel → **Email Accounts**, mis. `noreply@` domain website.
- [ ] Isi di pengaturan backend hosting: `FRONTEND_URL` (alamat website dengan `https://`),
      `SMTP_HOST`, `SMTP_PORT` (465), `SMTP_USER` (alamat pengirim lengkap), `SMTP_PASS`.
      Nilai host dan port ada di cPanel → Email Accounts → **Connect Devices**.
- [ ] Jalankan `npm install` di backend (paket baru: `nodemailer`), lalu restart aplikasi.
- [ ] Uji dari `/admin/lupa-password`. Bila email tidak masuk: periksa folder Spam, lalu log backend
      ("Gagal mengirim email reset kata sandi").
- [ ] Bila kata sandi akun pengirim diganti, `SMTP_PASS` ikut diganti.

## Layanan AI (SIKA)
- [ ] Isi `INTERNAL_API_KEY` (acak, panjang) di layanan AI dan nilai **yang sama** di
      `AI_INTERNAL_KEY` pada backend.
- [ ] Setel `SIKA_ENV=production` di layanan AI (tanpa kunci, layanan menolak semua permintaan).
- [ ] Layanan AI hanya bisa diakses oleh backend (tidak dibuka langsung ke publik).

## Database
- [ ] Buat **user database khusus** (bukan `root`) dengan kata sandi kuat dan hak hanya untuk
      database `lpk_starskills_db`; isi `DB_USER`/`DB_PASS` di backend hosting.
- [ ] Jadwalkan backup database berkala.

### Urutan migrasi database di hosting
Jalankan dari folder `backend/` (contoh perintah memakai klien `mysql`; sesuaikan user & nama database).

**A. Database baru (kosong)** — cukup dua langkah, migrasi di bawah tidak perlu karena
`schema.sql` sudah memuat semua perubahan:
1. [ ] `mysql -u USER -p lpk_starskills_db < database/schema.sql`
2. [ ] `mysql -u USER -p lpk_starskills_db < database/seed.sql` — **ganti dulu** hash kata sandi admin
       di `seed.sql` (lihat komentar di file itu).

**B. Database lama (sudah berisi data sebelum Desember 2026)** — urut dari atas, satu per satu:
1. [ ] **Backup seluruh database** (mis. `mysqldump -u USER -p lpk_starskills_db > backup-awal.sql`).
2. [ ] `database/migrations/2026-12-20-hapus-registrations.sql` — menghapus tabel `registrations`
       (form pendaftaran internal tidak dipakai). Backup tabel itu dulu bila berisi data.
3. [ ] `database/migrations/2026-12-20-session-version.sql` — menambah kolom
       `users.session_version` (semua admin akan diminta login ulang satu kali).
4. [ ] Saring ulang HTML berita lama: `node scripts/sanitize-existing-news.js` (uji coba, hanya
       menampilkan yang akan berubah), periksa hasilnya, backup tabel `news_articles`, lalu
       `node scripts/sanitize-existing-news.js --apply`.
5. [ ] Setelah website berjalan: pindahkan isi profil ke server (lihat butir "Apa itu" &
       "Visi Misi" di bagian Data).
6. [ ] Setelah website berjalan: pindahkan isian Beranda, Program, dan Kuis ke server (lihat butir
       di bagian Data). Tidak ada file SQL untuk langkah ini — kunci baru di tabel `site_settings`
       (`hero_accent`, `hero_image_url`, `hero_cta_text`, `program_section_subtitle`,
       `ds_quiz_config`) dibuat otomatis saat admin menekan Simpan. Selama kosong, website memakai
       teks bawaan.

Migrasi baru berikutnya ditambahkan ke daftar B sesuai urutan nama filenya (tanggal di depan).

## Server & jaringan
- [ ] Website, backend, dan layanan AI memakai **HTTPS**.
- [ ] Batasi CORS backend ke domain website resmi.
- [ ] Bila backend di balik proxy/hosting, setel `app.set('trust proxy', ...)` agar batas percobaan
      login membaca IP pengunjung dengan benar.
- [ ] Aktifkan header keamanan di hosting frontend (CSP, HSTS).

## Catatan
- `npm audit` di backend menunjukkan 2 temuan tingkat sedang dari `minimatch` milik `nodemon`.
  nodemon hanya alat pengembangan (tidak dipakai di server online) dan versi terbarunya belum
  memperbaiki ini — aman diabaikan; cek ulang saat nodemon merilis versi baru. Di hosting cukup
  `npm install --omit=dev` dan jalankan `node server.js`.
