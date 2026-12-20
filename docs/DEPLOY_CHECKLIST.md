# Checklist sebelum website LPK Star Skills online

Centang semua butir sebelum website dipasang di hosting.

## Data
- [ ] Hapus testimoni contoh: 9 testimoni berlabel **"[TES]"** dan 7 testimoni fiktif
      (urutan tampil 901–907) di Admin → Testimoni. Simpan dulu cadangan database.

- [ ] Pindahkan isi "Apa itu" & "Visi Misi" ke server: buka **Admin → Profil** di browser yang
      dulu dipakai mengedit profil, lalu klik **"Simpan ke server"** pada pemberitahuan yang muncul.
      (Sebelumnya isi ini hanya tersimpan di browser admin dan tidak terlihat pengunjung.)

## Akun & rahasia
- [ ] Kata sandi admin sudah diganti dan tidak memakai hash contoh dari `backend/database/seed.sql`.
- [ ] **Cabut (revoke) token bot Telegram lama** lewat @BotFather (`/revoke`), lalu isi token baru
      di `telegram_bot/.env`. Token lama pernah tertempel di luar file `.env`.
- [ ] `JWT_SECRET` di backend hosting panjang & acak (bukan nilai yang dipakai saat pengembangan).
- [ ] File `.env` tidak ikut ter-upload ke repo maupun ke hosting publik.

## Layanan AI (SIKA)
- [ ] Isi `INTERNAL_API_KEY` (acak, panjang) di layanan AI dan nilai **yang sama** di
      `AI_INTERNAL_KEY` pada backend.
- [ ] Setel `SIKA_ENV=production` di layanan AI (tanpa kunci, layanan menolak semua permintaan).
- [ ] Layanan AI hanya bisa diakses oleh backend (tidak dibuka langsung ke publik).

## Database
- [ ] Buat **user database khusus** (bukan `root`) dengan kata sandi kuat dan hak hanya untuk
      database `lpk_starskills_db`; isi `DB_USER`/`DB_PASS` di backend hosting.
- [ ] Jalankan migrasi di `backend/database/migrations/` yang belum dijalankan.
- [ ] Jadwalkan backup database berkala.

## Server & jaringan
- [ ] Website, backend, dan layanan AI memakai **HTTPS**.
- [ ] Batasi CORS backend ke domain website resmi.
- [ ] Bila backend di balik proxy/hosting, setel `app.set('trust proxy', ...)` agar batas percobaan
      login membaca IP pengunjung dengan benar.
- [ ] Aktifkan header keamanan di hosting frontend (CSP, HSTS).
