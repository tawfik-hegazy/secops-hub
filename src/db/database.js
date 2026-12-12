'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = process.env.VERCEL ? '/tmp' : path.join(__dirname, '..', '..', 'data');
const DEFAULT_DB_PATH = process.env.SECOPS_DB_PATH || path.join(DATA_DIR, 'secops_hub.sqlite');

let dbInstance = null;

function createSchema(db) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS roles (
      role_id TEXT PRIMARY KEY,
      role_name TEXT UNIQUE NOT NULL,
      permissions TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS users (
      user_id TEXT PRIMARY KEY,
      role_id TEXT NOT NULL REFERENCES roles(role_id),
      username TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'LOCKED')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      asset_id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(user_id),
      asset_name TEXT UNIQUE NOT NULL,
      ip_address TEXT NOT NULL,
      fqdn TEXT NOT NULL,
      environment TEXT NOT NULL CHECK (environment IN ('PRODUCTION', 'STAGING', 'DEVELOPMENT', 'DR')),
      criticality TEXT NOT NULL CHECK (criticality IN ('TIER_1_CRITICAL', 'TIER_2_HIGH', 'TIER_3_MEDIUM', 'TIER_4_LOW'))
    );

    CREATE TABLE IF NOT EXISTS vulnerabilities (
      vulnerability_id TEXT PRIMARY KEY,
      asset_id TEXT NOT NULL REFERENCES assets(asset_id),
      logged_by_id TEXT NOT NULL REFERENCES users(user_id),
      assigned_to_id TEXT REFERENCES users(user_id),
      cve_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      cvss_score REAL NOT NULL CHECK (cvss_score >= 0.0 AND cvss_score <= 10.0),
      severity TEXT NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
      status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RISK_ACCEPTED', 'CLOSED')),
      occurrence_count INTEGER NOT NULL DEFAULT 1,
      target_remediation_date TEXT NOT NULL,
      risk_accepted_until TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      closed_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_vuln_active_dedup
      ON vulnerabilities (cve_id, asset_id, status);
    CREATE INDEX IF NOT EXISTS idx_vuln_severity_status
      ON vulnerabilities (severity, status);
    CREATE INDEX IF NOT EXISTS idx_vuln_sla
      ON vulnerabilities (target_remediation_date);

    CREATE TABLE IF NOT EXISTS comments (
      comment_id TEXT PRIMARY KEY,
      vulnerability_id TEXT NOT NULL REFERENCES vulnerabilities(vulnerability_id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(user_id),
      comment_text TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id TEXT PRIMARY KEY,
      vulnerability_id TEXT NOT NULL REFERENCES vulnerabilities(vulnerability_id) ON DELETE CASCADE,
      recipient_id TEXT NOT NULL REFERENCES users(user_id),
      channel TEXT NOT NULL CHECK (channel IN ('SMTP', 'SLACK_WEBHOOK', 'TEAMS_WEBHOOK', 'IN_APP')),
      message_type TEXT NOT NULL,
      delivery_status TEXT NOT NULL DEFAULT 'SENT',
      payload_summary TEXT,
      hmac_signature TEXT,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      log_id TEXT PRIMARY KEY,
      vulnerability_id TEXT REFERENCES vulnerabilities(vulnerability_id),
      actor_id TEXT NOT NULL REFERENCES users(user_id),
      action TEXT NOT NULL,
      attribute_modified TEXT NOT NULL,
      old_value TEXT,
      new_value TEXT,
      timestamp TEXT NOT NULL,
      ip_address TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs (timestamp DESC);

    -- REQ-SYS-602 / NFR-AUD-01: Database-level append-only immutability on audit_logs
    CREATE TRIGGER IF NOT EXISTS trg_audit_logs_no_update
    BEFORE UPDATE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'Audit logs are append-only and immutable (REQ-SYS-602)');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_audit_logs_no_delete
    BEFORE DELETE ON audit_logs
    BEGIN
      SELECT RAISE(ABORT, 'Audit logs are append-only and immutable (REQ-SYS-602)');
    END;
  `);
}

function getDb(dbPath = DEFAULT_DB_PATH) {
  if (dbInstance) {
    return dbInstance;
  }
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  dbInstance = new DatabaseSync(dbPath);
  createSchema(dbInstance);
  return dbInstance;
}

function closeDb() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  getDb,
  closeDb,
  createSchema,
  DEFAULT_DB_PATH
};
