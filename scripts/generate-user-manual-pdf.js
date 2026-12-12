'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const SHOTS_DIR = path.join(ROOT, 'demos', 'screenshots');
const OUT_PDF = path.join(DOCS_DIR, 'SecOps_Hub_User_Manual_and_Instructions.pdf');

function imgDataUri(filename) {
  const full = path.join(SHOTS_DIR, filename);
  if (!fs.existsSync(full)) return '';
  return `data:image/png;base64,${fs.readFileSync(full).toString('base64')}`;
}

function buildHtml() {
  const shotDash = imgDataUri('06-dashboard-tc12-ciso-kpis.png');
  const shotWs = imgDataUri('03-negative-tc06-missing-comment.png');
  const shotIngest = imgDataUri('02-ingestion-tc04-dedup.png');
  const shotAlerts = imgDataUri('05-alerts-tc11-sla-escalation.png');
  const shotAudit = imgDataUri('07-audit-tc13-immutability.png');
  const shotMobile = imgDataUri('08-mobile-tc14-dashboard.png');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>SecOps Hub v2.0 — User Manual &amp; Operating Instructions</title>
<style>
  @page { size: A4; margin: 18mm 14mm 18mm 14mm; }
  * { box-sizing: border-box; }
  body {
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #132236;
    font-size: 9.6pt;
    line-height: 1.46;
    margin: 0;
  }
  .hero {
    background: #0f2744;
    color: #ffffff;
    padding: 18px 20px;
    border-radius: 8px;
    margin-bottom: 14px;
    border-left: 6px solid #2563eb;
  }
  .hero-tag {
    color: #93c5fd;
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .hero h1 {
    margin: 5px 0 6px 0;
    font-size: 20pt;
    line-height: 1.15;
  }
  .hero p { margin: 0 0 10px 0; color: #cbd5e1; font-size: 9.8pt; }
  .hero-url {
    display: inline-block;
    background: #1a3a63;
    border: 1px solid #60a5fa;
    padding: 5px 11px;
    border-radius: 5px;
    font-family: Consolas, monospace;
    font-size: 9.2pt;
    color: #ffffff;
    font-weight: 600;
  }
  h2 {
    color: #0f2744;
    font-size: 13pt;
    border-bottom: 2px solid #0f2744;
    padding-bottom: 3px;
    margin: 14px 0 8px 0;
    page-break-after: avoid;
  }
  h3 {
    color: #1d4ed8;
    font-size: 10.5pt;
    margin: 10px 0 5px 0;
    page-break-after: avoid;
  }
  p { margin: 0 0 7px 0; }
  ul, ol { margin: 0 0 8px 0; padding-left: 18px; }
  li { margin-bottom: 3px; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 7px 0 11px 0;
    font-size: 8.4pt;
    page-break-inside: auto;
  }
  tr { page-break-inside: avoid; }
  th {
    background: #0f2744;
    color: #ffffff;
    text-align: left;
    padding: 5px 7px;
    font-weight: 600;
  }
  td {
    border: 1px solid #d8e0ea;
    padding: 4.5px 7px;
    vertical-align: top;
  }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  code {
    font-family: Consolas, monospace;
    background: #eef2f7;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 8.3pt;
  }
  .tip {
    background: #eff6ff;
    border-left: 4px solid #1d4ed8;
    padding: 8px 11px;
    border-radius: 0 5px 5px 0;
    margin: 8px 0 10px 0;
    page-break-inside: avoid;
  }
  .warn {
    background: #fef2f2;
    border-left: 4px solid #b91c1c;
    padding: 8px 11px;
    border-radius: 0 5px 5px 0;
    margin: 8px 0 10px 0;
    page-break-inside: avoid;
  }
  .step-box {
    border: 1px solid #d8e0ea;
    border-radius: 6px;
    padding: 9px 11px;
    margin-bottom: 10px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .shot-frame {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    overflow: hidden;
    margin: 7px 0 10px 0;
    page-break-inside: avoid;
  }
  .shot-frame img {
    width: 100%;
    display: block;
    border-bottom: 1px solid #e2e8f0;
  }
  .shot-cap {
    background: #f8fafc;
    padding: 4px 8px;
    font-size: 8pt;
    color: #475569;
    font-weight: 600;
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    page-break-inside: avoid;
  }
  .mobile-row {
    display: grid;
    grid-template-columns: 140px 1fr;
    gap: 14px;
    align-items: start;
    page-break-inside: avoid;
  }
  .mobile-row > img {
    width: 140px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
  }
  .yes { color: #047857; font-weight: 700; }
  .no { color: #b91c1c; font-weight: 700; }
  .page-break { page-break-before: always; }
</style>
</head>
<body>

<div class="hero">
  <div class="hero-tag">SecOps Hub v2.0 · User Documentation (SRS Section 2.6)</div>
  <h1>Website User Manual &amp; Operating Instructions</h1>
  <p>Step-by-step guide for Security Analysts, IT Developers, CISOs, System Administrators, Compliance Auditors, and Scanner Integrations.</p>
  <div class="hero-url">Live Website: https://secops-hub-theta.vercel.app</div>
</div>

<h2>1. Accessing the Website &amp; Signing In</h2>
<p>Open <strong>https://secops-hub-theta.vercel.app</strong> in Chrome, Edge, Firefox, or Safari (desktop or mobile). To run locally instead, execute <code>npm start</code> inside <code>secops-hub/</code> and open <code>http://127.0.0.1:3080/dashboard.html</code>.</p>

<div class="tip">
  <strong>Two ways to switch users:</strong>
  (1) Use the <strong>Active Role</strong> dropdown in the top-right navbar to switch instantly between demo roles (issues a real signed JWT and logs an audit record), or
  (2) click <strong>Sign In</strong> and log in with any username below and password <code>SecOps@2026!</code>.
</div>

<table>
  <thead>
    <tr><th>Role</th><th>Username</th><th>Password / Token</th><th>What This Role Does</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>Security Analyst</strong></td><td><code>sarah.analyst</code></td><td><code>SecOps@2026!</code></td><td>Log manual vulnerabilities, verify patches, close or reopen tickets, run SLA checks.</td></tr>
    <tr><td><strong>IT Developer</strong></td><td><code>abdelrahman.backend</code><br><code>tawfik.dev</code></td><td><code>SecOps@2026!</code></td><td>Move assigned tickets to <code>IN_PROGRESS</code>, add patch comments, submit <code>PENDING_VERIFICATION</code>.</td></tr>
    <tr><td><strong>CISO / Executive</strong></td><td><code>youssef.ciso</code></td><td><code>SecOps@2026!</code></td><td>Review Dashboard KPIs, export CSV/PDF reports, approve 90-day <code>RISK_ACCEPTED</code>, export audit logs.</td></tr>
    <tr><td><strong>System Admin</strong></td><td><code>omar.admin</code></td><td><code>SecOps@2026!</code></td><td>Create/update users &amp; RBAC roles, view CMDB assets, full ticket/alert/audit read access.</td></tr>
    <tr><td><strong>Compliance Auditor</strong></td><td><code>mohamed.auditor</code></td><td><code>SecOps@2026!</code></td><td>Read-only inspection and CSV export of vulnerability reports and immutable audit logs.</td></tr>
    <tr><td><strong>Scanner Engine API</strong></td><td>Bearer Token</td><td><code>secops-scanner-token-2026</code></td><td>Submit single or batch JSON scan findings to <code>POST /api/v1/vulnerabilities/ingest</code>.</td></tr>
  </tbody>
</table>

<h3>Role Permissions Quick Matrix</h3>
<table>
  <thead>
    <tr><th>Capability</th><th>Analyst</th><th>Developer</th><th>CISO</th><th>Admin</th><th>Auditor</th></tr>
  </thead>
  <tbody>
    <tr><td>Log New Vulnerability</td><td class="yes">Yes</td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td><td class="no">No</td></tr>
    <tr><td>Move to <code>IN_PROGRESS</code> / <code>PENDING_VERIFICATION</code></td><td class="yes">Yes</td><td class="yes">Yes</td><td class="no">No</td><td class="yes">Yes</td><td class="no">No</td></tr>
    <tr><td>Verify &amp; Close / Reopen Ticket</td><td class="yes">Yes</td><td class="no">Blocked (403)</td><td class="no">No</td><td class="yes">Yes</td><td class="no">No</td></tr>
    <tr><td>Approve 90-Day <code>RISK_ACCEPTED</code></td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td><td class="yes">Yes</td><td class="no">No</td></tr>
    <tr><td>Run SLA Escalation Check</td><td class="yes">Yes</td><td class="no">No</td><td class="yes">Yes</td><td class="yes">Yes</td><td class="no">No</td></tr>
    <tr><td>View / Export Immutable Audit Logs</td><td>Read</td><td class="no">Blocked (403)</td><td class="yes">Yes</td><td class="yes">Yes</td><td class="yes">Yes</td></tr>
    <tr><td>Modify or Delete Audit Logs</td><td class="no">Blocked</td><td class="no">Blocked</td><td class="no">Blocked</td><td class="no">Blocked</td><td class="no">Blocked</td></tr>
    <tr><td>Manage Users &amp; RBAC</td><td class="no">No</td><td class="no">No</td><td class="no">No</td><td class="yes">Yes</td><td class="no">No</td></tr>
  </tbody>
</table>

<!-- PAGE 2: DASHBOARD & TICKET WORKSPACE -->
<div class="page-break"></div>
<h2>2. Using the Executive Dashboard (<code>/dashboard.html</code>)</h2>
<div class="step-box">
  <ol>
    <li><strong>Review the 4 KPI Cards:</strong> Track <em>Open Vulnerabilities</em> (plus overdue/48h counts), <em>MTTR</em>, <em>Composite Exposure Score (0–100)</em>, and <em>SLA Compliance Rate (%)</em>.</li>
    <li><strong>Filter Live Data:</strong> Combine <em>Severity</em>, <em>Asset Criticality</em>, <em>Lifecycle Status</em>, <em>Assigned Owner</em>, and the <em>Search</em> box. Both KPIs and the Canvas Severity Chart recalculate immediately. Click <strong>Reset</strong> to clear filters.</li>
    <li><strong>Export Compliance Reports:</strong> Click <strong>Export CSV</strong> to download filtered rows, or click <strong>Print / Save PDF</strong> for a clean print-formatted PDF report.</li>
    <li><strong>Jump to Any Ticket:</strong> Click any CVE ID in the Vulnerability Register to open its full details in the Ticket Workspace.</li>
  </ol>
</div>
<div class="shot-frame">
  <img src="${shotDash}" alt="Executive Dashboard Guide">
  <div class="shot-cap">Executive Dashboard — KPI cards, multi-attribute filter bar, Canvas chart, and CSV/PDF export actions.</div>
</div>

<div class="page-break"></div>
<h2>3. Using the Vulnerability &amp; Ticket Workspace (<code>/index.html</code>)</h2>
<div class="two-col">
  <div class="step-box">
    <h3 style="margin-top:0;">A. Log a Vulnerability (Analyst / Admin)</h3>
    <ol>
      <li>Switch Active Role to <code>Security Analyst</code>.</li>
      <li>Click <strong>Log Vulnerability</strong> (top right).</li>
      <li>Select a <strong>Target Asset</strong> — the designated IT Developer owner auto-fills from the CMDB.</li>
      <li>Enter CVE ID, Title, Description, and CVSS (<code>0.0–10.0</code>). Watch the live preview calculate Severity &amp; SLA (<code>+7d / +14d / +30d / +90d</code>).</li>
      <li>Click <strong>Create Vulnerability Ticket</strong>.</li>
    </ol>
  </div>
  <div class="step-box">
    <h3 style="margin-top:0;">B. Patch &amp; Verify Lifecycle</h3>
    <ol>
      <li><strong>IT Developer:</strong> Select ticket → set <code>IN PROGRESS</code> → click <strong>Save Transition</strong>.</li>
      <li><strong>Submit Fix:</strong> Set <code>PENDING VERIFICATION</code>, type a <strong>mandatory patch comment</strong>, and save.</li>
      <li><strong>Security Analyst:</strong> Review the comment thread, then click <strong>Verify &amp; Close</strong> (stamps <code>closed_at</code> &amp; updates MTTR) or type a rejection reason and click <strong>Reopen</strong>.</li>
      <li><strong>CISO:</strong> Click <strong>Accept Risk (90d)</strong> to defer with automatic 90-day expiry.</li>
    </ol>
  </div>
</div>
<div class="shot-frame">
  <img src="${shotWs}" alt="Ticket Workspace Guide">
  <div class="shot-cap">Ticket Workspace — Left queue with filters &amp; occurrence badges; right detail pane with lifecycle controls and comment thread.</div>
</div>

<!-- PAGE 3: SCANNER INGESTION & ALERTS -->
<div class="page-break"></div>
<h2>4. Using Scanner Ingestion &amp; Deduplication (<code>/ingestion.html</code>)</h2>
<div class="step-box">
  <ol>
    <li><strong>Set Bearer Token:</strong> Click <strong>Valid Token</strong> (<code>secops-scanner-token-2026</code>), or click <strong>Invalid Token (Test 401)</strong> to verify unauthorized calls are rejected.</li>
    <li><strong>Choose or Paste JSON:</strong> Click <strong>Load 2-CVE Batch (TC-03)</strong> for new findings, <strong>Load Dedup Re-Scan (TC-04)</strong> to test active deduplication, or paste your own Qualys/Tenable/Snyk JSON payload.</li>
    <li><strong>Click Ingest JSON Batch:</strong> Review the HTTP status badge (<code>201 Created</code> / <code>401</code>), Created vs. Deduplicated counts, and updated <code>occurrence_count</code> badges (e.g., <code>DEDUPLICATED (2x)</code>).</li>
  </ol>
</div>
<div class="shot-frame">
  <img src="${shotIngest}" alt="Scanner Ingestion Guide">
  <div class="shot-cap">Scanner Ingestion Console — Token authentication bar, JSON editor with presets, and live Created vs. Deduplicated summary.</div>
</div>

<div class="page-break"></div>
<h2>5. Using SLA &amp; Escalation Alerts (<code>/alerts.html</code>)</h2>
<div class="step-box">
  <ol>
    <li>Open <strong>SLA &amp; Alerts</strong> as <code>Security Analyst</code>, <code>CISO</code>, or <code>System Administrator</code>.</li>
    <li>Click <strong>Run SLA Escalation Check</strong> to scan all active tickets against their remediation deadlines.</li>
    <li>Review the summary banner and table for newly dispatched <code>SLA WARNING 48H</code> alerts (to developers) and <code>SLA BREACH ESCALATION</code> alerts (to CISO over Teams Webhook), plus automatic assignment and verification alerts.</li>
    <li>Filter by alert category using the <strong>All Alert Types</strong> dropdown.</li>
  </ol>
</div>
<div class="shot-frame">
  <img src="${shotAlerts}" alt="SLA Alerts Guide">
  <div class="shot-cap">SLA &amp; Escalation Alerts — On-demand escalation runner and color-coded notification audit log.</div>
</div>

<!-- PAGE 4: AUDIT LOGS, ADMIN, MOBILE & TROUBLESHOOTING -->
<div class="page-break"></div>
<h2>6. Audit Logs (<code>/audit-logs.html</code>) &amp; Users/RBAC (<code>/admin.html</code>)</h2>
<div class="two-col">
  <div class="step-box">
    <h3 style="margin-top:0;">Immutable Audit Logs</h3>
    <ol>
      <li>Switch to <code>Admin</code>, <code>Auditor</code>, <code>CISO</code>, or <code>Analyst</code>.</li>
      <li>Filter by <em>Action</em> or search by username/CVE.</li>
      <li>Click <strong>Export Audit CSV</strong> for compliance evidence.</li>
      <li>Click <strong>Test Delete Prevention (TC-13)</strong> or <strong>Test Update Prevention</strong> to verify dual-layer API <code>403</code> + DB trigger protection.</li>
    </ol>
  </div>
  <div class="step-box">
    <h3 style="margin-top:0;">Users, RBAC &amp; Asset CMDB</h3>
    <ol>
      <li>Switch to <code>System Administrator — omar.admin</code>.</li>
      <li>Use <strong>Provision New User</strong> to add accounts (min. 8-char password; duplicate emails/usernames return <code>409</code>).</li>
      <li>Toggle user statuses (<code>ACTIVE / INACTIVE / LOCKED</code>) — every change is audited.</li>
      <li>View the bottom CMDB table to verify which IT Developer owns each server.</li>
    </ol>
  </div>
</div>
<div class="shot-frame">
  <img src="${shotAudit}" alt="Audit Log Guide">
  <div class="shot-cap">Immutable Audit Trail — Append-only compliance ledger with live DELETE/PUT immutability verification banner.</div>
</div>

<h2>7. Using SecOps Hub on Mobile &amp; Troubleshooting</h2>
<div class="mobile-row">
  <img src="${shotMobile}" alt="Mobile Usage">
  <div>
    <h3 style="margin-top:0;">Mobile Navigation (Phones &amp; Tablets)</h3>
    <ul>
      <li>Tap the top-right <strong>hamburger menu (☰)</strong> to access all 6 modules, switch your <strong>Active Role</strong>, or open <strong>Sign In</strong>.</li>
      <li>Cards and workspace panes stack vertically with zero page overflow; swipe tables horizontally when inspecting wide columns.</li>
    </ul>
    <h3 style="margin-top:8px;">Common Messages &amp; Quick Fixes</h3>
    <table style="margin-bottom:0;">
      <thead>
        <tr><th>Message</th><th>Cause &amp; Resolution</th></tr>
      </thead>
      <tbody>
        <tr><td><code>CVSS must be between 0.0 and 10.0</code></td><td>Score outside range — enter a value between <code>0.0</code> and <code>10.0</code>.</td></tr>
        <tr><td><code>HTTP 400: Remediation comment is mandatory</code></td><td>Comment left blank on <code>PENDING_VERIFICATION</code> or Reopen — type a brief fix/rejection note and save again.</td></tr>
        <tr><td><code>HTTP 401: Invalid Scanner API Bearer token</code></td><td>Wrong token on <code>/ingestion.html</code> — click <strong>Valid Token</strong> (<code>secops-scanner-token-2026</code>).</td></tr>
        <tr><td><code>HTTP 403: Only Security Analyst or Admin...</code></td><td>Developer tried closing a ticket — switch role to <code>sarah.analyst</code> or <code>omar.admin</code>.</td></tr>
        <tr><td><code>HTTP 403: Audit logs are append-only</code></td><td>Expected security control — audit logs cannot be modified or deleted by any user.</td></tr>
      </tbody>
    </table>
  </div>
</div>

</body>
</html>`;
}

async function run() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-proxy-server']
  });
  try {
    const page = await browser.newPage();
    await page.setContent(buildHtml(), { waitUntil: 'load' });
    await page.pdf({
      path: OUT_PDF,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      margin: { top: '18mm', right: '14mm', bottom: '18mm', left: '14mm' },
      headerTemplate: `
        <div style="width:100%;font-size:7.5pt;color:#64748b;font-family:'Segoe UI',Arial,sans-serif;padding:0 14mm;display:flex;justify-content:space-between;">
          <span>SecOps Hub v2.0 — Website User Manual &amp; Operating Instructions</span>
          <span>User Documentation</span>
        </div>`,
      footerTemplate: `
        <div style="width:100%;font-size:7.5pt;color:#64748b;font-family:'Segoe UI',Arial,sans-serif;padding:0 14mm;display:flex;justify-content:space-between;">
          <span>Live: https://secops-hub-theta.vercel.app</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>`
    });
    const stat = fs.statSync(OUT_PDF);
    console.log(`User Manual PDF generated: ${OUT_PDF} (${Math.round(stat.size / 1024)} KB)`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
