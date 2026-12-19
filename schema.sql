-- =====================================================================
-- CIVIC REPORTING PLATFORM - MySQL 8.0+ SCHEMA
-- Engine: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_0900_ai_ci
--
-- Storage model:
--   MySQL  -> all structured data + pointers to files
--   Drive  -> binary blobs only (photos, video, docs)
--   App    -> proxies every media read; Drive is never linked publicly
-- =====================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 1;


-- =====================================================================
-- SECTION 1: GEOGRAPHY MASTER DATA
-- Loaded once, updated rarely. Drives routing + aggregation.
-- =====================================================================

CREATE TABLE geo_state (
  id              SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code            VARCHAR(8)   NOT NULL,          -- 'DL', 'MH', 'KA'
  name            VARCHAR(100) NOT NULL,
  name_hi         VARCHAR(100) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_state_code (code)
) ENGINE=InnoDB;

CREATE TABLE geo_district (
  id              MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
  state_id        SMALLINT UNSIGNED NOT NULL,
  lgd_code        VARCHAR(16)  NULL,              -- Local Govt Directory code
  name            VARCHAR(120) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_district_state (state_id),
  CONSTRAINT fk_district_state FOREIGN KEY (state_id) REFERENCES geo_state(id)
) ENGINE=InnoDB;

-- Urban Local Body (municipal corporation / council / panchayat)
CREATE TABLE geo_ulb (
  id              MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
  district_id     MEDIUMINT UNSIGNED NOT NULL,
  lgd_code        VARCHAR(16)  NULL,
  name            VARCHAR(160) NOT NULL,
  ulb_type        ENUM('corporation','council','panchayat','cantonment','other')
                    NOT NULL DEFAULT 'other',
  -- Tier of service this platform can offer for this ULB
  routing_tier    TINYINT UNSIGNED NOT NULL DEFAULT 0,   -- 0=record, 1=escalation-assist, 2=direct routing
  open311_endpoint VARCHAR(255) NULL,
  boundary        GEOMETRY SRID 4326 NULL,               -- polygon, nullable at launch
  PRIMARY KEY (id),
  KEY idx_ulb_district (district_id),
  SPATIAL KEY sx_ulb_boundary (boundary),
  CONSTRAINT fk_ulb_district FOREIGN KEY (district_id) REFERENCES geo_district(id)
) ENGINE=InnoDB;

CREATE TABLE geo_ward (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  ulb_id          MEDIUMINT UNSIGNED NOT NULL,
  ward_no         VARCHAR(16)  NOT NULL,
  name            VARCHAR(160) NULL,
  zone            VARCHAR(120) NULL,
  boundary        GEOMETRY SRID 4326 NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_ward (ulb_id, ward_no),
  SPATIAL KEY sx_ward_boundary (boundary),
  CONSTRAINT fk_ward_ulb FOREIGN KEY (ulb_id) REFERENCES geo_ulb(id)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 2: CATEGORY + ROUTING MASTER DATA
-- =====================================================================

CREATE TABLE category (
  id                  SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  parent_id           SMALLINT UNSIGNED NULL,
  slug                VARCHAR(64)  NOT NULL,      -- 'pothole', 'streetlight-out'
  name_en             VARCHAR(120) NOT NULL,
  name_hi             VARCHAR(120) NULL,
  requires_photo      TINYINT(1)   NOT NULL DEFAULT 1,
  is_public_default   TINYINT(1)   NOT NULL DEFAULT 1,   -- 0 for healthcare/education later
  default_sla_days    SMALLINT UNSIGNED NOT NULL DEFAULT 21,
  dedupe_radius_m     SMALLINT UNSIGNED NOT NULL DEFAULT 75,
  recurrence_window_d SMALLINT UNSIGNED NOT NULL DEFAULT 90,
  is_active           TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order          SMALLINT     NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_category_slug (slug),
  KEY idx_category_parent (parent_id),
  CONSTRAINT fk_category_parent FOREIGN KEY (parent_id) REFERENCES category(id)
) ENGINE=InnoDB;

CREATE TABLE department (
  id              MEDIUMINT UNSIGNED NOT NULL AUTO_INCREMENT,
  ulb_id          MEDIUMINT UNSIGNED NULL,        -- NULL = state/central level
  state_id        SMALLINT UNSIGNED NULL,
  name            VARCHAR(200) NOT NULL,
  level           ENUM('central','state','district','ulb') NOT NULL,
  cpgrams_code    VARCHAR(64)  NULL,              -- for escalation-assist prefill
  contact_email   VARCHAR(255) NULL,
  contact_phone   VARCHAR(32)  NULL,
  PRIMARY KEY (id),
  KEY idx_dept_ulb (ulb_id),
  KEY idx_dept_state (state_id)
) ENGINE=InnoDB;

-- The routing engine's lookup table: category x place -> who owns it
CREATE TABLE routing_rule (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id     SMALLINT UNSIGNED NOT NULL,
  ulb_id          MEDIUMINT UNSIGNED NULL,        -- NULL = fallback for whole state
  state_id        SMALLINT UNSIGNED NULL,
  department_id   MEDIUMINT UNSIGNED NOT NULL,
  escalation_channel ENUM('cpgrams','open311','email','app_deeplink','manual')
                    NOT NULL DEFAULT 'cpgrams',
  channel_config  JSON NULL,                      -- deeplink URL, form field map, etc.
  sla_days        SMALLINT UNSIGNED NULL,         -- overrides category default
  priority        TINYINT UNSIGNED NOT NULL DEFAULT 100,  -- lower wins
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  KEY idx_rule_lookup (category_id, ulb_id, is_active),
  KEY idx_rule_state (category_id, state_id, is_active),
  CONSTRAINT fk_rule_category FOREIGN KEY (category_id) REFERENCES category(id),
  CONSTRAINT fk_rule_dept     FOREIGN KEY (department_id) REFERENCES department(id)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 3: IDENTITY
-- PII isolated in its own table so a DPDP deletion request is one DELETE.
-- =====================================================================

CREATE TABLE app_user (
  id                  BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id           CHAR(36) NOT NULL,              -- UUID, used in URLs
  mobile_hash         CHAR(64) NOT NULL,              -- HMAC-SHA256(mobile, pepper) - lookup key
  email_hash          CHAR(64) NOT NULL,              -- HMAC-SHA256(lowercase(email), pepper) - login key
  password_hash       VARCHAR(255) NOT NULL,          -- Argon2id / bcrypt password hash
  display_name        VARCHAR(60)  NULL,
  default_anonymous   TINYINT(1)   NOT NULL DEFAULT 0,
  preferred_lang      CHAR(2)      NOT NULL DEFAULT 'en',
  trust_score         DECIMAL(5,2) NOT NULL DEFAULT 50.00,
  reports_verified_ok INT UNSIGNED NOT NULL DEFAULT 0,
  reports_rejected    INT UNSIGNED NOT NULL DEFAULT 0,
  status              ENUM('active','restricted','blocked','deleted')
                        NOT NULL DEFAULT 'active',
  created_at          DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_active_at      DATETIME(3) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_user_public (public_id),
  UNIQUE KEY uk_user_mobile_hash (mobile_hash),
  UNIQUE KEY uk_user_email_hash (email_hash),
  KEY idx_user_status (status)
) ENGINE=InnoDB;

-- Separate table. Encrypted at rest. Dropped on erasure request.
CREATE TABLE user_pii (
  user_id         BIGINT UNSIGNED NOT NULL,
  mobile_enc      VARBINARY(255) NOT NULL,        -- AES-256-GCM, key in KMS/env
  email_enc       VARBINARY(255) NOT NULL,        -- AES-256-GCM, key in KMS/env
  address_enc     VARBINARY(512) NULL,            -- AES-256-GCM, key in KMS/env
  updated_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                    ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (user_id),
  CONSTRAINT fk_pii_user FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE auth_otp (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  mobile_hash     CHAR(64) NOT NULL,
  code_hash       CHAR(64) NOT NULL,
  attempts        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at      DATETIME(3) NOT NULL,
  consumed_at     DATETIME(3) NULL,
  request_ip_hash CHAR(64) NULL,
  created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_otp_lookup (mobile_hash, expires_at)
) ENGINE=InnoDB;

CREATE TABLE user_session (
  id              CHAR(36) NOT NULL,
  user_id         BIGINT UNSIGNED NOT NULL,
  refresh_hash    CHAR(64) NOT NULL,
  user_agent      VARCHAR(255) NULL,
  issued_at       DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  expires_at      DATETIME(3) NOT NULL,
  revoked_at      DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY idx_session_user (user_id, expires_at),
  CONSTRAINT fk_session_user FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- DPDP Act 2023: record what the user consented to, and when
CREATE TABLE consent_record (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NOT NULL,
  purpose         VARCHAR(64) NOT NULL,           -- 'publish_report','notify_sms','share_authority'
  granted         TINYINT(1) NOT NULL,
  policy_version  VARCHAR(16) NOT NULL,
  recorded_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_consent_user (user_id, purpose, recorded_at),
  CONSTRAINT fk_consent_user FOREIGN KEY (user_id) REFERENCES app_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 4: MEDIA
-- One table owns every blob. Storage provider is a column, not an
-- assumption -- this is what lets you leave Drive without a migration.
-- =====================================================================

CREATE TABLE media_asset (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id         CHAR(36) NOT NULL,
  uploaded_by       BIGINT UNSIGNED NULL,

  -- WHERE the bytes live
  storage_provider  ENUM('gdrive','s3','r2','local') NOT NULL DEFAULT 'gdrive',
  storage_key       VARCHAR(512) NOT NULL,        -- Drive fileId, or S3 object key
  storage_path      VARCHAR(512) NULL,            -- human-readable mirror of the folder path

  -- WHAT the bytes are
  variant           ENUM('original','public','thumb') NOT NULL DEFAULT 'original',
  parent_asset_id   BIGINT UNSIGNED NULL,         -- derived variants point at the original
  mime_type         VARCHAR(64)  NOT NULL,
  byte_size         INT UNSIGNED NOT NULL,
  width_px          SMALLINT UNSIGNED NULL,
  height_px         SMALLINT UNSIGNED NULL,
  sha256            CHAR(64) NOT NULL,            -- duplicate-image / reuse-fraud detection

  -- Provenance (the evidence layer)
  exif_captured_at  DATETIME(3) NULL,
  exif_lat          DECIMAL(10,7) NULL,
  exif_lng          DECIMAL(10,7) NULL,
  exif_stripped     TINYINT(1) NOT NULL DEFAULT 0,  -- 1 for 'public' variants
  blur_applied      TINYINT(1) NOT NULL DEFAULT 0,  -- faces / plates

  scan_status       ENUM('pending','clean','flagged','rejected') NOT NULL DEFAULT 'pending',
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  deleted_at        DATETIME(3) NULL,

  PRIMARY KEY (id),
  UNIQUE KEY uk_media_public (public_id),
  KEY idx_media_sha (sha256),
  KEY idx_media_parent (parent_asset_id),
  KEY idx_media_scan (scan_status, created_at)
) ENGINE=InnoDB;

-- Link table: any entity can own media without polymorphic FKs
CREATE TABLE media_link (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  asset_id      BIGINT UNSIGNED NOT NULL,
  owner_type    ENUM('report','verification','escalation','official_response') NOT NULL,
  owner_id      BIGINT UNSIGNED NOT NULL,
  sort_order    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uk_media_link (owner_type, owner_id, asset_id),
  KEY idx_link_asset (asset_id),
  CONSTRAINT fk_link_asset FOREIGN KEY (asset_id) REFERENCES media_asset(id)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 5: REPORTS - the core entity
-- =====================================================================

CREATE TABLE report (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_ref        VARCHAR(20) NOT NULL,         -- 'CR-2026-8H3K9Q' shown to citizens
  reporter_id       BIGINT UNSIGNED NULL,         -- NULL if user later erased
  category_id       SMALLINT UNSIGNED NOT NULL,

  title             VARCHAR(160) NULL,
  description       TEXT NULL,
  description_lang  CHAR(2) NOT NULL DEFAULT 'en',

  -- Location: both forms. POINT for spatial queries, decimals for portability.
  location          POINT SRID 4326 NOT NULL,
  lat               DECIMAL(10,7) NOT NULL,
  lng               DECIMAL(10,7) NOT NULL,
  accuracy_m        SMALLINT UNSIGNED NULL,
  geohash7          CHAR(7) NOT NULL,             -- ~150m bucket, cheap dedupe prefilter
  address_text      VARCHAR(300) NULL,            -- reverse-geocoded, display only

  state_id          SMALLINT UNSIGNED NULL,
  district_id       MEDIUMINT UNSIGNED NULL,
  ulb_id            MEDIUMINT UNSIGNED NULL,
  ward_id           INT UNSIGNED NULL,

  status            ENUM('draft','pending_moderation','open','escalated',
                         'claimed_fixed','verified_fixed','verified_broken',
                         'recurring','rejected','withdrawn') NOT NULL DEFAULT 'draft',
  visibility        ENUM('public','private','redacted') NOT NULL DEFAULT 'public',
  is_anonymous      TINYINT(1) NOT NULL DEFAULT 0,

  cluster_id        BIGINT UNSIGNED NULL,
  duplicate_of_id   BIGINT UNSIGNED NULL,

  -- Denormalised counters (maintained by app, not triggers)
  support_count     INT UNSIGNED NOT NULL DEFAULT 0,
  verify_fixed_ct   INT UNSIGNED NOT NULL DEFAULT 0,
  verify_broken_ct  INT UNSIGNED NOT NULL DEFAULT 0,
  media_count       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  recurrence_count  SMALLINT UNSIGNED NOT NULL DEFAULT 0,

  sla_due_at        DATETIME(3) NULL,
  first_escalated_at DATETIME(3) NULL,
  resolved_at       DATETIME(3) NULL,

  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                      ON UPDATE CURRENT_TIMESTAMP(3),
  deleted_at        DATETIME(3) NULL,

  PRIMARY KEY (id),
  UNIQUE KEY uk_report_ref (public_ref),
  SPATIAL KEY sx_report_location (location),
  KEY idx_report_feed      (status, visibility, created_at DESC),
  KEY idx_report_dedupe    (geohash7, category_id, status),
  KEY idx_report_ulb       (ulb_id, category_id, status, created_at DESC),
  KEY idx_report_ward      (ward_id, status),
  KEY idx_report_reporter  (reporter_id, created_at DESC),
  KEY idx_report_sla       (status, sla_due_at),
  KEY idx_report_cluster   (cluster_id),
  CONSTRAINT fk_report_category FOREIGN KEY (category_id) REFERENCES category(id),
  CONSTRAINT fk_report_reporter FOREIGN KEY (reporter_id) REFERENCES app_user(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- "Me too" - never creates a duplicate report
CREATE TABLE report_support (
  report_id     BIGINT UNSIGNED NOT NULL,
  user_id       BIGINT UNSIGNED NOT NULL,
  created_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (report_id, user_id),
  KEY idx_support_user (user_id),
  CONSTRAINT fk_support_report FOREIGN KEY (report_id) REFERENCES report(id) ON DELETE CASCADE,
  CONSTRAINT fk_support_user   FOREIGN KEY (user_id)   REFERENCES app_user(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE report_cluster (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_id       SMALLINT UNSIGNED NOT NULL,
  ulb_id            MEDIUMINT UNSIGNED NULL,
  centroid          POINT SRID 4326 NOT NULL,
  member_count      INT UNSIGNED NOT NULL DEFAULT 0,
  first_reported_at DATETIME(3) NOT NULL,
  last_reported_at  DATETIME(3) NOT NULL,
  label             VARCHAR(200) NULL,
  PRIMARY KEY (id),
  SPATIAL KEY sx_cluster_centroid (centroid),
  KEY idx_cluster_ulb (ulb_id, category_id)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 6: AUDIT TRAIL (append-only, hash-chained)
-- This is the product's spine. Never UPDATE or DELETE rows here.
-- =====================================================================

CREATE TABLE report_event (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id       BIGINT UNSIGNED NOT NULL,
  seq_no          INT UNSIGNED NOT NULL,          -- 1,2,3... per report
  event_type      VARCHAR(48) NOT NULL,           -- 'created','escalated','claimed_fixed',...
  from_status     VARCHAR(24) NULL,
  to_status       VARCHAR(24) NULL,
  actor_type      ENUM('citizen','moderator','system','authority') NOT NULL,
  actor_id        BIGINT UNSIGNED NULL,
  payload         JSON NULL,
  prev_hash       CHAR(64) NULL,
  row_hash        CHAR(64) NOT NULL,              -- SHA256(prev_hash || canonical(row))
  occurred_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_event_seq (report_id, seq_no),
  KEY idx_event_report (report_id, occurred_at),
  KEY idx_event_type (event_type, occurred_at),
  CONSTRAINT fk_event_report FOREIGN KEY (report_id) REFERENCES report(id)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 7: ESCALATION
-- =====================================================================

CREATE TABLE escalation (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id         BIGINT UNSIGNED NOT NULL,
  tier              TINYINT UNSIGNED NOT NULL DEFAULT 1,
  channel           ENUM('cpgrams','open311','email','app_deeplink','rti','manual') NOT NULL,
  department_id     MEDIUMINT UNSIGNED NULL,
  routing_rule_id   INT UNSIGNED NULL,

  external_ref      VARCHAR(64) NULL,             -- CPGRAMS registration ID, Open311 service_request_id
  external_url      VARCHAR(500) NULL,
  submitted_by      ENUM('citizen','platform') NOT NULL DEFAULT 'citizen',
  submitted_payload JSON NULL,                    -- what was actually sent / drafted

  filed_at          DATETIME(3) NULL,
  ack_at            DATETIME(3) NULL,
  sla_due_at        DATETIME(3) NULL,
  sla_breached      TINYINT(1) NOT NULL DEFAULT 0,
  outcome           ENUM('pending','acknowledged','responded','closed_by_authority',
                         'no_response','rejected') NOT NULL DEFAULT 'pending',
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_esc_report (report_id, tier),
  KEY idx_esc_sla (outcome, sla_due_at),
  KEY idx_esc_extref (external_ref),
  CONSTRAINT fk_esc_report FOREIGN KEY (report_id) REFERENCES report(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE official_response (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  escalation_id   BIGINT UNSIGNED NOT NULL,
  response_text   TEXT NULL,
  claims_resolved TINYINT(1) NOT NULL DEFAULT 0,
  source          ENUM('portal','email','sms','citizen_uploaded','api') NOT NULL,
  received_at     DATETIME(3) NOT NULL,
  recorded_at     DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_resp_esc (escalation_id),
  CONSTRAINT fk_resp_esc FOREIGN KEY (escalation_id) REFERENCES escalation(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 8: VERIFICATION - the accountability layer
-- =====================================================================

CREATE TABLE verification (
  id                BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  report_id         BIGINT UNSIGNED NOT NULL,
  user_id           BIGINT UNSIGNED NULL,
  verdict           ENUM('fixed','still_broken','partially_fixed') NOT NULL,
  comment           VARCHAR(500) NULL,

  -- Proof-of-fix geometry check
  lat               DECIMAL(10,7) NULL,
  lng               DECIMAL(10,7) NULL,
  distance_from_report_m SMALLINT UNSIGNED NULL,
  captured_at       DATETIME(3) NULL,             -- from EXIF, must post-date the report
  geo_check_passed  TINYINT(1) NOT NULL DEFAULT 0,
  time_check_passed TINYINT(1) NOT NULL DEFAULT 0,

  is_reporter       TINYINT(1) NOT NULL DEFAULT 0,
  weight            DECIMAL(4,2) NOT NULL DEFAULT 1.00,   -- from trust_score + independence
  status            ENUM('pending','accepted','rejected') NOT NULL DEFAULT 'pending',
  created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uk_verify_once (report_id, user_id),
  KEY idx_verify_report (report_id, verdict, status),
  CONSTRAINT fk_verify_report FOREIGN KEY (report_id) REFERENCES report(id) ON DELETE CASCADE,
  CONSTRAINT fk_verify_user   FOREIGN KEY (user_id)   REFERENCES app_user(id) ON DELETE SET NULL
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 9: MODERATION + ABUSE
-- =====================================================================

CREATE TABLE moderation_case (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  subject_type    ENUM('report','media','verification','user') NOT NULL,
  subject_id      BIGINT UNSIGNED NOT NULL,
  reason          VARCHAR(64) NOT NULL,           -- 'spam','pii','graphic','defamatory','off_topic'
  raised_by       ENUM('auto','citizen','moderator') NOT NULL,
  raised_by_user  BIGINT UNSIGNED NULL,
  auto_score      DECIMAL(5,4) NULL,
  state           ENUM('open','actioned','dismissed') NOT NULL DEFAULT 'open',
  action_taken    VARCHAR(64) NULL,               -- 'redacted','removed','user_restricted'
  decided_by      BIGINT UNSIGNED NULL,
  decided_at      DATETIME(3) NULL,
  notes           VARCHAR(1000) NULL,
  created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_mod_subject (subject_type, subject_id),
  KEY idx_mod_queue (state, created_at)
) ENGINE=InnoDB;

CREATE TABLE rate_limit_counter (
  bucket_key      VARCHAR(160) NOT NULL,          -- 'user:123:report:2026-08-29'
  counter         INT UNSIGNED NOT NULL DEFAULT 0,
  window_start    DATETIME(3) NOT NULL,
  expires_at      DATETIME(3) NOT NULL,
  PRIMARY KEY (bucket_key),
  KEY idx_rl_expiry (expires_at)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 10: NOTIFICATIONS (transactional outbox)
-- Write to DB in the same txn as the state change; a worker sends.
-- =====================================================================

CREATE TABLE notification_outbox (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NULL,
  channel         ENUM('whatsapp','sms','push','email') NOT NULL,
  template_key    VARCHAR(64) NOT NULL,
  payload         JSON NOT NULL,                  -- merge vars only, no PII duplication
  related_type    VARCHAR(32) NULL,
  related_id      BIGINT UNSIGNED NULL,
  state           ENUM('queued','sending','sent','failed','dead') NOT NULL DEFAULT 'queued',
  attempts        TINYINT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at DATETIME(3) NULL,
  provider_ref    VARCHAR(128) NULL,
  last_error      VARCHAR(500) NULL,
  created_at      DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  sent_at         DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY idx_outbox_worker (state, next_attempt_at),
  KEY idx_outbox_user (user_id, created_at)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 11: ANALYTICS ROLLUPS
-- Precomputed nightly. Never build the public dashboard on live scans.
-- =====================================================================

CREATE TABLE stat_daily_area (
  stat_date         DATE NOT NULL,
  ulb_id            MEDIUMINT UNSIGNED NOT NULL,
  ward_id           INT UNSIGNED NULL,
  category_id       SMALLINT UNSIGNED NOT NULL,
  reports_new       INT UNSIGNED NOT NULL DEFAULT 0,
  reports_open      INT UNSIGNED NOT NULL DEFAULT 0,
  escalated         INT UNSIGNED NOT NULL DEFAULT 0,
  claimed_fixed     INT UNSIGNED NOT NULL DEFAULT 0,
  verified_fixed    INT UNSIGNED NOT NULL DEFAULT 0,
  verified_broken   INT UNSIGNED NOT NULL DEFAULT 0,
  recurring         INT UNSIGNED NOT NULL DEFAULT 0,
  sla_breached      INT UNSIGNED NOT NULL DEFAULT 0,
  median_days_to_fix DECIMAL(6,2) NULL,
  dispute_rate      DECIMAL(5,4) NULL,            -- verified_broken / claimed_fixed
  PRIMARY KEY (stat_date, ulb_id, category_id, ward_id),
  KEY idx_stat_ulb (ulb_id, stat_date)
) ENGINE=InnoDB;


-- =====================================================================
-- SECTION 12: DPDP / DATA SUBJECT REQUESTS
-- =====================================================================

CREATE TABLE data_request (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         BIGINT UNSIGNED NOT NULL,
  request_type    ENUM('export','erasure','correction') NOT NULL,
  state           ENUM('received','processing','completed','refused') NOT NULL DEFAULT 'received',
  refusal_reason  VARCHAR(300) NULL,
  export_asset_id BIGINT UNSIGNED NULL,
  requested_at    DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  completed_at    DATETIME(3) NULL,
  PRIMARY KEY (id),
  KEY idx_dsr_user (user_id, state)
) ENGINE=InnoDB;


-- =====================================================================
-- SAMPLE QUERIES
-- =====================================================================

-- Dedupe check at submit time: geohash prefilter, then exact distance.
-- SELECT id, public_ref, title, support_count,
--        ST_Distance_Sphere(location, ST_SRID(POINT(?lng, ?lat), 4326)) AS dist_m
-- FROM report
-- WHERE category_id = ?
--   AND status IN ('open','escalated','claimed_fixed')
--   AND geohash7 IN (?, ?, ?, ?, ?, ?, ?, ?, ?)      -- centre + 8 neighbours
--   AND deleted_at IS NULL
-- HAVING dist_m <= ?
-- ORDER BY dist_m
-- LIMIT 5;

-- Recurrence detection after a verified fix:
-- SELECT r.id FROM report r
-- JOIN report prev ON prev.category_id = r.category_id
--  AND prev.status = 'verified_fixed'
--  AND prev.resolved_at > DATE_SUB(r.created_at, INTERVAL 90 DAY)
--  AND ST_Distance_Sphere(prev.location, r.location) <= 100
-- WHERE r.id = ?;
