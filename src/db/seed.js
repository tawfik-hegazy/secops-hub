'use strict';

const fs = require('node:fs');
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { getDb, closeDb, DEFAULT_DB_PATH } = require('./database');

const BCRYPT_ROUNDS = 12; // NFR-SEC-02: bcrypt cost >= 12
const DEFAULT_DEMO_PASSWORD = process.env.SECOPS_DEMO_PASSWORD || 'SecOps@2026!';

const ROLE_IDS = {
  SECURITY_ANALYST: '10000000-0000-4000-8000-000000000001',
  IT_DEVELOPER: '10000000-0000-4000-8000-000000000002',
  CISO: '10000000-0000-4000-8000-000000000003',
  SYSTEM_ADMIN: '10000000-0000-4000-8000-000000000004',
  COMPLIANCE_AUDITOR: '10000000-0000-4000-8000-000000000005',
  SCANNER_API: '10000000-0000-4000-8000-000000000006'
};

const USER_IDS = {
  SARAH_ANALYST: '20000000-0000-4000-8000-000000000001',
  ABDELRAHMAN_DEV: '20000000-0000-4000-8000-000000000002',
  TAWFIK_DEV: '20000000-0000-4000-8000-000000000003',
  YOUSSEF_CISO: '20000000-0000-4000-8000-000000000004',
  OMAR_ADMIN: '20000000-0000-4000-8000-000000000005',
  MOHAMED_AUDITOR: '20000000-0000-4000-8000-000000000006',
  SCANNER_ENGINE: '20000000-0000-4000-8000-000000000007'
};

const ASSET_IDS = {
  PROD_AUTH_GW_01: 'a1122334-4455-6677-8899-aabbccddeeff',
  PROD_PAY_API_02: 'a2233445-5566-7788-99aa-bbccddeeff00',
  STAGING_WEB_03: 'a3344556-6677-8899-aabb-ccddeeff0011',
  CORP_HR_PORTAL_01: 'a4455667-7788-99aa-bbcc-ddeeff001122',
  DB_ANALYTICS_01: 'a5566778-8899-aabb-ccdd-eeff00112233'
};

function isoOffsetHours(hours) {
  return new Date(Date.now() + hours * 3600 * 1000).toISOString();
}

function seedDatabase(db, { force = false } = {}) {
  const existingRoles = db.prepare('SELECT COUNT(*) AS cnt FROM roles').get().cnt;
  if (existingRoles > 0 && !force) {
    return;
  }

  const passwordHash = bcrypt.hashSync(DEFAULT_DEMO_PASSWORD, BCRYPT_ROUNDS);
  const now = new Date().toISOString();

  const roles = [
    {
      role_id: ROLE_IDS.SECURITY_ANALYST,
      role_name: 'Security Analyst',
      permissions: JSON.stringify({
        vulnerabilities: ['read', 'create', 'verify', 'close', 'reopen', 'comment'],
        ingestion: ['read', 'trigger'],
        alerts: ['read', 'trigger'],
        dashboard: ['read', 'export'],
        audit_logs: ['read'],
        admin: []
      })
    },
    {
      role_id: ROLE_IDS.IT_DEVELOPER,
      role_name: 'IT Developer',
      permissions: JSON.stringify({
        vulnerabilities: ['read', 'update_progress', 'submit_verification', 'comment'],
        ingestion: [],
        alerts: ['read'],
        dashboard: ['read'],
        audit_logs: [],
        admin: []
      })
    },
    {
      role_id: ROLE_IDS.CISO,
      role_name: 'CISO',
      permissions: JSON.stringify({
        vulnerabilities: ['read', 'risk_accept'],
        ingestion: ['read'],
        alerts: ['read', 'trigger'],
        dashboard: ['read', 'export'],
        audit_logs: ['read', 'export'],
        admin: []
      })
    },
    {
      role_id: ROLE_IDS.SYSTEM_ADMIN,
      role_name: 'System Administrator',
      permissions: JSON.stringify({
        vulnerabilities: ['read', 'create', 'update_progress', 'submit_verification', 'verify', 'close', 'reopen', 'risk_accept', 'comment'],
        ingestion: ['read', 'trigger'],
        alerts: ['read', 'trigger'],
        dashboard: ['read', 'export'],
        audit_logs: ['read', 'export'],
        admin: ['manage_users', 'manage_roles', 'manage_assets']
      })
    },
    {
      role_id: ROLE_IDS.COMPLIANCE_AUDITOR,
      role_name: 'Compliance Auditor',
      permissions: JSON.stringify({
        vulnerabilities: ['read'],
        ingestion: ['read'],
        alerts: ['read'],
        dashboard: ['read', 'export'],
        audit_logs: ['read', 'export'],
        admin: []
      })
    },
    {
      role_id: ROLE_IDS.SCANNER_API,
      role_name: 'Scanner Engine API',
      permissions: JSON.stringify({
        vulnerabilities: ['ingest'],
        ingestion: ['trigger'],
        alerts: [],
        dashboard: [],
        audit_logs: [],
        admin: []
      })
    }
  ];

  const insertRole = db.prepare(
    'INSERT OR IGNORE INTO roles (role_id, role_name, permissions) VALUES (?, ?, ?)'
  );
  for (const r of roles) {
    insertRole.run(r.role_id, r.role_name, r.permissions);
  }

  const users = [
    {
      user_id: USER_IDS.SARAH_ANALYST,
      role_id: ROLE_IDS.SECURITY_ANALYST,
      username: 'sarah.analyst',
      full_name: 'Sarah Ahmed Saeed',
      email: 'sarah.analyst@secopshub.local'
    },
    {
      user_id: USER_IDS.ABDELRAHMAN_DEV,
      role_id: ROLE_IDS.IT_DEVELOPER,
      username: 'abdelrahman.backend',
      full_name: 'Abdelrahman Ashraf',
      email: 'abdelrahman.backend@secopshub.local'
    },
    {
      user_id: USER_IDS.TAWFIK_DEV,
      role_id: ROLE_IDS.IT_DEVELOPER,
      username: 'tawfik.dev',
      full_name: 'Tawfik Hossam Tawfik',
      email: 'tawfik.dev@secopshub.local'
    },
    {
      user_id: USER_IDS.YOUSSEF_CISO,
      role_id: ROLE_IDS.CISO,
      username: 'youssef.ciso',
      full_name: 'Youssef Mina Ghais',
      email: 'youssef.ciso@secopshub.local'
    },
    {
      user_id: USER_IDS.OMAR_ADMIN,
      role_id: ROLE_IDS.SYSTEM_ADMIN,
      username: 'omar.admin',
      full_name: 'Omar Saeed Mahran',
      email: 'omar.admin@secopshub.local'
    },
    {
      user_id: USER_IDS.MOHAMED_AUDITOR,
      role_id: ROLE_IDS.COMPLIANCE_AUDITOR,
      username: 'mohamed.auditor',
      full_name: 'Mohamed Mostafa',
      email: 'mohamed.auditor@secopshub.local'
    },
    {
      user_id: USER_IDS.SCANNER_ENGINE,
      role_id: ROLE_IDS.SCANNER_API,
      username: 'scanner.api',
      full_name: 'Automated Scanner Engine (Qualys/Tenable/Snyk)',
      email: 'scanner.api@secopshub.local'
    }
  ];

  const insertUser = db.prepare(
    'INSERT OR IGNORE INTO users (user_id, role_id, username, full_name, email, password_hash, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  for (const u of users) {
    insertUser.run(u.user_id, u.role_id, u.username, u.full_name, u.email, passwordHash, 'ACTIVE', now);
  }

  const assets = [
    {
      asset_id: ASSET_IDS.PROD_AUTH_GW_01,
      owner_id: USER_IDS.ABDELRAHMAN_DEV,
      asset_name: 'prod-auth-gw-01',
      ip_address: '10.24.18.10',
      fqdn: 'auth-gw-01.prod.secopshub.internal',
      environment: 'PRODUCTION',
      criticality: 'TIER_1_CRITICAL'
    },
    {
      asset_id: ASSET_IDS.PROD_PAY_API_02,
      owner_id: USER_IDS.TAWFIK_DEV,
      asset_name: 'prod-pay-api-02',
      ip_address: '10.24.22.14',
      fqdn: 'pay-api-02.prod.secopshub.internal',
      environment: 'PRODUCTION',
      criticality: 'TIER_1_CRITICAL'
    },
    {
      asset_id: ASSET_IDS.STAGING_WEB_03,
      owner_id: USER_IDS.TAWFIK_DEV,
      asset_name: 'staging-web-03',
      ip_address: '10.24.40.31',
      fqdn: 'web-03.staging.secopshub.internal',
      environment: 'STAGING',
      criticality: 'TIER_2_HIGH'
    },
    {
      asset_id: ASSET_IDS.CORP_HR_PORTAL_01,
      owner_id: USER_IDS.ABDELRAHMAN_DEV,
      asset_name: 'corp-hr-portal-01',
      ip_address: '10.24.60.19',
      fqdn: 'hr-portal.corp.secopshub.internal',
      environment: 'PRODUCTION',
      criticality: 'TIER_3_MEDIUM'
    },
    {
      asset_id: ASSET_IDS.DB_ANALYTICS_01,
      owner_id: USER_IDS.TAWFIK_DEV,
      asset_name: 'db-analytics-01',
      ip_address: '10.24.80.5',
      fqdn: 'analytics-db.prod.secopshub.internal',
      environment: 'PRODUCTION',
      criticality: 'TIER_2_HIGH'
    }
  ];

  const insertAsset = db.prepare(
    'INSERT OR IGNORE INTO assets (asset_id, owner_id, asset_name, ip_address, fqdn, environment, criticality) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const a of assets) {
    insertAsset.run(a.asset_id, a.owner_id, a.asset_name, a.ip_address, a.fqdn, a.environment, a.criticality);
  }

  // Seed representative vulnerabilities across lifecycle states & SLA windows
  const vulns = [
    {
      vulnerability_id: '30000000-0000-4000-8000-000000000001',
      asset_id: ASSET_IDS.PROD_PAY_API_02,
      logged_by_id: USER_IDS.SARAH_ANALYST,
      assigned_to_id: USER_IDS.TAWFIK_DEV,
      cve_id: 'CVE-2026-10412',
      title: 'TLS Session Resumption Auth Bypass on Payment Gateway',
      description: 'Payment API accepts stale TLS session tickets across tenant contexts, risking cross-account replay.',
      cvss_score: 9.4,
      severity: 'CRITICAL',
      status: 'OPEN',
      occurrence_count: 2,
      target_remediation_date: isoOffsetHours(-14), // Overdue Critical -> triggers SLA Breach Escalation (TC-11)
      created_at: isoOffsetHours(-182),
      updated_at: isoOffsetHours(-12),
      closed_at: null
    },
    {
      vulnerability_id: '30000000-0000-4000-8000-000000000002',
      asset_id: ASSET_IDS.DB_ANALYTICS_01,
      logged_by_id: USER_IDS.SCANNER_ENGINE,
      assigned_to_id: USER_IDS.TAWFIK_DEV,
      cve_id: 'CVE-2026-22901',
      title: 'PostgreSQL pg_trgm Memory Disclosure in Analytics Cluster',
      description: 'Crafted regular expressions on untrusted search terms leak heap bytes on unpatched PostgreSQL 15.6.',
      cvss_score: 8.1,
      severity: 'HIGH',
      status: 'IN_PROGRESS',
      occurrence_count: 1,
      target_remediation_date: isoOffsetHours(20), // Within 48h window -> triggers 48h Warning (TC-11)
      created_at: isoOffsetHours(-316),
      updated_at: isoOffsetHours(-6),
      closed_at: null
    },
    {
      vulnerability_id: '30000000-0000-4000-8000-000000000003',
      asset_id: ASSET_IDS.STAGING_WEB_03,
      logged_by_id: USER_IDS.SARAH_ANALYST,
      assigned_to_id: USER_IDS.TAWFIK_DEV,
      cve_id: 'CVE-2026-30811',
      title: 'Reflected XSS in Staging Search Query Preview',
      description: 'Search query parameter reflected unescaped inside script template attribute on port 8443.',
      cvss_score: 6.5,
      severity: 'MEDIUM',
      status: 'PENDING_VERIFICATION',
      occurrence_count: 1,
      target_remediation_date: isoOffsetHours(520),
      created_at: isoOffsetHours(-200),
      updated_at: isoOffsetHours(-3),
      closed_at: null
    },
    {
      vulnerability_id: '30000000-0000-4000-8000-000000000004',
      asset_id: ASSET_IDS.CORP_HR_PORTAL_01,
      logged_by_id: USER_IDS.SCANNER_ENGINE,
      assigned_to_id: USER_IDS.ABDELRAHMAN_DEV,
      cve_id: 'CVE-2025-49102',
      title: 'Missing Strict-Transport-Security Header on Legacy HR Endpoint',
      description: 'Subpath /legacy-export omits HSTS max-age directive.',
      cvss_score: 3.1,
      severity: 'LOW',
      status: 'CLOSED',
      occurrence_count: 1,
      target_remediation_date: isoOffsetHours(1800),
      created_at: isoOffsetHours(-120),
      updated_at: isoOffsetHours(-72),
      closed_at: isoOffsetHours(-72) // 48h remediation time for baseline MTTR
    },
    {
      vulnerability_id: '30000000-0000-4000-8000-000000000005',
      asset_id: ASSET_IDS.PROD_PAY_API_02,
      logged_by_id: USER_IDS.SARAH_ANALYST,
      assigned_to_id: USER_IDS.TAWFIK_DEV,
      cve_id: 'CVE-2025-51204',
      title: 'HTTP/2 Rapid Reset Rate Limit Hardening',
      description: 'Edge load balancer requires stricter per-stream RST_STREAM ceiling.',
      cvss_score: 7.5,
      severity: 'HIGH',
      status: 'CLOSED',
      occurrence_count: 3,
      target_remediation_date: isoOffsetHours(120),
      created_at: isoOffsetHours(-96),
      updated_at: isoOffsetHours(-24),
      closed_at: isoOffsetHours(-24) // 72h remediation time
    }
  ];

  const insertVuln = db.prepare(`
    INSERT OR IGNORE INTO vulnerabilities (
      vulnerability_id, asset_id, logged_by_id, assigned_to_id,
      cve_id, title, description, cvss_score, severity, status,
      occurrence_count, target_remediation_date, risk_accepted_until,
      created_at, updated_at, closed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const v of vulns) {
    insertVuln.run(
      v.vulnerability_id,
      v.asset_id,
      v.logged_by_id,
      v.assigned_to_id,
      v.cve_id,
      v.title,
      v.description,
      v.cvss_score,
      v.severity,
      v.status,
      v.occurrence_count,
      v.target_remediation_date,
      null,
      v.created_at,
      v.updated_at,
      v.closed_at
    );
  }

  const insertComment = db.prepare(
    'INSERT OR IGNORE INTO comments (comment_id, vulnerability_id, author_id, comment_text, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  insertComment.run(
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000003',
    USER_IDS.TAWFIK_DEV,
    'Encoded query output with contextual HTML escaping on staging-web-03; ready for analyst retest.',
    isoOffsetHours(-3)
  );
  insertComment.run(
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000004',
    USER_IDS.ABDELRAHMAN_DEV,
    'Enabled HSTS max-age=31536000; includeSubDomains across Nginx ingress.',
    isoOffsetHours(-74)
  );

  const insertNotif = db.prepare(`
    INSERT OR IGNORE INTO notifications (
      notification_id, vulnerability_id, recipient_id, channel, message_type,
      delivery_status, payload_summary, hmac_signature, sent_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertNotif.run(
    '50000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    USER_IDS.TAWFIK_DEV,
    'SMTP',
    'ASSIGNMENT_ALERT',
    'SENT',
    'CRITICAL vulnerability CVE-2026-10412 assigned on prod-pay-api-02 (7-day SLA).',
    crypto.createHmac('sha256', 'secops-webhook-secret').update('50000000-0000-4000-8000-000000000001').digest('hex'),
    isoOffsetHours(-182)
  );

  const insertAudit = db.prepare(`
    INSERT OR IGNORE INTO audit_logs (
      log_id, vulnerability_id, actor_id, action, attribute_modified,
      old_value, new_value, timestamp, ip_address
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertAudit.run(
    '60000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000001',
    USER_IDS.SARAH_ANALYST,
    'TICKET_CREATED',
    'status',
    null,
    'OPEN',
    isoOffsetHours(-182),
    '10.24.10.42'
  );
  insertAudit.run(
    '60000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000003',
    USER_IDS.TAWFIK_DEV,
    'STATUS_CHANGE',
    'status',
    'IN_PROGRESS',
    'PENDING_VERIFICATION',
    isoOffsetHours(-3),
    '10.24.14.18'
  );
}

function resetDatabaseFile(dbPath = DEFAULT_DB_PATH) {
  closeDb();
  if (dbPath !== ':memory:') {
    for (const suffix of ['', '-wal', '-shm']) {
      const target = `${dbPath}${suffix}`;
      if (fs.existsSync(target)) {
        fs.unlinkSync(target);
      }
    }
  }
  const db = getDb(dbPath);
  seedDatabase(db, { force: true });
  return db;
}

if (require.main === module) {
  const force = process.argv.includes('--reset');
  if (force) {
    resetDatabaseFile();
    console.log('SecOps Hub database reset and seeded cleanly.');
  } else {
    const db = getDb();
    seedDatabase(db);
    console.log('SecOps Hub database initialized and seeded.');
  }
}

module.exports = {
  seedDatabase,
  resetDatabaseFile,
  ROLE_IDS,
  USER_IDS,
  ASSET_IDS,
  DEFAULT_DEMO_PASSWORD
};
