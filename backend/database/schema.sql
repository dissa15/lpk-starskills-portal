USE lpk_starskills_db;

-- ==========================================================
-- 1. BERSIHKAN TABEL LAMA & TABEL JIKA SUDAH ADA (URUTAN AMAN)
-- ==========================================================
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS riwayat_chat;
DROP TABLE IF EXISTS pendaftaran;
DROP TABLE IF EXISTS program_pelatihan;

DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS chat_sessions;
DROP TABLE IF EXISTS testimonials;
DROP TABLE IF EXISTS registrations;
DROP TABLE IF EXISTS yearly_statistics;
DROP TABLE IF EXISTS partners;
DROP TABLE IF EXISTS documentations;
DROP TABLE IF EXISTS instructors;
DROP TABLE IF EXISTS news_articles;
DROP TABLE IF EXISTS training_programs;
DROP TABLE IF EXISTS site_settings;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ==========================================================
-- 2. TABEL AUTENTIKASI INTERNAL (ADMIN & STAF)
-- ==========================================================
CREATE TABLE users (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 3. PENGATURAN PROFIL & KONTAK WEBSITE LPK
-- ==========================================================
CREATE TABLE site_settings (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    setting_key VARCHAR(100) NOT NULL,
    setting_value TEXT NULL,
    group_name VARCHAR(50) NOT NULL DEFAULT 'general',
    updated_by CHAR(36) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_site_settings_key (setting_key),
    INDEX idx_site_settings_group (group_name),
    CONSTRAINT fk_site_settings_updated_by
        FOREIGN KEY (updated_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 4. KATALOG PROGRAM PELATIHAN
-- ==========================================================
CREATE TABLE training_programs (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    created_by CHAR(36) NULL,
    title VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL,
    description TEXT NOT NULL,
    requirements TEXT NULL,
    duration VARCHAR(100) NULL,
    price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cover_image_url VARCHAR(500) NULL,
    registration_type ENUM('internal', 'gform') NOT NULL DEFAULT 'internal',
    gform_url VARCHAR(500) NULL,
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    is_recommended BOOLEAN NOT NULL DEFAULT FALSE,
    recommendation_order INT NOT NULL DEFAULT 0,
    status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_programs_slug (slug),
    INDEX idx_programs_status_rec (status, is_recommended, recommendation_order),
    CONSTRAINT fk_programs_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 5. FORM PENDAFTARAN PESERTA PUBLIK
-- ==========================================================
CREATE TABLE registrations (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    training_program_id CHAR(36) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(25) NOT NULL,
    education_level VARCHAR(100) NULL,
    motivation TEXT NULL,
    notes TEXT NULL,
    status ENUM('pending', 'reviewed', 'accepted', 'rejected') NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_registrations_program (training_program_id),
    INDEX idx_registrations_status (status),
    CONSTRAINT fk_registrations_program
        FOREIGN KEY (training_program_id) REFERENCES training_programs(id)
        ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 6. TESTIMONI & KISAH ALUMNI
-- ==========================================================
CREATE TABLE testimonials (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    created_by CHAR(36) NULL,
    training_program_id CHAR(36) NULL,
    alumni_name VARCHAR(150) NOT NULL,
    graduation_year INT NULL,
    title VARCHAR(200) NULL,
    story TEXT NOT NULL,
    achievement VARCHAR(200) NULL,
    photo_url VARCHAR(500) NULL,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_testimonials_pub_order (is_published, display_order),
    CONSTRAINT fk_testimonials_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_testimonials_program
        FOREIGN KEY (training_program_id) REFERENCES training_programs(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 7. BERITA, ARTIKEL & TREN KARIR
-- ==========================================================
CREATE TABLE news_articles (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    author_id CHAR(36) NULL,
    content_type ENUM('article', 'news', 'career_trend') NOT NULL DEFAULT 'article',
    title VARCHAR(250) NOT NULL,
    slug VARCHAR(270) NOT NULL,
    category VARCHAR(100) NULL,
    excerpt TEXT NULL,
    content LONGTEXT NULL,
    external_url VARCHAR(500) NULL,
    source_name VARCHAR(150) NULL,
    cover_image_url VARCHAR(500) NULL,
    status ENUM('draft', 'published', 'archived') NOT NULL DEFAULT 'draft',
    show_at_home BOOLEAN NOT NULL DEFAULT FALSE,
    published_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_news_slug (slug),
    INDEX idx_news_status_home (status, show_at_home, published_at),
    CONSTRAINT fk_news_author
        FOREIGN KEY (author_id) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 8. PROFIL PENGAJAR / INSTRUKTUR & STAF
-- ==========================================================
CREATE TABLE instructors (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    created_by CHAR(36) NULL,
    full_name VARCHAR(150) NOT NULL,
    position VARCHAR(120) NOT NULL,
    expertise VARCHAR(200) NULL,
    bio TEXT NULL,
    photo_url VARCHAR(500) NULL,
    metric_percentage DECIMAL(5, 2) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_instructors_active_order (is_active, display_order),
    CONSTRAINT fk_instructors_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 9. GALERI & DOKUMENTASI KEGIATAN
-- ==========================================================
CREATE TABLE documentations (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    created_by CHAR(36) NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    activity_date DATE NULL,
    thumbnail_url VARCHAR(500) NOT NULL,
    drive_url VARCHAR(500) NULL,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_documentations_order (display_order, activity_date),
    CONSTRAINT fk_documentations_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 10. MITRA KERJA SAMA (PARTNERS)
-- ==========================================================
CREATE TABLE partners (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    created_by CHAR(36) NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    logo_url VARCHAR(500) NOT NULL,
    website_url VARCHAR(500) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_partners_active_order (is_active, display_order),
    CONSTRAINT fk_partners_created_by
        FOREIGN KEY (created_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 11. STATISTIK TAHUNAN LPK
-- ==========================================================
CREATE TABLE yearly_statistics (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    updated_by CHAR(36) NULL,
    year INT NOT NULL,
    instructor_total INT NOT NULL DEFAULT 0,
    participant_total INT NOT NULL DEFAULT 0,
    applicant_total INT NOT NULL DEFAULT 0,
    graduate_total INT NOT NULL DEFAULT 0,
    is_dummy BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_yearly_stats_year (year),
    CONSTRAINT fk_yearly_stats_updated_by
        FOREIGN KEY (updated_by) REFERENCES users(id)
        ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==========================================================
-- 12. SESI & RIWAYAT CHATBOT AI ("SIKA")
-- ==========================================================
CREATE TABLE chat_sessions (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    visitor_key VARCHAR(100) NOT NULL,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_chat_sessions_visitor (visitor_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chat_messages (
    id CHAR(36) NOT NULL DEFAULT (UUID()),
    chat_session_id CHAR(36) NOT NULL,
    sender_type ENUM('user', 'bot') NOT NULL,
    message_text TEXT NOT NULL,
    action VARCHAR(50) NULL,
    intent_category VARCHAR(100) NULL,
    ai_model VARCHAR(100) NULL,
    sent_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_chat_messages_session_time (chat_session_id, sent_at),
    CONSTRAINT fk_chat_messages_session
        FOREIGN KEY (chat_session_id) REFERENCES chat_sessions(id)
        ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;