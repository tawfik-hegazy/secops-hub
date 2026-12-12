'use strict';

const fs = require('node:fs');
const path = require('node:path');
const PptxGenJS = require('pptxgenjs');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const SHOTS_DIR = path.join(ROOT, 'demos', 'screenshots');
const OUT_PPTX = path.join(DOCS_DIR, 'SecOps_Hub_Doctor_Defense_Presentation.pptx');

const C = {
  navy: '0F2744',
  navySoft: '1A3A63',
  accent: '1D4ED8',
  accentLight: 'DBEAFE',
  surface: 'F4F6F9',
  white: 'FFFFFF',
  border: 'CBD5E1',
  ink: '132236',
  muted: '475569',
  red: 'B91C1C',
  redBg: 'FEF2F2',
  orange: 'C2410C',
  amber: 'A16207',
  green: '047857',
  greenBg: 'D1FAE5'
};

function addChrome(slide, title, subtitle, slideNum, totalSlides = 12) {
  slide.background = { color: C.surface };
  // Top Navy Header Bar
  slide.addShape('rect', { x: 0, y: 0, w: 13.333, h: 0.92, fill: { color: C.navy }, line: { color: C.navy } });
  slide.addText(title, {
    x: 0.55, y: 0.14, w: 9.8, h: 0.42,
    fontFace: 'Segoe UI', fontSize: 21, bold: true, color: C.white
  });
  slide.addText(subtitle, {
    x: 0.55, y: 0.54, w: 10.2, h: 0.28,
    fontFace: 'Segoe UI', fontSize: 10.5, color: 'BFDBFE'
  });
  slide.addText('SecOps Hub v2.0', {
    x: 11.0, y: 0.28, w: 1.85, h: 0.32, align: 'right',
    fontFace: 'Segoe UI', fontSize: 11, bold: true, color: '93C5FD'
  });
  // Subtle Footer
  slide.addShape('line', { x: 0.55, y: 7.05, w: 12.23, h: 0, line: { color: C.border, pt: 0.75 } });
  slide.addText('Live Production: https://secops-hub-theta.vercel.app  |  IEEE Std 830-1998 Phase 2 Defense', {
    x: 0.55, y: 7.12, w: 10.0, h: 0.28,
    fontFace: 'Segoe UI', fontSize: 8.5, color: C.muted
  });
  slide.addText(`${slideNum} / ${totalSlides}`, {
    x: 11.4, y: 7.12, w: 1.38, h: 0.28, align: 'right',
    fontFace: 'Segoe UI', fontSize: 8.5, bold: true, color: C.navy
  });
}

function addCard(slide, x, y, w, h, title, lines, accentColor = C.accent) {
  slide.addShape('rect', { x, y, w, h, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  slide.addShape('rect', { x, y, w: 0.08, h, fill: { color: accentColor }, line: { color: accentColor } });
  slide.addText(title, {
    x: x + 0.22, y: y + 0.12, w: w - 0.34, h: 0.32,
    fontFace: 'Segoe UI', fontSize: 12.5, bold: true, color: C.navy
  });
  const bodyRuns = lines.map((line) => ({
    text: line,
    options: { bullet: { indent: 12 }, breakLine: true, fontSize: 10, color: C.ink, paraSpaceAfter: 4 }
  }));
  slide.addText(bodyRuns, {
    x: x + 0.22, y: y + 0.46, w: w - 0.34, h: h - 0.56,
    fontFace: 'Segoe UI', valign: 'top'
  });
}

function shot(name) {
  return path.join(SHOTS_DIR, name);
}

async function generatePptx() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE'; // 13.333 x 7.5 in
  pptx.author = 'SecOps Hub Team';
  pptx.title = 'SecOps Hub v2.0 — Doctor Defense Presentation';
  pptx.subject = 'IT Security Vulnerability & Incident Tracking Platform';

  // =========================================================================
  // SLIDE 1: TITLE SLIDE
  // =========================================================================
  const s1 = pptx.addSlide();
  s1.background = { color: C.navy };
  s1.addShape('rect', { x: 0, y: 0, w: 0.28, h: 7.5, fill: { color: C.accent }, line: { color: C.accent } });
  s1.addText('IEEE STD 830-1998 SOFTWARE ENGINEERING — PHASE 2 DEFENSE', {
    x: 0.85, y: 1.15, w: 11.5, h: 0.35,
    fontFace: 'Segoe UI', fontSize: 11.5, bold: true, color: '93C5FD', charSpacing: 1.5
  });
  s1.addText('IT Security Vulnerability &\nIncident Tracking Platform', {
    x: 0.85, y: 1.65, w: 11.4, h: 1.65,
    fontFace: 'Segoe UI', fontSize: 38, bold: true, color: C.white
  });
  s1.addText('SecOps Hub (v2.0) — Responsive HTML5 + Bootstrap 5 Front-End & 5-Module MVC Backend', {
    x: 0.85, y: 3.45, w: 11.2, h: 0.45,
    fontFace: 'Segoe UI', fontSize: 15, color: 'E2E8F0'
  });
  // Live URL badge
  s1.addShape('roundRect', { x: 0.85, y: 4.35, w: 6.4, h: 0.62, fill: { color: C.navySoft }, line: { color: '60A5FA', pt: 1.2 }, rectRadius: 0.08 });
  s1.addText('Live Website:  https://secops-hub-theta.vercel.app', {
    x: 1.05, y: 4.48, w: 6.0, h: 0.36,
    fontFace: 'Consolas', fontSize: 13, bold: true, color: C.white
  });
  // Summary pills
  const pills = ['5+ Core MVC Modules', '6 RBAC User Roles', '14 / 14 Test Cases PASS', 'Desktop + Mobile Verified'];
  pills.forEach((p, idx) => {
    const px = 0.85 + idx * 2.95;
    s1.addShape('roundRect', { x: px, y: 5.45, w: 2.75, h: 0.48, fill: { color: '163254' }, line: { color: '335B8A', pt: 0.8 }, rectRadius: 0.06 });
    s1.addText(p, { x: px, y: 5.54, w: 2.75, h: 0.3, align: 'center', fontFace: 'Segoe UI', fontSize: 10.5, bold: true, color: 'DBEAFE' });
  });
  s1.addText('Enterprise Security & Operations Division  |  December 10, 2026', {
    x: 0.85, y: 6.65, w: 11.5, h: 0.3, fontFace: 'Segoe UI', fontSize: 10.5, color: '94A3B8'
  });
  s1.addNotes('Presenter 1 (Sarah): Welcome Doctor. Today we present SecOps Hub v2.0, our live web platform built from our IEEE Std 830-1998 SRS across 5 core MVC modules, 6 RBAC roles, and 14 verified test cases.');

  // =========================================================================
  // SLIDE 2: TEAM ROSTER & PRESENTATION PLAN
  // =========================================================================
  const s2 = pptx.addSlide();
  addChrome(s2, 'Project Team & Defense Presentation Plan', '10-member Software Engineering team — aligned with SRS v2.0', 2);
  const teamRows = [
    [
      { text: 'No.', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Student Name', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Student ID', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Defense Presentation Module', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['1', 'Sarah Ahmed Saeed', '692400287', 'Problem Statement, SRS Scope & Module 1 Demo (TC-01, TC-02)'],
    ['2', 'Tawfik Hossam Tawfik', '692400139', '4-Tier MVC Architecture & Live Vercel Production Deployment'],
    ['3', 'Abdelrahman Ashraf', '692400138', 'Module 3 Lifecycle State Machine & Negative Comment Test (TC-05..TC-07)'],
    ['4', 'Youssef Mina Ghais', '692400105', 'Module 5 Executive Dashboard KPIs, Chart & Exports (TC-12)'],
    ['5', 'Omar Saeed Mahran', '692400130', 'Users & RBAC (UC-07), Unauthorized Closure Test (TC-08) & OWASP'],
    ['6', 'Omar Alaa-Eldin', '692400147', 'Module 2 Scanner Batch Ingestion & Deduplication (TC-03, TC-04)'],
    ['7', 'Mohamed Mostafa', '692400131', 'Module 5 Immutable Audit Log & DB Triggers (TC-13)'],
    ['8', 'Amr Mohamed Nasr-Eldin', '692400172', 'Database Engineering: 7 Normalized 3NF Tables & SQLi Defense'],
    ['9', 'Mostafa Hossam', '692400163', 'Strategy & Observer Patterns + Module 4 SLA Escalations (TC-11)'],
    ['10', 'Mohamed Saleh', '692400115', 'QA Execution (14/14 PASS), Mobile UI Check (TC-14) & Demo Videos']
  ];
  s2.addTable(teamRows, {
    x: 0.55, y: 1.15, w: 12.23, h: 5.55,
    colW: [0.65, 3.0, 1.8, 6.78],
    fontFace: 'Segoe UI', fontSize: 10, color: C.ink,
    border: { pt: 0.75, color: C.border },
    fill: C.white,
    valign: 'middle'
  });
  s2.addNotes('Each team member covers their exact engineering slice in ~45–60 seconds, followed by a live demo on https://secops-hub-theta.vercel.app.');

  // =========================================================================
  // SLIDE 3: PROBLEM STATEMENT & SOLUTION
  // =========================================================================
  const s3 = pptx.addSlide();
  addChrome(s3, 'Problem Statement & SecOps Hub Solution', 'Replacing ad-hoc vulnerability spreadsheets with automated, auditable governance', 3);
  addCard(s3, 0.55, 1.2, 5.9, 5.5, 'Enterprise Challenges Solved', [
    'Manual CVSS scoring & missed SLA deadlines expose critical production hosts.',
    'Nightly Qualys/Tenable/Snyk scans create hundreds of duplicate backlog tickets.',
    'Developers closing tickets without remediation proof or independent analyst verification.',
    'Lack of proactive 48-hour SLA warnings and executive breach escalations.',
    'Mutable tracking tables fail ISO/IEC 27001 and SOC 2 Type II compliance audits.'
  ], C.red);
  addCard(s3, 6.85, 1.2, 5.93, 5.5, 'SecOps Hub v2.0 Platform Capabilities', [
    'Mod 1 — Automated CVSS→Severity→SLA (+7/+14/+30/+90d) & CMDB owner auto-mapping.',
    'Mod 2 — Token-authenticated JSON batch ingestion with active (CVE + Asset) deduplication.',
    'Mod 3 — Strict 5-state lifecycle requiring patch comments & Analyst/Admin closure.',
    'Mod 4 — Automated assignment alerts, 48h warnings, CISO breach escalations & 90d risk expiry.',
    'Mod 5 — Real-time Executive KPIs, Canvas chart, CSV/PDF reports & DB-enforced immutable audit logs.'
  ], C.green);
  s3.addNotes('Presenter 1 (Sarah): Explain why manual vulnerability tracking breaks down at scale and how each of our 5 core modules directly answers a requirement family in the SRS.');

  // =========================================================================
  // SLIDE 4: ARCHITECTURE & DESIGN PATTERNS
  // =========================================================================
  const s4 = pptx.addSlide();
  addChrome(s4, '4-Tier Layered MVC Architecture & Design Patterns', 'Decoupled Views, Middleware, Services, Patterns, and Parameterized Repositories', 4);

  const tiers = [
    { y: 1.2, color: C.accent, title: 'Tier 1: Presentation Layer (Responsive HTML5 + Bootstrap 5 + Vanilla ES6 JS)', desc: '6 responsive views (/dashboard.html, /index.html, /ingestion.html, /alerts.html, /audit-logs.html, /admin.html) with XSS escaping & print CSS.' },
    { y: 2.38, color: C.navySoft, title: 'Tier 2: API Gateway & Security Middleware (Express.js)', desc: 'Helmet CSP headers, Rate Limiter (600 req/min), bcrypt (cost 12) + JWT auth, Scanner Bearer token guard, 6-role RBAC middleware.' },
    { y: 3.56, color: '0F766E', title: 'Tier 3: MVC Controllers, 5 Domain Services & GoF Patterns', desc: 'VulnerabilityService, LifecycleService, AlertingService, ReportingService, AuthService + Strategy & Observer patterns.' },
    { y: 4.74, color: C.navy, title: 'Tier 4: Persistence & External Notification Gateways', desc: '6 parameterized Repository classes → 7-table 3NF relational DB (PostgreSQL 15+ DDL / Node SQLite) + HMAC-SHA256 webhooks.' }
  ];
  tiers.forEach((t) => {
    s4.addShape('rect', { x: 0.55, y: t.y, w: 7.75, h: 1.0, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
    s4.addShape('rect', { x: 0.55, y: t.y, w: 0.1, h: 1.0, fill: { color: t.color }, line: { color: t.color } });
    s4.addText(t.title, { x: 0.78, y: t.y + 0.1, w: 7.35, h: 0.3, fontFace: 'Segoe UI', fontSize: 11, bold: true, color: C.navy });
    s4.addText(t.desc, { x: 0.78, y: t.y + 0.42, w: 7.35, h: 0.5, fontFace: 'Segoe UI', fontSize: 9.2, color: C.muted });
  });

  addCard(s4, 8.55, 1.2, 4.23, 2.2, 'Strategy Pattern', [
    'StandardCvssSlaStrategy isolates CVSS-to-SLA policy.',
    'Swappable SLA policies without changing VulnerabilityService.'
  ], C.accent);
  addCard(s4, 8.55, 3.56, 4.23, 2.18, 'Observer Pattern', [
    'TicketEventPublisher notifies AuditLogObserver & NotificationObserver.',
    'Isolates alert delivery errors from core ticket persistence.'
  ], '0F766E');

  s4.addShape('roundRect', { x: 0.55, y: 5.95, w: 12.23, h: 0.85, fill: { color: C.accentLight }, line: { color: '93C5FD', pt: 0.8 }, rectRadius: 0.06 });
  s4.addText('Cloud Deployment:  Hosted live on Vercel (Global Edge CDN for static HTML5/Bootstrap 5 assets + Node 24 Serverless Express API for /api/v1/*).', {
    x: 0.75, y: 6.18, w: 11.8, h: 0.4, fontFace: 'Segoe UI', fontSize: 10.5, bold: true, color: C.navy
  });
  s4.addNotes('Presenter 2 (Tawfik) & Presenter 9 (Mostafa): Walk through the 4 architectural tiers and emphasize how Strategy and Observer patterns enforce clean separation of concerns.');

  // =========================================================================
  // SLIDE 5: DATABASE DESIGN (7 TABLES 3NF + IMMUTABILITY TRIGGERS)
  // =========================================================================
  const s5 = pptx.addSlide();
  addChrome(s5, 'Normalized 3NF Database Design (7 Tables)', 'Aligned with SRS Appendix D — PostgreSQL 15+ DDL & embedded SQLite triggers', 5);

  const dbRows = [
    [
      { text: 'Table', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Primary & Foreign Keys', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Constraints & Domain Role', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['roles', 'PK: role_id', '6 RBAC actors (UNIQUE role_name) + JSONB permissions matrix'],
    ['users', 'PK: user_id | FK: role_id', 'UNIQUE username/email, bcrypt (cost 12) password_hash, status CHECK'],
    ['assets', 'PK: asset_id | FK: owner_id', 'CMDB host inventory (IP, FQDN, env, criticality) for owner auto-mapping'],
    ['vulnerabilities', 'PK: vulnerability_id | FK: asset_id, logged_by_id, assigned_to_id', 'CHECK (cvss_score 0.0..10.0), severity, status, occurrence_count, SLA date, closed_at'],
    ['comments', 'PK: comment_id | FK: vulnerability_id, author_id', 'Mandatory patch remediation notes & verification/rejection comments'],
    ['notifications', 'PK: notification_id | FK: vulnerability_id, recipient_id', 'SMTP/Slack/Teams alerts, delivery_status, HMAC-SHA256 signature'],
    ['audit_logs', 'PK: log_id | FK: vulnerability_id, actor_id', 'APPEND-ONLY: BEFORE UPDATE & BEFORE DELETE triggers abort all mutations']
  ];
  s5.addTable(dbRows, {
    x: 0.55, y: 1.15, w: 12.23, h: 4.55,
    colW: [1.9, 4.1, 6.23],
    fontFace: 'Segoe UI', fontSize: 9.8, color: C.ink,
    border: { pt: 0.75, color: C.border },
    fill: C.white,
    valign: 'middle'
  });

  s5.addShape('rect', { x: 0.55, y: 5.9, w: 12.23, h: 0.92, fill: { color: C.navy }, line: { color: C.navy } });
  s5.addText('DB-Level Immutability (REQ-SYS-602):  trg_audit_logs_no_update  &  trg_audit_logs_no_delete  raise an immediate storage-layer abort on any UPDATE or DELETE against audit_logs — even for System Administrator.', {
    x: 0.78, y: 6.08, w: 11.75, h: 0.56, fontFace: 'Segoe UI', fontSize: 10.5, color: C.white
  });
  s5.addNotes('Presenter 8 (Amr): Explain how our 7 tables achieve 3NF normalization, how all SQL queries are strictly parameterized inside repositories, and why both PostgreSQL schema.postgres.sql and SQLite enforce identical immutability triggers.');

  // =========================================================================
  // SLIDE 6: MODULE 1 & 2 (AUTO-SLA & SCANNER DEDUPLICATION)
  // =========================================================================
  const s6 = pptx.addSlide();
  addChrome(s6, 'Modules 1 & 2: Auto-SLA Logging & Scanner Deduplication', 'REQ-SYS-101..103 & REQ-SYS-201..202 — Verified via TC-01 through TC-04', 6);

  addCard(s6, 0.55, 1.18, 5.3, 2.75, 'Module 1: Vulnerability & Auto-SLA', [
    'Strict CVSS 0.0–10.0 check (TC-02 rejects 12.5).',
    'Critical (9.0–10.0) → +7d | High (7.0–8.9) → +14d.',
    'Medium (4.0–6.9) → +30d | Low (0.0–3.9) → +90d.',
    'Auto-assigns IT Developer owner from CMDB assets.'
  ], C.red);

  addCard(s6, 0.55, 4.1, 5.3, 2.7, 'Module 2: Scanner Ingestion & Dedup', [
    'POST /api/v1/vulnerabilities/ingest (Bearer token).',
    'Invalid token rejected with HTTP 401 (TC-03).',
    'Active match on (cve_id + asset_id, status != CLOSED) increments occurrence_count (TC-04).',
    'Supports Qualys, Tenable, Rapid7, Snyk batches.'
  ], C.accent);

  s6.addShape('rect', { x: 6.1, y: 1.18, w: 6.68, h: 5.62, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s6.addImage({ path: shot('02-ingestion-tc04-dedup.png'), x: 6.2, y: 1.28, w: 6.48, h: 4.05 });
  s6.addText('Live Capture (TC-04): Re-ingesting CVE-2026-31892 on prod-auth-gw-01 deduplicates cleanly (Created: 0, Deduplicated: 1, occurrence_count → 2x).', {
    x: 6.25, y: 5.5, w: 6.38, h: 1.1, fontFace: 'Segoe UI', fontSize: 10, color: C.muted
  });
  s6.addNotes('Presenter 1 (Sarah) & Presenter 6 (Omar Alaa-Eldin): Highlight the live CVSS-to-SLA preview, invalid score blocking, 401 scanner auth guard, and active deduplication.');

  // =========================================================================
  // SLIDE 7: MODULE 3 (LIFECYCLE, NEGATIVE TESTS & RBAC)
  // =========================================================================
  const s7 = pptx.addSlide();
  addChrome(s7, 'Module 3: Ticket Lifecycle & Negative RBAC Safeguards', 'REQ-SYS-301..303 & BR-02 — Verified via TC-05 through TC-10', 7);

  s7.addShape('rect', { x: 0.55, y: 1.18, w: 7.35, h: 5.62, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s7.addImage({ path: shot('04-negative-tc08-unauthorized-closure.png'), x: 0.65, y: 1.28, w: 7.15, h: 4.47 });
  s7.addText('Live Capture (TC-08): IT Developer attempting CLOSED receives HTTP 403 Forbidden from server-side RBAC; Log Vulnerability button also disabled.', {
    x: 0.68, y: 5.88, w: 7.05, h: 0.8, fontFace: 'Segoe UI', fontSize: 9.8, color: C.red, bold: true
  });

  addCard(s7, 8.15, 1.18, 4.63, 2.7, 'Controlled State Machine', [
    'OPEN → IN_PROGRESS → PENDING_VERIFICATION → CLOSED.',
    'TC-06 Negative: Blank remediation note blocked (HTTP 400).',
    'TC-07 Positive: Patch comment saved & Analyst alerted.',
    'TC-10 Reopen: Mandatory rejection reason alerts Developer.'
  ], C.accent);

  addCard(s7, 8.15, 4.08, 4.63, 2.72, 'Separation of Duties & BR-02', [
    'TC-08 Negative: Developer self-closure blocked (HTTP 403).',
    'TC-09 Closure: Only Analyst/Admin can verify & close; stamps closed_at & updates MTTR.',
    'BR-02: CISO Risk Accepted auto-reverts to OPEN after 90 days.'
  ], C.red);
  s7.addNotes('Presenter 3 (Abdelrahman) & Presenter 5 (Omar Saeed): Stress the two critical negative tests: TC-06 (missing remediation comment -> HTTP 400) and TC-08 (unauthorized developer closure -> HTTP 403).');

  // =========================================================================
  // SLIDE 8: MODULE 4 (ALERTING & SLA ESCALATION ENGINE)
  // =========================================================================
  const s8 = pptx.addSlide();
  addChrome(s8, 'Module 4: Automated Alerting & SLA Escalation Engine', 'REQ-SYS-401..403, BR-01 & BR-02 — Verified via TC-11', 8);

  addCard(s8, 0.55, 1.18, 4.65, 5.62, 'Alerting Triggers & Channels', [
    'REQ-SYS-401: Immediate assignment alert on Critical/High tickets (SMTP).',
    'REQ-SYS-402: Daily 48-hour SLA warning alerts for approaching deadlines.',
    'REQ-SYS-403: Overdue Critical breach escalation sent directly to CISO (Teams Webhook).',
    'BR-01: Escalates Critical vulnerabilities unassigned > 24 hours.',
    'BR-02: Auto-reverts expired 90-day RISK_ACCEPTED tickets to OPEN.',
    'All webhooks carry HMAC-SHA256 payload signatures.'
  ], C.orange);

  s8.addShape('rect', { x: 5.45, y: 1.18, w: 7.33, h: 5.62, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s8.addImage({ path: shot('05-alerts-tc11-sla-escalation.png'), x: 5.55, y: 1.28, w: 7.13, h: 4.46 });
  s8.addText('Live Capture (TC-11): One-click SLA Escalation Check evaluates active deadlines and dispatches both SLA_WARNING_48H and CISO SLA_BREACH_ESCALATION.', {
    x: 5.58, y: 5.88, w: 7.05, h: 0.8, fontFace: 'Segoe UI', fontSize: 9.8, color: C.muted
  });
  s8.addNotes('Presenter 9 (Mostafa): Show how Module 4 runs both via Observer events (on ticket create/verify/reopen) and via the SLA escalation sweep.');

  // =========================================================================
  // SLIDE 9: MODULE 5 (EXECUTIVE DASHBOARD & IMMUTABLE AUDIT LOG)
  // =========================================================================
  const s9 = pptx.addSlide();
  addChrome(s9, 'Module 5: Executive Dashboard & Immutable Audit Trail', 'REQ-SYS-501..602 — Verified via TC-12 & TC-13', 9);

  s9.addShape('rect', { x: 0.55, y: 1.18, w: 5.95, h: 5.62, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s9.addImage({ path: shot('06-dashboard-tc12-ciso-kpis.png'), x: 0.65, y: 1.28, w: 5.75, h: 3.6 });
  s9.addText('Executive Risk Dashboard (TC-12)', { x: 0.68, y: 4.98, w: 5.7, h: 0.3, fontFace: 'Segoe UI', fontSize: 11.5, bold: true, color: C.navy });
  s9.addText('Live Open count, MTTR, Composite Exposure Score, SLA Compliance %, HTML5 Canvas chart, multi-attribute filters (<10 ms), CSV & Print-PDF export.', {
    x: 0.68, y: 5.3, w: 5.7, h: 1.3, fontFace: 'Segoe UI', fontSize: 9.8, color: C.muted
  });

  s9.addShape('rect', { x: 6.83, y: 1.18, w: 5.95, h: 5.62, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s9.addImage({ path: shot('07-audit-tc13-immutability.png'), x: 6.93, y: 1.28, w: 5.75, h: 3.6 });
  s9.addText('Tamper-Evident Audit Trail (TC-13)', { x: 6.96, y: 4.98, w: 5.7, h: 0.3, fontFace: 'Segoe UI', fontSize: 11.5, bold: true, color: C.navy });
  s9.addText('Logs auth, creation, ingestion, status transitions, and RBAC changes with IP & timestamp. Built-in DELETE/PUT verifier proves HTTP 403 + DB trigger block.', {
    x: 6.96, y: 5.3, w: 5.7, h: 1.3, fontFace: 'Segoe UI', fontSize: 9.8, color: C.muted
  });
  s9.addNotes('Presenter 4 (Youssef) & Presenter 7 (Mohamed Mostafa): Walk through the CISO KPI calculations on the left and the 3-layer audit immutability proof on the right.');

  // =========================================================================
  // SLIDE 10: SECURITY HARDENING & RESPONSIVE MOBILE UI (TC-14)
  // =========================================================================
  const s10 = pptx.addSlide();
  addChrome(s10, 'OWASP Security Hardening & Responsive Mobile UI', 'NFR-SEC-01..03 & UI-RESP-01 (TC-14: 375×812 Mobile vs 1440×900 Desktop)', 10);

  const secRows = [
    [
      { text: 'Security Control', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Implementation in SecOps Hub', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['RBAC (NFR-SEC-01)', 'Server-side role guards across all 6 actors on every API route & service'],
    ['Password & Auth', 'bcryptjs (cost 12) password hashing + signed 8h JWTs + Scanner Bearer token'],
    ['SQL Injection Defense', '100% parameterized prepared statements across all 6 repositories'],
    ['XSS & Header Hardening', 'Central SecOps.esc() escaping + Helmet CSP (script-src self) + HSTS on TLS'],
    ['CSV Formula Injection', 'Leading =, +, -, @ characters sanitized on compliance & audit CSV exports'],
    ['Rate Limiting & Audit', '600 req/min Express Rate Limiter + DB trigger immutable audit_logs']
  ];
  s10.addTable(secRows, {
    x: 0.55, y: 1.2, w: 8.6, h: 5.55,
    colW: [2.65, 5.95],
    fontFace: 'Segoe UI', fontSize: 10, color: C.ink,
    border: { pt: 0.75, color: C.border },
    fill: C.white,
    valign: 'middle'
  });

  s10.addShape('rect', { x: 9.4, y: 1.2, w: 3.38, h: 5.55, fill: { color: C.white }, line: { color: C.border, pt: 1 } });
  s10.addImage({ path: shot('08-mobile-tc14-dashboard.png'), x: 9.88, y: 1.3, w: 2.42, h: 4.9 });
  s10.addText('TC-14 Mobile (375×812): 0px overflow', {
    x: 9.5, y: 6.28, w: 3.18, h: 0.38, align: 'center', fontFace: 'Segoe UI', fontSize: 9.5, bold: true, color: C.green
  });
  s10.addNotes('Presenter 5 (Omar Saeed) & Presenter 10 (Mohamed Saleh): Highlight OWASP Top 10 mitigations alongside the Bootstrap 5 mobile verification at 375x812 with zero horizontal overflow.');

  // =========================================================================
  // SLIDE 11: QA VERIFICATION RESULTS (14/14 PASS)
  // =========================================================================
  const s11 = pptx.addSlide();
  addChrome(s11, 'Automated Verification & Demo Evidence (14 / 14 PASS)', 'Executed via API/DB integration suite + Playwright headless Edge E2E recording', 11);

  const qaRows = [
    [
      { text: 'TC', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Module & Scenario', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Status', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'TC', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Module & Scenario', options: { bold: true, color: C.white, fill: C.navy } },
      { text: 'Status', options: { bold: true, color: C.white, fill: C.navy } }
    ],
    ['TC-01', 'Mod 1 · Log Critical + Auto-SLA (+7d)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-08', 'Mod 3 · Neg RBAC: Dev Closure (403)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-02', 'Mod 1 · Reject CVSS 12.5 (400)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-09', 'Mod 3 · Analyst Verify & Close + MTTR', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-03', 'Mod 2 · Scanner Batch (401 & 201)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-10', 'Mod 3 · Analyst Reject & Reopen', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-04', 'Mod 2 · Active CVE+Asset Dedup (2x)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-11', 'Mod 4 · 48h Warning & CISO Breach', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-05', 'Mod 3 · Dev OPEN → IN_PROGRESS', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-12', 'Mod 5 · CISO KPIs & Filter (<10ms)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-06', 'Mod 3 · Neg: Missing Comment (400)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-13', 'Mod 5 · Audit Immutability (403+DB)', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }],
    ['TC-07', 'Mod 3 · Pending Verif w/ Comment', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }, 'TC-14', 'UI · Mobile 375px & Desktop 1440px', { text: 'PASS', options: { bold: true, color: C.green, fill: C.greenBg } }]
  ];
  s11.addTable(qaRows, {
    x: 0.55, y: 1.2, w: 12.23, h: 4.35,
    colW: [0.85, 4.4, 0.86, 0.85, 4.41, 0.86],
    fontFace: 'Segoe UI', fontSize: 9.5, color: C.ink,
    border: { pt: 0.75, color: C.border },
    fill: C.white,
    valign: 'middle'
  });

  s11.addShape('roundRect', { x: 0.55, y: 5.82, w: 12.23, h: 0.98, fill: { color: C.white }, line: { color: C.accent, pt: 1.2 }, rectRadius: 0.06 });
  s11.addText('Recorded Demo Deliverables:\n• Desktop Walkthrough Video (1440×900, TC-01..TC-13):  demos/secops-hub-full-demo-desktop.webm (11.8 MB)\n• Mobile Responsive Video (375×812, TC-14):  demos/secops-hub-mobile-responsive.webm (903 KB)  |  Report: demos/TEST_EXECUTION_REPORT.md', {
    x: 0.75, y: 5.92, w: 11.85, h: 0.78, fontFace: 'Segoe UI', fontSize: 9.8, color: C.ink
  });
  s11.addNotes('Presenter 10 (Mohamed Saleh): Emphasize 100% pass rate across all 14 SRS test cases, including negative tests TC-06 and TC-08 and DB-trigger test TC-13.');

  // =========================================================================
  // SLIDE 12: LIVE DEMO & Q&A
  // =========================================================================
  const s12 = pptx.addSlide();
  s12.background = { color: C.navy };
  s12.addShape('rect', { x: 0, y: 0, w: 0.28, h: 7.5, fill: { color: C.accent }, line: { color: C.accent } });
  s12.addText('Live Demonstration & Questions', {
    x: 0.85, y: 1.35, w: 11.5, h: 0.85, fontFace: 'Segoe UI', fontSize: 36, bold: true, color: C.white
  });
  s12.addText('Thank you, Doctor. We are ready to walk through the live application and answer your questions.', {
    x: 0.85, y: 2.35, w: 11.0, h: 0.5, fontFace: 'Segoe UI', fontSize: 15, color: 'CBD5E1'
  });

  s12.addShape('roundRect', { x: 0.85, y: 3.3, w: 11.5, h: 2.45, fill: { color: C.navySoft }, line: { color: '60A5FA', pt: 1 }, rectRadius: 0.08 });
  s12.addText([
    { text: 'Live Website URL:  ', options: { bold: true, color: '93C5FD' } },
    { text: 'https://secops-hub-theta.vercel.app\n', options: { color: C.white, fontFace: 'Consolas' } },
    { text: 'Demo Account Password:  ', options: { bold: true, color: '93C5FD' } },
    { text: 'SecOps@2026!   (sarah.analyst · abdelrahman.backend · youssef.ciso · omar.admin)\n', options: { color: C.white, fontFace: 'Consolas' } },
    { text: 'Scanner Bearer Token:  ', options: { bold: true, color: '93C5FD' } },
    { text: 'secops-scanner-token-2026\n', options: { color: C.white, fontFace: 'Consolas' } },
    { text: 'Key Demo Highlights:  ', options: { bold: true, color: '93C5FD' } },
    { text: 'TC-01/02 Auto-SLA  ·  TC-04 Dedup  ·  TC-06 Missing Comment (400)  ·  TC-08 RBAC (403)  ·  TC-11 Escalation  ·  TC-13 DB Immutability', options: { color: 'E2E8F0' } }
  ], {
    x: 1.15, y: 3.55, w: 10.9, h: 2.0, fontFace: 'Segoe UI', fontSize: 12.5, lineSpacingMultiple: 1.45
  });

  s12.addText('SecOps Hub v2.0  |  IEEE Std 830-1998 Compliant Implementation', {
    x: 0.85, y: 6.65, w: 11.5, h: 0.3, fontFace: 'Segoe UI', fontSize: 10.5, color: '94A3B8'
  });
  s12.addNotes('Open https://secops-hub-theta.vercel.app directly in the browser and execute Steps 1 through 7 from the Doctor Presentation Guide.');

  await pptx.writeFile({ fileName: OUT_PPTX });
  const stat = fs.statSync(OUT_PPTX);
  console.log(`PPTX generated: ${OUT_PPTX} (${Math.round(stat.size / 1024)} KB)`);
}

generatePptx().catch((err) => {
  console.error(err);
  process.exit(1);
});
