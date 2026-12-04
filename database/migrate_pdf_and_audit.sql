-- Migration pour bases « certificat » déjà créées (sans réinitialiser les données)
-- Usage : mysql -u root -p certificat < database/migrate_pdf_and_audit.sql

USE certificat;

SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS pdf_extractions (
  id VARCHAR(60) NOT NULL PRIMARY KEY,
  pdf_url VARCHAR(512) NOT NULL,
  user_id VARCHAR(60) NULL,
  extracted_data JSON NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  CONSTRAINT fk_pdf_extractions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_logs (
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

CREATE TABLE IF NOT EXISTS blockchain_certificate_reads (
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

SET @col_pdf_url := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'certificates' AND COLUMN_NAME = 'certificate_pdf_url'
);
SET @sql_pdf_url := IF(
  @col_pdf_url = 0,
  'ALTER TABLE certificates ADD COLUMN certificate_pdf_url VARCHAR(512) NULL AFTER certificate_hash',
  'SELECT 1'
);
PREPARE stmt FROM @sql_pdf_url;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @col_pdf_ext := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'certificates' AND COLUMN_NAME = 'pdf_extraction_id'
);
SET @sql_pdf_ext := IF(
  @col_pdf_ext = 0,
  'ALTER TABLE certificates ADD COLUMN pdf_extraction_id VARCHAR(60) NULL AFTER certificate_pdf_url',
  'SELECT 1'
);
PREPARE stmt FROM @sql_pdf_ext;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @fk_pdf_ext := (
  SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'certificates' AND CONSTRAINT_NAME = 'fk_certificates_pdf_extraction'
);
SET @sql_fk := IF(
  @fk_pdf_ext = 0,
  'ALTER TABLE certificates ADD CONSTRAINT fk_certificates_pdf_extraction FOREIGN KEY (pdf_extraction_id) REFERENCES pdf_extractions (id) ON DELETE SET NULL',
  'SELECT 1'
);
PREPARE stmt FROM @sql_fk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET FOREIGN_KEY_CHECKS = 1;
