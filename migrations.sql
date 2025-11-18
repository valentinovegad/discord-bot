-- migrations.sql — esquema base para Washington RP bot
-- Ejecuta este archivo completo para crear o actualizar las tablas requeridas.

-- ==================
-- Tabla DNI
-- ==================
CREATE TABLE IF NOT EXISTS dni (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  discord_id VARCHAR(32) NOT NULL,
  roblox_username VARCHAR(64) NOT NULL,
  nombre VARCHAR(64) NOT NULL,
  apellido VARCHAR(64) NOT NULL,
  fecha_nacimiento DATE NOT NULL,
  edad TINYINT UNSIGNED NOT NULL,
  tipo_sangre VARCHAR(5) NOT NULL,
  genero VARCHAR(16) NOT NULL,
  foto_url TEXT,
  estado ENUM('pendiente','aprobado','rechazado') NOT NULL DEFAULT 'aprobado',
  actualizado_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_dni_discord (discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Secuencia de casos PD
-- ==================
CREATE TABLE IF NOT EXISTS pd_case_seq (
  yr INT NOT NULL,
  n INT NOT NULL DEFAULT 0,
  PRIMARY KEY (yr)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Casos policiales y tablas relacionadas
-- ==================
CREATE TABLE IF NOT EXISTS pd_case (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_id VARCHAR(32) NOT NULL,
  sujeto_discord_id VARCHAR(32) NOT NULL,
  tipo VARCHAR(32) NOT NULL,
  severidad VARCHAR(16) NOT NULL,
  ubicacion VARCHAR(128),
  resumen TEXT,
  estado VARCHAR(16) NOT NULL DEFAULT 'abierto',
  creado_por VARCHAR(64) NOT NULL,
  creado_at BIGINT NOT NULL,
  actualizado_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pd_case_case_id (case_id),
  KEY idx_pd_case_sujeto (sujeto_discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pd_charge (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_id INT UNSIGNED NOT NULL,
  codigo VARCHAR(64) NOT NULL,
  descripcion VARCHAR(255) NOT NULL,
  nivel VARCHAR(32) NOT NULL,
  multa INT DEFAULT 0,
  carcel_min INT DEFAULT 0,
  puntos INT DEFAULT 0,
  creado_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_pd_charge_case (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pd_evidence (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  case_id INT UNSIGNED NOT NULL,
  tipo VARCHAR(32) NOT NULL,
  url TEXT,
  descripcion TEXT,
  subido_por VARCHAR(64),
  creado_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_pd_evidence_case (case_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pd_rapsheet (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_discord_id VARCHAR(32) NOT NULL,
  case_id VARCHAR(32) NOT NULL,
  titulo VARCHAR(128) NOT NULL,
  severidad VARCHAR(16) NOT NULL,
  estado VARCHAR(16) NOT NULL DEFAULT 'abierto',
  creado_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_pd_rapsheet_user (user_discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pd_audit_log (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_id VARCHAR(32) NOT NULL,
  entidad VARCHAR(32) NOT NULL,
  entidad_id VARCHAR(32) NOT NULL,
  accion VARCHAR(32) NOT NULL,
  diff_json JSON,
  creado_at BIGINT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Server banners y votaciones
-- ==================
CREATE TABLE IF NOT EXISTS server_banner (
  channel_id VARCHAR(32) NOT NULL,
  message_id VARCHAR(32),
  kind VARCHAR(32),
  updated_at BIGINT,
  PRIMARY KEY (channel_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS server_vote_tally (
  message_id VARCHAR(32) NOT NULL,
  yes_count INT NOT NULL DEFAULT 0,
  no_count INT NOT NULL DEFAULT 0,
  ends_at BIGINT,
  updated_at BIGINT,
  PRIMARY KEY (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS server_vote_state (
  message_id VARCHAR(32) NOT NULL,
  yes_count INT NOT NULL DEFAULT 0,
  no_count INT NOT NULL DEFAULT 0,
  ends_at BIGINT,
  updated_at BIGINT,
  PRIMARY KEY (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Licencias de conducir
-- ==================
CREATE TABLE IF NOT EXISTS driver_license (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  discord_id VARCHAR(32) NOT NULL,
  license_type ENUM('A','B','C') NOT NULL,
  issued_at BIGINT NOT NULL,
  expires_at BIGINT NOT NULL,
  status ENUM('valida','suspendida','revocada') NOT NULL DEFAULT 'valida',
  notes TEXT,
  PRIMARY KEY (id),
  UNIQUE KEY uq_driver_license_discord (discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Sistema de warnings
-- ==================
CREATE TABLE IF NOT EXISTS warnings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  target_discord_id VARCHAR(32) NOT NULL,
  moderator_discord_id VARCHAR(32) NOT NULL,
  severity ENUM('low','med','high') NOT NULL,
  reason TEXT,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_warnings_target (target_discord_id),
  KEY idx_warnings_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Tickets privados
-- ==================
CREATE TABLE IF NOT EXISTS tickets (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  opener_discord_id VARCHAR(32) NOT NULL,
  channel_id VARCHAR(32) NOT NULL,
  status ENUM('open','closed') NOT NULL DEFAULT 'open',
  created_at BIGINT NOT NULL,
  closed_at BIGINT,
  PRIMARY KEY (id),
  KEY idx_tickets_opener (opener_discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Verificación RP + Roblox
-- ==================
CREATE TABLE IF NOT EXISTS verifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  applicant_discord_id VARCHAR(32) NOT NULL,
  roblox_username VARCHAR(64) NOT NULL,
  q1 TEXT,
  q2 TEXT,
  q3 TEXT,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewer_discord_id VARCHAR(32),
  decided_at BIGINT,
  PRIMARY KEY (id),
  UNIQUE KEY uq_verification_applicant (applicant_discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==================
-- Solicitudes de roles (departamentos)
-- ==================
CREATE TABLE IF NOT EXISTS role_applications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  applicant_discord_id VARCHAR(32) NOT NULL,
  department VARCHAR(32) NOT NULL,
  q1 TEXT,
  q2 TEXT,
  q3 TEXT,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewer_discord_id VARCHAR(32),
  decided_at BIGINT,
  rejection_reason TEXT,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (id),
  KEY idx_role_app_status (status),
  KEY idx_role_app_applicant (applicant_discord_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
