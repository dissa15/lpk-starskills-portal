USE lpk_starskills_db;

-- Kata sandi awal admin: <isi_sendiri>
-- Buat hash bcrypt untuk kata sandi pilihan Anda, lalu ganti nilai password_hash di bawah:
--   cd backend && node -e "console.log(require('bcryptjs').hashSync('KATA_SANDI_ANDA', 10))"
-- Jangan memakai hash contoh di bawah untuk server online; segera ganti kata sandi setelah login pertama.
SET @admin_id = UUID();
SET @prog_dm_id = UUID();
SET @prog_adm_id = UUID();

-- 1. Akun Super Admin awal untuk akses CMS
INSERT INTO users (id, name, email, password_hash, role, is_active)
VALUES (
    @admin_id,
    'Admin LPK Star Skills',
    'admin@lpkstarskills.id',
    '$2b$10$a2sdazLPr8k8Ovv569SnV.MHpB91Uy3D50oxyuRbGLypFcUYoUqhK',
    'super_admin',
    TRUE
);

-- 2. Pengaturan kontak dan profil dasar LPK (digunakan juga oleh tombol WA SIKA)
INSERT INTO site_settings (setting_key, setting_value, group_name, updated_by)
VALUES
    ('company_name', 'LPK Star Skills Innovations', 'general', @admin_id),
    ('company_address', 'Kabupaten Sidoarjo, Jawa Timur', 'contact', @admin_id),
    ('whatsapp_number', '6285551500993', 'contact', @admin_id),
    ('company_email', 'info@lpkstarskills.id', 'contact', @admin_id),
    ('hero_title', 'Tingkatkan Kompetensi Kerja Bersama LPK Star Skills Innovations', 'home', @admin_id),
    ('hero_subtitle', 'Lembaga pelatihan kerja berbasis praktik industri untuk mencetak talenta siap kerja dan berdaya saing.', 'home', @admin_id),
    -- Pita statistik beranda (urutan tampil). Program Pelatihan & Mitra Disnaker dihitung otomatis di website.
    ('home_statistik', '[{"id":"st-lulusan","value":1650,"label":"Lulusan"},{"id":"s1","value":"0","label":"Program Pelatihan"},{"id":"s3","value":"0","label":"Mitra Disnaker"},{"id":"s4","value":"100%","label":"Gratis & Bersertifikat BNSP"}]', 'home', @admin_id);

-- 3. Katalog program pelatihan awal (status published untuk tampil di halaman publik)
INSERT INTO training_programs (
    id, created_by, title, slug, description, requirements,
    duration, price, registration_type, is_recommended, recommendation_order, status
)
VALUES
    (
        @prog_dm_id,
        @admin_id,
        'Digital Marketing & Manajemen E-Commerce',
        'digital-marketing-manajemen-ecommerce',
        'Pelatihan intensif strategi pemasaran digital, optimasi media sosial, pembuatan konten promosi, hingga pengelolaan toko online siap jual.',
        'Minimal lulusan SMA/SMK sederajat, memiliki minat di bidang pemasaran digital, dan mampu mengoperasikan komputer dasar.',
        '2 Bulan (16 Pertemuan)',
        1500000.00,
        'internal',
        TRUE,
        1,
        'published'
    ),
    (
        @prog_adm_id,
        @admin_id,
        'Administrasi Perkantoran & Microsoft Office Profesional',
        'administrasi-perkantoran-microsoft-office',
        'Program penguasaan tata kelola dokumen perkantoran modern, pengolahan data Excel tingkat lanjut, korespondensi bisnis, dan presentasi profesional.',
        'Minimal lulusan SMA/SMK sederajat dan memiliki komitmen mengikuti sesi praktik hingga uji kompetensi.',
        '1,5 Bulan (12 Pertemuan)',
        1200000.00,
        'internal',
        TRUE,
        2,
        'published'
    );

-- 4. Data statistik tahunan (ditandai is_dummy = TRUE sebagai data simulasi awal)
INSERT INTO yearly_statistics (
    updated_by, year, instructor_total, participant_total,
    applicant_total, graduate_total, is_dummy
)
VALUES (
    @admin_id,
    2025,
    12,
    240,
    310,
    225,
    TRUE
);

-- 5. Contoh testimoni alumni terhubung ke program pelatihan
INSERT INTO testimonials (
    created_by, training_program_id, alumni_name, graduation_year,
    title, story, achievement, is_published, display_order
)
VALUES (
    @admin_id,
    @prog_dm_id,
    'Rizky Pratama',
    2025,
    'Dari Pemula Menjadi Spesialis Konten Digital',
    'Materi praktiknya langsung sesuai kebutuhan industri di Sidoarjo dan Surabaya. Instruktur membimbing dari nol sampai portofolio siap dilamar ke perusahaan.',
    'Diterima sebagai Digital Marketing Staff',
    TRUE,
    1
);

-- 6. Contoh artikel berita untuk halaman beranda
INSERT INTO news_articles (
    author_id, content_type, title, slug, category,
    excerpt, content, status, show_at_home, published_at
)
VALUES (
    @admin_id,
    'news',
    'Pembukaan Pendaftaran Pelatihan Keterampilan Kerja Batch Terbaru',
    'pembukaan-pendaftaran-pelatihan-batch-terbaru',
    'Pengumuman',
    'LPK Star Skills Innovations membuka kesempatan bagi masyarakat umum dan lulusan baru untuk mengikuti pelatihan vokasi siap kerja.',
    'LPK Star Skills Innovations kembali membuka pendaftaran program pelatihan keterampilan kerja untuk kelas reguler dan akhir pekan. Calon peserta dapat memilih program Digital Marketing maupun Administrasi Perkantoran langsung melalui formulir pendaftaran di portal ini.',
    'published',
    TRUE,
    CURRENT_TIMESTAMP
);