-- =============================================================================
-- Base MySQL « certificat » — schéma aligné sur l’ancien modèle SQLAlchemy
-- Usage (exemple) :
--   mysql -u root -p < database/init_certificat.sql
-- =============================================================================

CREATE DATABASE IF NOT EXISTS certificat
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'certificat'@'localhost' IDENTIFIED BY 'certificat_pwd';
GRANT ALL PRIVILEGES ON certificat.* TO 'certificat'@'localhost';
FLUSH PRIVILEGES;

USE certificat;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS blockchain_certificate_reads;
DROP TABLE IF EXISTS login_logs;
DROP TABLE IF EXISTS verify_certificate;
DROP TABLE IF EXISTS certificates;
DROP TABLE IF EXISTS pdf_extractions;
DROP TABLE IF EXISTS schools;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS admins;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  email VARCHAR(128) NOT NULL UNIQUE,
  password VARCHAR(128) NOT NULL,
  first_name VARCHAR(128) NULL,
  last_name VARCHAR(128) NULL,
  profile_url VARCHAR(255) NULL,
  phone_number VARCHAR(20) NULL,
  about_profile VARCHAR(255) NULL,
  role VARCHAR(20) NULL DEFAULT 'user',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE schools (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  email VARCHAR(128) NOT NULL UNIQUE,
  password VARCHAR(128) NOT NULL,
  school_name VARCHAR(128) NULL,
  school_location VARCHAR(128) NULL,
  role VARCHAR(20) NULL DEFAULT 'school',
  profile_url VARCHAR(255) NULL,
  about_profile VARCHAR(650) NULL,
  phone_number VARCHAR(20) NULL,
  user_id VARCHAR(60) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_schools_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE admins (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  username VARCHAR(128) NOT NULL,
  password VARCHAR(128) NOT NULL,
  email VARCHAR(128) NOT NULL UNIQUE,
  is_superadmin TINYINT(1) NOT NULL DEFAULT 0,
  role VARCHAR(20) NULL DEFAULT 'admin',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE pdf_extractions (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  pdf_url VARCHAR(512) NOT NULL,
  user_id VARCHAR(60) NULL,
  extracted_data JSON NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_pdf_extractions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE certificates (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  student_name VARCHAR(128) NOT NULL,
  student_email VARCHAR(128) NOT NULL,
  school_name VARCHAR(128) NULL,
  school_major VARCHAR(128) NULL,
  school_department VARCHAR(128) NULL,
  school_location VARCHAR(128) NULL,
  verified_certificate TINYINT(1) NOT NULL DEFAULT 0,
  certificate_hash VARCHAR(128) NULL,
  certificate_pdf_url VARCHAR(512) NULL,
  pdf_extraction_id VARCHAR(60) NULL,
  completion_data DATETIME(6) NULL,
  user_id VARCHAR(60) NULL,
  school_id VARCHAR(60) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_certificates_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_certificates_school FOREIGN KEY (school_id) REFERENCES schools (id) ON DELETE SET NULL,
  CONSTRAINT fk_certificates_pdf_extraction FOREIGN KEY (pdf_extraction_id) REFERENCES pdf_extractions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE login_logs (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  email VARCHAR(128) NOT NULL,
  role_attempted VARCHAR(20) NOT NULL,
  success TINYINT(1) NOT NULL DEFAULT 0,
  account_id VARCHAR(60) NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  message VARCHAR(255) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_login_logs_email (email),
  INDEX idx_login_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blockchain_certificate_reads (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  certificate_hash VARCHAR(128) NOT NULL,
  student_name VARCHAR(128) NULL,
  school_name VARCHAR(128) NULL,
  school_major VARCHAR(128) NULL,
  school_department VARCHAR(128) NULL,
  certificate_verify TINYINT(1) NULL,
  success TINYINT(1) NOT NULL DEFAULT 1,
  error_message VARCHAR(512) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  INDEX idx_bcr_hash (certificate_hash),
  INDEX idx_bcr_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE verify_certificate (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  certificate_status ENUM('verified', 'pending', 'unverified') NOT NULL DEFAULT 'unverified',
  user_id VARCHAR(60) NULL,
  school_id VARCHAR(60) NULL,
  certificate_id VARCHAR(60) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_verify_certificate FOREIGN KEY (certificate_id) REFERENCES certificates (id) ON DELETE CASCADE,
  CONSTRAINT fk_verify_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_verify_school FOREIGN KEY (school_id) REFERENCES schools (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_certificates_user ON certificates (user_id);
CREATE INDEX idx_certificates_school ON certificates (school_id);
CREATE INDEX idx_verify_certificate_cert ON verify_certificate (certificate_id);
