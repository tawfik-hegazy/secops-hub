'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');
const { resetDatabaseFile, ASSET_IDS, DEFAULT_DEMO_PASSWORD } = require('../src/db/seed');
const { createApp } = require('../src/app');
const { SCANNER_API_TOKEN } = require('../src/middleware/authMiddleware');
const { closeDb } = require('../src/db/database');

const TEST_DB = path.join(__dirname, '..', 'data', 'test_api_secops.sqlite');

async function reqJson(baseUrl, method, urlPath, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json };
}

async function run() {
  resetDatabaseFile(TEST_DB);
  const { app, db } = createApp({ dbPath: TEST_DB });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  const results = [];
  async function testCase(id, title, fn) {
    const t0 = Date.now();
    try {
      const detail = await fn();
      results.push({ id, title, status: 'PASS', ms: Date.now() - t0, detail });
      console.log(`PASS  ${id}: ${title} (${Date.now() - t0}ms)`);
    } catch (err) {
      results.push({ id, title, status: 'FAIL', ms: Date.now() - t0, detail: err.message });
      console.error(`FAIL  ${id}: ${title} -> ${err.message}`);
      throw err;
    }
  }

  try {
    // Authenticate real actors with bcrypt password
    const login = async (username) => {
      const r = await reqJson(baseUrl, 'POST', '/api/v1/auth/login', {
        body: { username, password: DEFAULT_DEMO_PASSWORD }
      });
      assert.equal(r.status, 200, `Login failed for ${username}`);
      return r.data.token;
    };

    const analystToken = await login('sarah.analyst');
    const devToken = await login('abdelrahman.backend');
    const cisoToken = await login('youssef.ciso');
    const adminToken = await login('omar.admin');

    let tc01TicketId = null;

    await testCase('TC-01', 'Log Critical Vulnerability & Auto-SLA Calculation (Mod 1)', async () => {
      const r = await reqJson(baseUrl, 'POST', '/api/v1/vulnerabilities', {
        token: analystToken,
        body: {
          cve_id: 'CVE-2026-31892',
          title: 'OpenSSL Remote Buffer Overflow on Core Auth Gateway',
          description: 'Remote memory corruption in TLS handshake parser on prod-auth-gw-01.',
          asset_id: ASSET_IDS.PROD_AUTH_GW_01,
          cvss_score: 9.8
        }
      });
      assert.equal(r.status, 201);
      const v = r.data.vulnerability;
      assert.equal(v.severity, 'CRITICAL');
      assert.equal(v.status, 'OPEN');
      assert.equal(v.assigned_to_username, 'abdelrahman.backend');
      const daysDiff = (new Date(v.target_remediation_date) - new Date(v.created_at)) / (86400 * 1000);
      assert.ok(Math.abs(daysDiff - 7) < 0.05, `Expected +7d SLA, got ${daysDiff}`);
      tc01TicketId = v.vulnerability_id;
      return `Ticket ${v.cve_id} created as CRITICAL (+7d), owner=${v.assigned_to_username}`;
    });

    await testCase('TC-02', 'Validation Rejects Out-of-Range CVSS Score (Mod 1)', async () => {
      const r = await reqJson(baseUrl, 'POST', '/api/v1/vulnerabilities', {
        token: analystToken,
        body: {
          cve_id: 'CVE-2026-99999',
          title: 'Invalid CVSS Test',
          description: 'Should be rejected.',
          asset_id: ASSET_IDS.PROD_AUTH_GW_01,
          cvss_score: 12.5
        }
      });
      assert.equal(r.status, 400);
      assert.match(r.data.error, /CVSS must be between 0\.0 and 10\.0/i);
      return `Rejected CVSS=12.5 with HTTP 400: "${r.data.error}"`;
    });

    await testCase('TC-03', 'Automated Scanner JSON Batch Ingestion & 401 Auth Guard (Mod 2)', async () => {
      const unauth = await reqJson(baseUrl, 'POST', '/api/v1/vulnerabilities/ingest', {
        token: 'bad-token',
        body: { findings: [] }
      });
      assert.equal(unauth.status, 401);

      const r = await reqJson(baseUrl, 'POST', '/api/v1/vulnerabilities/ingest', {
        token: SCANNER_API_TOKEN,
        body: {
          scanner: 'Tenable.io',
          findings: [
            {
              cve_id: 'CVE-2026-44102',
              title: 'Nginx HTTP/3 QUIC Request Smuggling',
              description: 'Malformed HTTP/3 frame bypasses validation.',
              asset_name: 'staging-web-03',
              cvss_score: 8.6
            },
            {
              cve_id: 'CVE-2026-44189',
              title: 'Node.js Undici Cookie Leak',
              description: 'Cross-origin redirect retains Cookie header.',
              asset_name: 'corp-hr-portal-01',
              cvss_score: 6.2
            }
          ]
        }
      });
      assert.equal(r.status, 201);
      assert.equal(r.data.createdCount, 2);
      assert.equal(r.data.deduplicatedCount, 0);
      return `Invalid token -> HTTP 401; Valid batch -> HTTP 201 (2 tickets created in ${r.data.durationMs}ms)`;
    });

    await testCase('TC-04', 'Scanner Deduplication on Active CVE + Asset (Mod 2)', async () => {
      const r = await reqJson(baseUrl, 'POST', '/api/v1/vulnerabilities/ingest', {
        token: SCANNER_API_TOKEN,
        body: {
          scanner: 'Qualys VMDR',
          findings: [
            {
              cve_id: 'CVE-2026-31892',
              title: 'OpenSSL Remote Buffer Overflow on Core Auth Gateway',
              asset_name: 'prod-auth-gw-01',
              cvss_score: 9.8
            }
          ]
        }
      });
      assert.equal(r.status, 201);
      assert.equal(r.data.createdCount, 0);
      assert.equal(r.data.deduplicatedCount, 1);
      assert.equal(r.data.deduplicated[0].occurrence_count, 2);
      return `Deduplicated active CVE-2026-31892 on prod-auth-gw-01 -> occurrence_count=2`;
    });

    await testCase('TC-05', 'Developer Transitions Ticket to IN_PROGRESS (Mod 3)', async () => {
      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${tc01TicketId}/status`, {
        token: devToken,
        body: { status: 'IN_PROGRESS' }
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.ticket.status, 'IN_PROGRESS');
      return `Status OPEN -> IN_PROGRESS audited`;
    });

    await testCase('TC-06', 'Negative Test: Pending Verification Without Comment Rejected (Mod 3)', async () => {
      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${tc01TicketId}/status`, {
        token: devToken,
        body: { status: 'PENDING_VERIFICATION', comment: '   ' }
      });
      assert.equal(r.status, 400);
      assert.match(r.data.error, /Remediation comment is mandatory/i);
      return `Blank comment rejected with HTTP 400: "${r.data.error}"`;
    });

    await testCase('TC-07', 'Positive Test: Pending Verification With Patch Comment (Mod 3)', async () => {
      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${tc01TicketId}/status`, {
        token: devToken,
        body: { status: 'PENDING_VERIFICATION', comment: 'Patched OpenSSL to 3.3.2 in staging.' }
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.ticket.status, 'PENDING_VERIFICATION');
      assert.ok(r.data.comment);
      return `Comment saved, status=PENDING_VERIFICATION, Analyst notified`;
    });

    await testCase('TC-08', 'Negative RBAC Test: Developer Attempts to Close Ticket (Mod 3)', async () => {
      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${tc01TicketId}/status`, {
        token: devToken,
        body: { status: 'CLOSED', comment: 'Trying to self-close' }
      });
      assert.equal(r.status, 403);
      assert.equal(r.data.code, 'UNAUTHORIZED_CLOSURE');
      return `Developer closure blocked with HTTP 403: "${r.data.error}"`;
    });

    await testCase('TC-09', 'Analyst Verifies and Closes Ticket + MTTR Updated (Mod 3)', async () => {
      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${tc01TicketId}/status`, {
        token: analystToken,
        body: { status: 'CLOSED', comment: 'Verified OpenSSL 3.3.2 active on prod-auth-gw-01.' }
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.ticket.status, 'CLOSED');
      assert.ok(r.data.ticket.closed_at);
      return `Ticket CLOSED with closed_at=${r.data.ticket.closed_at}`;
    });

    await testCase('TC-10', 'Analyst Rejects Fix & Reopens Pending Verification Ticket (Mod 3)', async () => {
      const seededPendingId = '30000000-0000-4000-8000-000000000003';
      const blankReopen = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${seededPendingId}/status`, {
        token: analystToken,
        body: { status: 'OPEN', comment: '' }
      });
      assert.equal(blankReopen.status, 400);

      const r = await reqJson(baseUrl, 'PATCH', `/api/v1/vulnerabilities/${seededPendingId}/status`, {
        token: analystToken,
        body: { status: 'OPEN', comment: 'Port 8443 still vulnerable to reflected XSS payload.' }
      });
      assert.equal(r.status, 200);
      assert.equal(r.data.ticket.status, 'OPEN');
      return `Reopened with mandatory reason; Developer alerted`;
    });

    await testCase('TC-11', '48-Hour Warning & Critical SLA Breach Escalation Check (Mod 4)', async () => {
      const r = await reqJson(baseUrl, 'POST', '/api/v1/alerts/run-sla-check', {
        token: analystToken,
        body: { forceDispatch: true }
      });
      assert.equal(r.status, 200);
      const types = r.data.alerts.map((a) => a.message_type);
      assert.ok(types.includes('SLA_WARNING_48H'), 'Expected SLA_WARNING_48H alert');
      assert.ok(types.includes('SLA_BREACH_ESCALATION'), 'Expected SLA_BREACH_ESCALATION alert');
      return `Generated ${r.data.generatedCount} alerts including SLA_WARNING_48H and CISO SLA_BREACH_ESCALATION`;
    });

    await testCase('TC-12', 'Executive Dashboard KPIs & CRITICAL Filtering < 2.0s (Mod 5)', async () => {
      const r = await reqJson(baseUrl, 'GET', '/api/v1/dashboard/summary?severity=CRITICAL', {
        token: cisoToken
      });
      assert.equal(r.status, 200);
      assert.ok(r.data.queryTimeMs < 2000, `Query exceeded 2s: ${r.data.queryTimeMs}ms`);
      assert.ok(r.data.tickets.length >= 1);
      assert.ok(r.data.tickets.every((t) => t.severity === 'CRITICAL'));
      return `Filtered ${r.data.tickets.length} CRITICAL tickets in ${r.data.queryTimeMs}ms`;
    });

    await testCase('TC-13', 'Immutable Audit Log Inspection & Delete/Update Prevention (Mod 5)', async () => {
      const logsRes = await reqJson(baseUrl, 'GET', '/api/v1/audit-logs', { token: adminToken });
      assert.equal(logsRes.status, 200);
      assert.ok(logsRes.data.logs.length >= 8);
      const targetId = logsRes.data.logs[0].log_id;

      const delRes = await reqJson(baseUrl, 'DELETE', `/api/v1/audit-logs/${targetId}`, { token: adminToken });
      assert.equal(delRes.status, 403);
      assert.equal(delRes.data.dbTriggerEnforced, true);

      const putRes = await reqJson(baseUrl, 'PUT', `/api/v1/audit-logs/${targetId}`, {
        token: adminToken,
        body: { action: 'TAMPERED' }
      });
      assert.equal(putRes.status, 403);
      assert.equal(putRes.data.dbTriggerEnforced, true);

      // Direct DB-level trigger check
      let dbThrew = false;
      try {
        db.prepare('DELETE FROM audit_logs WHERE log_id = ?').run(targetId);
      } catch (e) {
        dbThrew = /append-only and immutable/i.test(e.message);
      }
      assert.equal(dbThrew, true, 'DB trigger did not block DELETE on audit_logs');

      return `DELETE/PUT rejected with HTTP 403 + SQLite trigger enforced`;
    });

    console.log(`\nALL ${results.length} API TEST CASES PASSED.`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    closeDb();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
