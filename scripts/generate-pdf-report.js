'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const SHOTS_DIR = path.join(ROOT, 'demos', 'screenshots');
const OUT_PDF = path.join(DOCS_DIR, 'SecOps_Hub_Technical_Report_and_Doctor_Guide.pdf');

function imgDataUri(filename) {
  const full = path.join(SHOTS_DIR, filename);
  if (!fs.existsSync(full)) return '';
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:image/png;base64,${b64}`;
}

function buildHtml() {
  const shotDash = imgDataUri('06-dashboard-tc12-ciso-kpis.png');
  const shotNeg = imgDataUri('04-negative-tc08-unauthorized-closure.png');
  const shotIngest = imgDataUri('02-ingestion-tc04-dedup.png');
  const shotAlerts = imgDataUri('05-alerts-tc11-sla-escalation.png');
  const shotAudit = imgDataUri('07-audit-tc13-immutability.png');
  const shotMobile = imgDataUri('08-mobile-tc14-dashboard.png');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>SecOps Hub v2.0 — Technical Documentation & Doctor Defense Guide</title>
<style>
  @page {
    size: A4;
    margin: 18mm 15mm 18mm 15mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    color: #132236;
    font-size: 9.8pt;
    line-height: 1.48;
    margin: 0;
  }
  .cover {
    page-break-after: always;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    min-height: 252mm;
    padding: 14mm 10mm 8mm 10mm;
    border-top: 6px solid #0f2744;
  }
  .cover-tag {
    color: #1d4ed8;
    font-weight: 700;
    font-size: 9.5pt;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .cover h1 {
    font-size: 27pt;
    line-height: 1.15;
    color: #0f2744;
    margin: 10px 0 12px 0;
  }
  .cover-sub {
    font-size: 12pt;
    color: #475569;
    max-width: 150mm;
    margin-bottom: 18px;
  }
  .live-pill {
    display: inline-block;
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    color: #1e3a8a;
    padding: 7px 14px;
    border-radius: 6px;
    font-family: Consolas, monospace;
    font-size: 9.5pt;
    font-weight: 600;
  }
  .cover-meta {
    border-top: 1px solid #cbd5e1;
    padding-top: 10px;
    display: flex;
    justify-content: space-between;
    font-size: 9pt;
    color: #475569;
  }
  h2 {
    color: #0f2744;
    font-size: 14pt;
    border-bottom: 2px solid #0f2744;
    padding-bottom: 4px;
    margin: 18px 0 10px 0;
    page-break-after: avoid;
  }
  h3 {
    color: #1e3a8a;
    font-size: 11pt;
    margin: 12px 0 6px 0;
    page-break-after: avoid;
  }
  p { margin: 0 0 8px 0; }
  ul, ol { margin: 0 0 8px 0; padding-left: 18px; }
  li { margin-bottom: 3px; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 12px 0;
    font-size: 8.6pt;
    page-break-inside: auto;
  }
  tr { page-break-inside: avoid; }
  th {
    background: #0f2744;
    color: #ffffff;
    text-align: left;
    padding: 6px 8px;
    font-weight: 600;
  }
  td {
    border: 1px solid #d8e0ea;
    padding: 5px 8px;
    vertical-align: top;
  }
  tbody tr:nth-child(even) td { background: #f8fafc; }
  .badge-pass {
    display: inline-block;
    background: #d1fae5;
    color: #065f46;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 8pt;
  }
  .callout {
    background: #f4f6f9;
    border-left: 4px solid #1d4ed8;
    padding: 9px 12px;
    border-radius: 0 6px 6px 0;
    margin: 8px 0 12px 0;
    page-break-inside: avoid;
  }
  .callout-navy {
    background: #0f2744;
    color: #ffffff;
    padding: 10px 14px;
    border-radius: 6px;
    margin: 10px 0 12px 0;
    page-break-inside: avoid;
  }
  .arch-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 7px;
    margin: 8px 0 12px 0;
    page-break-inside: avoid;
  }
  .arch-tier {
    border: 1px solid #cbd5e1;
    border-left: 5px solid #0f2744;
    border-radius: 5px;
    padding: 7px 10px;
    background: #ffffff;
  }
  .arch-tier > strong:first-child { color: #0f2744; font-size: 9.2pt; display: block; margin-bottom: 2px; }
  .shot-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 10px 0 12px 0;
    page-break-inside: avoid;
  }
  .shot-card {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    overflow: hidden;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .shot-card img {
    width: 100%;
    height: auto;
    display: block;
    border-bottom: 1px solid #e2e8f0;
  }
  .shot-caption {
    padding: 5px 8px;
    font-size: 8pt;
    color: #334155;
    background: #f8fafc;
    font-weight: 600;
  }
  .mobile-wrap {
    display: grid;
    grid-template-columns: 150px 1fr;
    gap: 14px;
    align-items: start;
    page-break-inside: avoid;
    margin: 8px 0 12px 0;
  }
  .mobile-wrap > img {
    width: 150px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
  }
  code {
    font-family: Consolas, monospace;
    background: #eef2f7;
    padding: 1px 4px;
    border-radius: 3px;
    font-size: 8.5pt;
  }
  .page-break { page-break-before: always; }
  .qa-item {
    border: 1px solid #d8e0ea;
    border-radius: 6px;
    padding: 8px 10px;
    margin-bottom: 8px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .qa-q { color: #0f2744; font-weight: 700; margin-bottom: 3px; }
</style>
</head>
<body>

<!-- COVER PAGE -->
<section class="cover">
  <div>
    <div class="cover-tag">IEEE Std 830-1998 Phase 2 — Implementation Report &amp; Doctor Defense Guide</div>
    <h1>IT Security Vulnerability &amp; Incident Tracking Platform (SecOps Hub v2.0)</h1>
    <p class="cover-sub">
      Complete Technical Documentation, 5-Module MVC Architecture Walkthrough, Verification Matrix (TC-01 to TC-14), and Live Defense Script.
    </p>
    <div class="live-pill">Live Production URL: https://secops-hub-theta.vercel.app</div>

    <h3 style="margin-top:24px;">Project Team Members</h3>
    <table>
      <thead>
        <tr><th style="width:40px;">No.</th><th>Student Name</th><th style="width:120px;">Student ID</th><th>Defense Focus</th></tr>
      </thead>
      <tbody>
        <tr><td>1</td><td>Sarah Ahmed Saeed</td><td>692400287</td><td>Overview, SRS Scope &amp; Module 1 (TC-01, TC-02)</td></tr>
        <tr><td>2</td><td>Tawfik Hossam Tawfik</td><td>692400139</td><td>4-Tier MVC Architecture &amp; Vercel Production Deployment</td></tr>
        <tr><td>3</td><td>Abdelrahman Ashraf</td><td>692400138</td><td>Module 3 Lifecycle &amp; Mandatory Comment (TC-05..TC-07)</td></tr>
        <tr><td>4</td><td>Youssef Mina Ghais</td><td>692400105</td><td>Module 5 Executive Dashboard, KPIs &amp; Exports (TC-12)</td></tr>
        <tr><td>5</td><td>Omar Saeed Mahran</td><td>692400130</td><td>Users/RBAC (UC-07), Negative RBAC (TC-08) &amp; OWASP</td></tr>
        <tr><td>6</td><td>Omar Alaa-Eldin</td><td>692400147</td><td>Module 2 Scanner Ingestion &amp; Deduplication (TC-03, TC-04)</td></tr>
        <tr><td>7</td><td>Mohamed Mostafa</td><td>692400131</td><td>Module 5 Immutable Audit Trail &amp; DB Triggers (TC-13)</td></tr>
        <tr><td>8</td><td>Amr Mohamed Nasr-Eldin</td><td>692400172</td><td>7-Table 3NF Database Schema &amp; SQLi Prevention</td></tr>
        <tr><td>9</td><td>Mostafa Hossam</td><td>692400163</td><td>Strategy/Observer Patterns &amp; Module 4 Alerts (TC-11)</td></tr>
        <tr><td>10</td><td>Mohamed Saleh</td><td>692400115</td><td>QA Verification (14/14 PASS), Mobile UI (TC-14) &amp; Demos</td></tr>
      </tbody>
    </table>
  </div>

  <div class="cover-meta">
    <span>Enterprise Security &amp; Operations Division · Software Engineering</span>
    <span>Version 2.0 · December 10, 2026</span>
  </div>
</section>

<!-- SECTION 1: EXECUTIVE SUMMARY & ARCHITECTURE -->
<h2>1. Executive Summary &amp; 4-Tier Layered MVC Architecture</h2>
<p>
  <strong>SecOps Hub v2.0</strong> centralizes enterprise vulnerability tracking, automated CVSS v3.1/v4.0 risk classification, CMDB asset-owner routing, scanner deduplication, role-gated remediation verification, SLA breach escalation, and tamper-evident compliance auditing (ISO/IEC 27001 &amp; SOC 2 Type II).
</p>

<div class="arch-grid">
  <div class="arch-tier">
    <strong>Tier 1 — Responsive Presentation Layer (HTML5 + Bootstrap 5.3 + Vanilla ES6 JS)</strong>
    6 views: Executive Dashboard (<code>/dashboard.html</code>), Ticket Workspace (<code>/index.html</code>), Scanner Ingestion (<code>/ingestion.html</code>), SLA &amp; Alerts (<code>/alerts.html</code>), Immutable Audit Logs (<code>/audit-logs.html</code>), and Users &amp; RBAC (<code>/admin.html</code>).
  </div>
  <div class="arch-tier">
    <strong>Tier 2 — API Gateway &amp; Security Middleware (Express.js)</strong>
    Helmet CSP security headers, Express Rate Limiter (600 req/min), JWT authentication (<code>bcrypt</code> cost 12), Scanner API Bearer token guard, and 6-role server-side RBAC middleware.
  </div>
  <div class="arch-tier">
    <strong>Tier 3 — MVC Controllers, 5 Core Domain Modules &amp; Design Patterns</strong>
    <code>VulnerabilityService</code> + <strong>Strategy Pattern</strong> (<code>StandardCvssSlaStrategy</code>), <code>LifecycleService</code>, <code>AlertingService</code>, <code>ReportingService</code>, and <strong>Observer Pattern</strong> (<code>TicketEventPublisher</code> → <code>AuditLogObserver</code> + <code>NotificationObserver</code>).
  </div>
  <div class="arch-tier">
    <strong>Tier 4 — Persistence Layer (7 Normalized 3NF Tables + Immutability Triggers)</strong>
    6 parameterized Repository classes backed by PostgreSQL 15+ DDL (<code>schema.postgres.sql</code>) and embedded Node SQLite (<code>database.js</code>) with <code>BEFORE UPDATE</code> / <code>BEFORE DELETE</code> abort triggers on <code>audit_logs</code>.
  </div>
</div>

<h2>2. Database Design (7 Normalized 3NF Tables)</h2>
<table>
  <thead>
    <tr><th>Table</th><th>Primary Key</th><th>Foreign Keys</th><th>Key Constraints &amp; Purpose</th></tr>
  </thead>
  <tbody>
    <tr><td><code>roles</code></td><td><code>role_id</code></td><td>—</td><td>6 RBAC roles (<code>UNIQUE role_name</code>) + JSON permission matrices.</td></tr>
    <tr><td><code>users</code></td><td><code>user_id</code></td><td><code>role_id → roles</code></td><td>Unique username/email, bcrypt (cost 12) password hash, <code>ACTIVE/INACTIVE/LOCKED</code>.</td></tr>
    <tr><td><code>assets</code></td><td><code>asset_id</code></td><td><code>owner_id → users</code></td><td>CMDB inventory (hostname, IP, FQDN, environment, criticality) for auto-routing.</td></tr>
    <tr><td><code>vulnerabilities</code></td><td><code>vulnerability_id</code></td><td><code>asset_id, logged_by_id, assigned_to_id</code></td><td><code>CHECK (cvss_score 0.0..10.0)</code>, severity, status, <code>occurrence_count</code>, SLA date, <code>closed_at</code>.</td></tr>
    <tr><td><code>comments</code></td><td><code>comment_id</code></td><td><code>vulnerability_id, author_id</code></td><td>Mandatory developer remediation notes &amp; analyst verification/reopen comments.</td></tr>
    <tr><td><code>notifications</code></td><td><code>notification_id</code></td><td><code>vulnerability_id, recipient_id</code></td><td>SMTP/Slack/Teams alerts, delivery status, and HMAC-SHA256 webhook signature.</td></tr>
    <tr><td><code>audit_logs</code></td><td><code>log_id</code></td><td><code>vulnerability_id, actor_id</code></td><td><strong>Append-only immutable trail</strong>; <code>UPDATE</code>/<code>DELETE</code> aborted by DB triggers &amp; API <code>403</code>.</td></tr>
  </tbody>
</table>

<h2>3. Implementation of the 5 Core Modules (+ UC-07 RBAC)</h2>
<table>
  <thead>
    <tr><th style="width:125px;">Module</th><th style="width:110px;">SRS IDs</th><th>Implemented Capabilities &amp; Business Rules</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Mod 1: Vulnerability &amp; Auto-SLA</strong></td>
      <td><code>REQ-SYS-101..103</code></td>
      <td>Validates CVSS <code>0.0–10.0</code> (rejects <code>12.5</code>), auto-maps asset owner from CMDB, calculates SLA via Strategy Pattern: Critical <code>+7d</code>, High <code>+14d</code>, Medium <code>+30d</code>, Low <code>+90d</code>.</td>
    </tr>
    <tr>
      <td><strong>Mod 2: Scanner Ingestion &amp; Dedup</strong></td>
      <td><code>REQ-SYS-201..202</code></td>
      <td><code>POST /api/v1/vulnerabilities/ingest</code> with Bearer token auth (<code>401</code> invalid / <code>201</code> valid); deduplicates active (<code>status != CLOSED</code>) findings matching <code>(cve_id + asset_id)</code> by incrementing <code>occurrence_count</code>.</td>
    </tr>
    <tr>
      <td><strong>Mod 3: Ticket Lifecycle &amp; Verification</strong></td>
      <td><code>REQ-SYS-301..303</code>, <code>BR-02</code></td>
      <td>State machine (<code>OPEN → IN_PROGRESS → PENDING_VERIFICATION → CLOSED / RISK_ACCEPTED</code>); requires remediation comment (<code>HTTP 400</code> if blank); restricts <code>CLOSED</code> to Analyst/Admin (<code>HTTP 403</code> for Developer); mandatory reopen reason; 90-day Risk Accepted expiry.</td>
    </tr>
    <tr>
      <td><strong>Mod 4: Alerting &amp; SLA Escalation</strong></td>
      <td><code>REQ-SYS-401..403</code>, <code>BR-01</code></td>
      <td>Immediate assignment alerts on Critical/High; on-demand &amp; scheduled sweep dispatches 48h SLA warnings, overdue Critical CISO escalations, and unassigned Critical &gt;24h alerts.</td>
    </tr>
    <tr>
      <td><strong>Mod 5: Executive Dashboard &amp; Audit</strong></td>
      <td><code>REQ-SYS-501..602</code></td>
      <td>Live KPIs (Open, MTTR, Exposure Score, SLA %), HTML5 Canvas severity chart, multi-attribute filters (&lt;10 ms), CSV &amp; printable PDF export, and dual-layer immutable audit log.</td>
    </tr>
    <tr>
      <td><strong>Mod 6 (UC-07): Users &amp; RBAC</strong></td>
      <td><code>NFR-SEC-01..02</code>, <code>UC-07</code></td>
      <td>Admin provisioning with duplicate username/email conflict checks (<code>HTTP 409</code>), live role/status updates logged to audit trail, and CMDB asset directory.</td>
    </tr>
  </tbody>
</table>

<!-- PAGE BREAK: LIVE UI EVIDENCE -->
<div class="page-break"></div>
<h2>4. Live Application Visual Verification (Desktop &amp; Mobile)</h2>

<div class="shot-grid">
  <div class="shot-card">
    <img src="${shotDash}" alt="Executive Dashboard TC-12">
    <div class="shot-caption">TC-12 · CISO Executive Dashboard KPIs, Canvas Chart &amp; CRITICAL Filter (&lt;10ms)</div>
  </div>
  <div class="shot-card">
    <img src="${shotNeg}" alt="Negative RBAC Test TC-08">
    <div class="shot-caption">TC-08 · Negative RBAC Test: IT Developer Closure Blocked (HTTP 403 Forbidden)</div>
  </div>
  <div class="shot-card">
    <img src="${shotIngest}" alt="Scanner Deduplication TC-04">
    <div class="shot-caption">TC-04 · Automated Scanner Deduplication on Active CVE+Asset (2x Count)</div>
  </div>
  <div class="shot-card">
    <img src="${shotAudit}" alt="Immutable Audit Log TC-13">
    <div class="shot-caption">TC-13 · Immutable Audit Trail: DELETE Blocked by API 403 + DB Trigger</div>
  </div>
</div>

<div class="mobile-wrap">
  <img src="${shotMobile}" alt="Mobile Responsive View TC-14">
  <div>
    <h3 style="margin-top:0;">TC-14 · Responsive Mobile Layout (375×812)</h3>
    <p>Verified across <code>dashboard.html</code>, <code>index.html</code>, and <code>audit-logs.html</code> using Bootstrap 5 responsive breakpoints:</p>
    <ul>
      <li>Top navigation collapses cleanly into an accessible hamburger menu with Role Switcher &amp; Sign In controls.</li>
      <li>KPI strip, filters, and split-pane ticket workspace stack vertically with <strong>0 px horizontal overflow</strong>.</li>
      <li>Dedicated <code>@media print</code> stylesheet produces clean executive PDF compliance reports.</li>
    </ul>
    <div class="shot-card" style="margin-top:8px;">
      <img src="${shotAlerts}" alt="SLA Escalation Alerts TC-11">
      <div class="shot-caption">TC-11 · Automated 48h SLA Warning &amp; CISO Breach Escalation Dispatched</div>
    </div>
  </div>
</div>

<h2>5. Complete Verification Matrix (TC-01 through TC-14 — 14/14 PASS)</h2>
<table>
  <thead>
    <tr><th style="width:52px;">TC ID</th><th style="width:68px;">Module</th><th>Executed Test Scenario</th><th>Observed Verification Output</th><th style="width:52px;">Status</th></tr>
  </thead>
  <tbody>
    <tr><td><strong>TC-01</strong></td><td>Mod 1</td><td>Log Critical Vulnerability &amp; Auto-SLA</td><td><code>CVE-2026-31892</code> (9.8) → CRITICAL, +7d SLA, owner <code>abdelrahman.backend</code></td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-02</strong></td><td>Mod 1</td><td>Reject Out-of-Range CVSS (12.5)</td><td>Blocked with <code>CVSS must be between 0.0 and 10.0</code>; no row inserted</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-03</strong></td><td>Mod 2</td><td>Scanner Batch Ingestion + Auth Guard</td><td>Bad token → <code>HTTP 401</code>; Valid 2-CVE batch → <code>HTTP 201</code> (2 created)</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-04</strong></td><td>Mod 2</td><td>Deduplication on Active CVE + Asset</td><td>Re-scan incremented <code>occurrence_count</code> 1 → 2; zero duplicates</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-05</strong></td><td>Mod 3</td><td>Developer Moves OPEN → IN_PROGRESS</td><td>Status updated &amp; appended to immutable audit log</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-06</strong></td><td>Mod 3</td><td><strong>Negative:</strong> Pending Verification w/o Comment</td><td>Rejected with <code>HTTP 400: Remediation comment is mandatory</code></td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-07</strong></td><td>Mod 3</td><td><strong>Positive:</strong> Pending Verification w/ Comment</td><td>Comment saved, status <code>PENDING_VERIFICATION</code>, Analyst notified</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-08</strong></td><td>Mod 3</td><td><strong>Negative RBAC:</strong> Developer Closes Ticket</td><td>Rejected with <code>HTTP 403 Forbidden</code> (Analyst/Admin only)</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-09</strong></td><td>Mod 3</td><td>Analyst Verifies &amp; Closes Ticket</td><td>Status <code>CLOSED</code>, <code>closed_at</code> stamped, MTTR recalculated</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-10</strong></td><td>Mod 3</td><td>Analyst Rejects Fix &amp; Reopens</td><td>Reverted to <code>OPEN</code> with mandatory reason; Developer alerted</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-11</strong></td><td>Mod 4</td><td>48h Warning &amp; CISO Breach Escalation</td><td>Both <code>SLA_WARNING_48H</code> &amp; <code>SLA_BREACH_ESCALATION</code> generated</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-12</strong></td><td>Mod 5</td><td>Executive Dashboard KPIs &amp; Filter</td><td>KPIs &amp; Canvas chart filtered to CRITICAL in &lt;10 ms (&lt;2.0s SLA)</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-13</strong></td><td>Mod 5</td><td>Immutable Audit Log &amp; Delete Block</td><td>All transitions logged; <code>DELETE/PUT</code> blocked by API <code>403</code> + DB trigger</td><td><span class="badge-pass">PASS</span></td></tr>
    <tr><td><strong>TC-14</strong></td><td>UI-RESP</td><td>Mobile (375×812) vs Desktop (1440×900)</td><td>Responsive Bootstrap 5 grid &amp; navbar verified; zero overflow</td><td><span class="badge-pass">PASS</span></td></tr>
  </tbody>
</table>

<!-- PAGE BREAK: DOCTOR DEFENSE SCRIPT & Q&A -->
<div class="page-break"></div>
<h2>6. Live Doctor Presentation Walkthrough Script (8–10 Minutes)</h2>

<div class="callout-navy">
  <strong>Opening Pitch (30 sec):</strong> "Good morning Doctor. We built <strong>SecOps Hub v2.0</strong>, a full-stack vulnerability &amp; incident tracking platform implementing our IEEE 830 SRS across 5 core MVC modules. It automates CVSS-to-SLA scheduling, CMDB owner assignment, scanner deduplication, role-gated verification, SLA breach escalation, and tamper-evident audit logging — deployed live at <strong>https://secops-hub-theta.vercel.app</strong>."
</div>

<ol>
  <li><strong>Executive Dashboard (<code>TC-12</code>):</strong> Open <code>/dashboard.html</code> as <code>CISO — youssef.ciso</code>. Highlight the 4 KPIs, filter <em>Severity → CRITICAL</em>, show query latency (&lt;10 ms), Canvas chart, and CSV/PDF export.</li>
  <li><strong>Log Vulnerability &amp; Negative CVSS Check (<code>TC-02</code> → <code>TC-01</code>):</strong> Switch to <code>Security Analyst — sarah.analyst</code> on <code>/index.html</code>. Open <em>Log Vulnerability</em>, pick <code>prod-auth-gw-01</code> (auto-shows owner <code>abdelrahman.backend</code>), try CVSS <code>12.5</code> (blocked), then enter <code>9.8</code> (preview shows CRITICAL +7d) and create.</li>
  <li><strong>Scanner Auth &amp; Deduplication (<code>TC-03</code> → <code>TC-04</code>):</strong> On <code>/ingestion.html</code>, click <em>Invalid Token → Ingest</em> (proves <code>HTTP 401</code>), then <em>Valid Token → Load 2-CVE Batch → Ingest</em> (<code>HTTP 201</code>), then <em>Load Dedup Re-Scan → Ingest</em> (shows <code>DEDUPLICATED 2x</code>).</li>
  <li><strong>Lifecycle &amp; Negative RBAC Tests (<code>TC-05</code>–<code>TC-10</code>):</strong> On <code>/index.html</code>, switch to <code>IT Developer — abdelrahman.backend</code>. Move ticket to <code>IN_PROGRESS</code>. Try <code>PENDING_VERIFICATION</code> with blank comment → show <strong>HTTP 400</strong> (<code>TC-06</code>). Add patch comment → succeeds (<code>TC-07</code>). Try setting status to <code>CLOSED</code> as Developer → show <strong>HTTP 403 Forbidden</strong> (<code>TC-08</code>). Switch to <code>Security Analyst</code> → click <em>Verify &amp; Close</em> (<code>TC-09</code>), then reopen <code>CVE-2026-30811</code> with a rejection note (<code>TC-10</code>).</li>
  <li><strong>SLA Escalations (<code>TC-11</code>):</strong> On <code>/alerts.html</code>, click <em>Run SLA Escalation Check</em> to generate live 48h warning + CISO breach escalation alerts.</li>
  <li><strong>Audit Immutability (<code>TC-13</code>) &amp; Mobile View (<code>TC-14</code>):</strong> On <code>/audit-logs.html</code> as <code>System Administrator — omar.admin</code>, click <em>Test Delete Prevention (TC-13)</em> to show API <code>403</code> + DB trigger proof. Press <code>F12</code> → switch to <code>375×812</code> mobile view to show zero horizontal overflow.</li>
</ol>

<div class="callout">
  <strong>Demo Credentials:</strong> Password for all seeded accounts is <code>SecOps@2026!</code> (bcrypt cost 12) · Scanner Bearer Token: <code>secops-scanner-token-2026</code> · Pre-recorded backup demo videos: <code>demos/secops-hub-full-demo-desktop.webm</code> and <code>demos/secops-hub-mobile-responsive.webm</code>.
</div>

<h2>7. Anticipated Doctor Questions &amp; Model Answers</h2>

<div class="qa-item">
  <div class="qa-q">Q1: Why use Strategy and Observer design patterns instead of placing logic in Express routes?</div>
  <div><strong>Strategy</strong> (<code>StandardCvssSlaStrategy</code>) isolates CVSS-to-SLA rules so compliance policies can be swapped without modifying <code>VulnerabilityService</code>. <strong>Observer</strong> (<code>TicketEventPublisher</code> → <code>AuditLogObserver</code> + <code>NotificationObserver</code>) guarantees every mutation emits audit logs and alerts while keeping ticket writes resilient even if a webhook/email channel fails.</div>
</div>

<div class="qa-item">
  <div class="qa-q">Q2: What stops an IT Developer from closing a ticket by sending a direct Postman/curl PATCH request?</div>
  <div>RBAC is enforced server-side inside <code>LifecycleService.changeStatus()</code> using the verified JWT role. Any non-Analyst/non-Admin request setting <code>status = CLOSED</code> receives <code>HTTP 403 Forbidden (UNAUTHORIZED_CLOSURE)</code> regardless of UI state (verified in <code>TC-08</code>).</div>
</div>

<div class="qa-item">
  <div class="qa-q">Q3: Why can't even the System Administrator delete an audit log?</div>
  <div>ISO/IEC 27001 and SOC 2 Type II require tamper-evident append-only audit trails (<code>REQ-SYS-602</code>). We enforce 3-layer defense: (1) <code>AuditLogRepository</code> has no update/delete methods, (2) API returns <code>HTTP 403</code> on <code>PUT/PATCH/DELETE</code>, and (3) database triggers (<code>trg_audit_logs_no_update</code>, <code>trg_audit_logs_no_delete</code>) abort raw SQL mutations.</div>
</div>

<div class="qa-item">
  <div class="qa-q">Q4: How does deduplication handle a vulnerability that reappears after being closed?</div>
  <div>Deduplication only matches <strong>active</strong> tickets (<code>status != 'CLOSED'</code>) on <code>(cve_id + asset_id)</code>. A regression after closure opens a fresh ticket so historical MTTR and closure audit evidence remain intact.</div>
</div>

<div class="qa-item">
  <div class="qa-q">Q5: How did you mitigate OWASP Top 10 vulnerabilities (SQLi, XSS, Broken Auth)?</div>
  <div>100% parameterized SQL statements across all 6 repositories (SQLi), central <code>SecOps.esc()</code> HTML escaping + Helmet CSP <code>script-src 'self'</code> (XSS), CSV formula-injection escaping, <code>bcryptjs</code> cost 12 + signed JWTs + rate limiting (600 req/min).</div>
</div>

<div class="qa-item">
  <div class="qa-q">Q6: Your SRS specifies PostgreSQL 15+ — how does the Vercel deployment relate to it?</div>
  <div>We provide the full 7-table PostgreSQL 15+ DDL &amp; PL/pgSQL immutability triggers in <code>src/db/schema.postgres.sql</code>, and run the exact same 3NF schema and triggers in Node's embedded SQLite engine for instant local grading and Vercel hosting. Because all SQL is encapsulated in the Repository tier, switching to managed PostgreSQL (Supabase/Neon) requires zero controller, service, or UI changes.</div>
</div>

</body>
</html>`;
}

async function generatePdf() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  const html = buildHtml();
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-proxy-server']
  });
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: OUT_PDF,
      format: 'A4',
      printBackground: true,
      displayHeaderFooter: true,
      margin: { top: '18mm', right: '14mm', bottom: '18mm', left: '14mm' },
      headerTemplate: `
        <div style="width:100%;font-size:7.5pt;color:#64748b;font-family:'Segoe UI',Arial,sans-serif;padding:0 14mm;display:flex;justify-content:space-between;">
          <span>SecOps Hub v2.0 — Technical Report &amp; Doctor Defense Guide</span>
          <span>IEEE Std 830-1998 Baseline</span>
        </div>`,
      footerTemplate: `
        <div style="width:100%;font-size:7.5pt;color:#64748b;font-family:'Segoe UI',Arial,sans-serif;padding:0 14mm;display:flex;justify-content:space-between;">
          <span>Live: https://secops-hub-theta.vercel.app</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>`
    });
    const stat = fs.statSync(OUT_PDF);
    console.log(`PDF generated: ${OUT_PDF} (${Math.round(stat.size / 1024)} KB)`);
  } finally {
    await browser.close();
  }
}

generatePdf().catch((err) => {
  console.error(err);
  process.exit(1);
});
