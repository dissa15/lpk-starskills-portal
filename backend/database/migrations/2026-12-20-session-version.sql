-- ==========================================================
-- Migrasi 2026-12-20: kolom users.session_version
-- ----------------------------------------------------------
-- Token login membawa nomor versi sesi akun. Nomor ini dinaikkan saat admin keluar,
-- mengganti kata sandi, atau dinonaktifkan super_admin — semua token lama akun itu
-- langsung ditolak server (401), walau masa berlakunya belum habis.
-- Catatan: token yang dibuat sebelum migrasi tidak membawa versi, sehingga semua admin
-- yang sedang login diminta masuk ulang satu kali.
-- ==========================================================
ALTER TABLE users
    ADD COLUMN session_version INT NOT NULL DEFAULT 0 AFTER is_active;
