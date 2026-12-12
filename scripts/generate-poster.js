'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const ROOT = path.join(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const SHOTS_DIR = path.join(ROOT, 'demos', 'screenshots');
const OUT_PDF = path.join(DOCS_DIR, 'SecOps_Hub_Phase2_Project_Poster.pdf');
const OUT_PNG = path.join(DOCS_DIR, 'SecOps_Hub_Phase2_Project_Poster.png');

function imgUri(name) {
  const full = path.join(SHOTS_DIR, name);
  return `data:image/png;base64,${fs.readFileSync(full).toString('base64')}`;
}

function buildPosterHtml() {
  const dashShot = imgUri('06-dashboard-tc12-ciso-kpis.png');
  const mobileShot = imgUri('08-mobile-tc14-dashboard.png');
  const rbacShot = imgUri('04-negative-tc08-unauthorized-closure.png');
  const auditShot = imgUri('07-audit-tc13-immutability.png');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>SecOps Hub v2.0 — Phase 2 Project Poster</title>
<style>
  @page {
    size: 594mm 841mm; /* Standard A1 Portrait */
    margin: 0;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1680px;
    height: 2376px;
    background: #F6F6F3;
    color: #0F172A;
    font-family: "Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
  .poster {
    width: 1680px;
    height: 2376px;
    padding: 58px 64px 52px 64px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #F6F6F3;
  }
  .mono {
    font-family: "Cascadia Mono", "Consolas", "Liberation Mono", monospace;
  }
  .tnum {
    font-variant-numeric: tabular-nums;
  }

  /* Top Meta Strip */
  .meta-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 4px solid #0F172A;
    border-bottom: 1px solid #CBD5E1;
    padding: 12px 0;
    font-size: 16px;
    color: #475569;
    letter-spacing: 0.04em;
    font-weight: 600;
  }

  /* Masthead */
  .masthead {
    display: grid;
    grid-template-columns: 1fr 480px;
    gap: 36px;
    align-items: end;
    padding: 26px 0 28px 0;
    border-bottom: 2px solid #0F172A;
  }
  .title-row {
    display: flex;
    align-items: baseline;
    gap: 18px;
  }
  .hero-title {
    font-size: 92px;
    font-weight: 800;
    letter-spacing: -0.035em;
    line-height: 0.96;
    color: #0F172A;
  }
  .version-tag {
    font-size: 26px;
    font-weight: 700;
    color: #1D4ED8;
    border: 2px solid #1D4ED8;
    padding: 4px 14px;
    border-radius: 4px;
    transform: translateY(-8px);
  }
  .hero-sub {
    margin-top: 14px;
    font-size: 28px;
    font-weight: 400;
    color: #334155;
    letter-spacing: -0.01em;
  }
  .live-card {
    background: #0F172A;
    color: #FFFFFF;
    padding: 20px 24px;
    border-radius: 6px;
  }
  .live-label {
    font-size: 13px;
    color: #94A3B8;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin-bottom: 6px;
  }
  .live-url {
    font-size: 21px;
    font-weight: 700;
    color: #60A5FA;
    margin-bottom: 14px;
  }
  .metric-strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border-top: 1px solid #334155;
    padding-top: 12px;
    gap: 10px;
  }
  .m-val {
    font-size: 22px;
    font-weight: 800;
    color: #FFFFFF;
    line-height: 1.1;
  }
  .m-lbl {
    font-size: 12px;
    color: #94A3B8;
    margin-top: 3px;
  }

  /* Section Headings */
  .sec-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 1.5px solid #0F172A;
    padding-bottom: 8px;
    margin-bottom: 16px;
  }
  .sec-head h2 {
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: #0F172A;
  }
  .sec-head span {
    font-size: 14px;
    color: #64748B;
    font-weight: 600;
  }

  /* Row 1: Problem/Solution + Live UI Showcase */
  .showcase-row {
    display: grid;
    grid-template-columns: 390px 1fr 252px;
    gap: 26px;
    margin-top: 24px;
    align-items: stretch;
  }
  .editorial-panel {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .ps-block + .ps-block {
    margin-top: 18px;
    padding-top: 18px;
    border-top: 1px solid #E2E8F0;
  }
  .ps-kicker {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 800;
    letter-spacing: 0.02em;
    margin-bottom: 8px;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: inline-block;
  }
  .ps-list {
    list-style: none;
    font-size: 16.5px;
    line-height: 1.45;
    color: #334155;
  }
  .ps-list li {
    padding-left: 16px;
    position: relative;
    margin-bottom: 7px;
  }
  .ps-list li::before {
    content: "—";
    position: absolute;
    left: 0;
    color: #94A3B8;
  }

  /* Clean Device Frames (Architectural, Zero Glow) */
  .browser-frame {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 8px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .browser-chrome {
    background: #EEF2F6;
    border-bottom: 1px solid #CBD5E1;
    padding: 9px 14px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    color: #475569;
  }
  .dots {
    display: flex;
    gap: 6px;
  }
  .dots i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #CBD5E1;
    display: block;
  }
  .browser-frame img {
    width: 100%;
    height: auto;
    display: block;
    object-fit: cover;
  }
  .frame-caption {
    padding: 10px 14px;
    background: #F8FAFC;
    border-top: 1px solid #E2E8F0;
    font-size: 13.5px;
    color: #475569;
    font-weight: 600;
  }

  .phone-frame {
    background: #0F172A;
    border-radius: 22px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .phone-screen {
    border-radius: 14px;
    overflow: hidden;
    background: #FFFFFF;
    flex: 1;
  }
  .phone-screen img {
    width: 100%;
    height: auto;
    display: block;
  }
  .phone-cap {
    text-align: center;
    color: #CBD5E1;
    font-size: 12.5px;
    font-weight: 600;
    padding-top: 8px;
  }

  /* Row 2: Architecture Diagram + 5 Modules */
  .middle-row {
    display: grid;
    grid-template-columns: 620px 1fr;
    gap: 32px;
    margin-top: 28px;
  }
  .arch-card {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 22px 24px;
  }
  .modules-card {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 22px 26px;
  }
  .mod-item {
    display: grid;
    grid-template-columns: 54px 1fr;
    gap: 14px;
    padding: 13px 0;
    border-bottom: 1px solid #E2E8F0;
    align-items: start;
  }
  .mod-item:last-child {
    border-bottom: 0;
    padding-bottom: 0;
  }
  .mod-num {
    font-size: 22px;
    font-weight: 800;
    color: #1D4ED8;
    line-height: 1.1;
  }
  .mod-title {
    font-size: 19px;
    font-weight: 700;
    color: #0F172A;
    margin-bottom: 4px;
  }
  .mod-req {
    font-size: 12.5px;
    font-weight: 600;
    color: #64748B;
    margin-left: 8px;
  }
  .mod-desc {
    font-size: 15.5px;
    line-height: 1.42;
    color: #334155;
  }
  /* Crisp SLA Scale inside Mod 1 */
  .sla-bar {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 6px;
    margin-top: 8px;
  }
  .sla-chip {
    font-size: 12.5px;
    font-weight: 700;
    padding: 4px 8px;
    border-radius: 4px;
    text-align: center;
  }
  .sla-crit { background: #FEF2F2; color: #991B1B; border: 1px solid #FECACA; }
  .sla-high { background: #FFF7ED; color: #9A3412; border: 1px solid #FED7AA; }
  .sla-med  { background: #FEFCE8; color: #854D0E; border: 1px solid #FEF08A; }
  .sla-low  { background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }

  /* Row 3: Negative/Audit Evidence + Technical Spec & QA */
  .bottom-row {
    display: grid;
    grid-template-columns: 1fr 560px;
    gap: 32px;
    margin-top: 28px;
  }
  .evidence-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 18px;
  }
  .mini-shot {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    overflow: hidden;
  }
  .mini-shot img {
    width: 100%;
    height: 310px;
    object-fit: cover;
    object-position: top;
    display: block;
    border-bottom: 1px solid #E2E8F0;
  }
  .mini-cap {
    padding: 10px 12px;
    font-size: 13.5px;
    color: #1E293B;
    line-height: 1.35;
  }
  .mini-cap strong {
    display: block;
    color: #0F172A;
    margin-bottom: 2px;
  }

  .spec-card {
    background: #FFFFFF;
    border: 1px solid #CBD5E1;
    border-radius: 6px;
    padding: 20px 24px;
  }
  .spec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 15px;
  }
  .spec-table tr {
    border-bottom: 1px solid #E2E8F0;
  }
  .spec-table tr:last-child { border-bottom: 0; }
  .spec-table th {
    text-align: left;
    color: #475569;
    font-weight: 700;
    padding: 9px 10px 9px 0;
    width: 165px;
    vertical-align: top;
  }
  .spec-table td {
    color: #0F172A;
    padding: 9px 0;
    line-height: 1.38;
  }
  .pass-pill {
    display: inline-block;
    background: #D1FAE5;
    color: #065F46;
    font-weight: 800;
    padding: 2px 10px;
    border-radius: 4px;
    font-size: 14px;
  }

  /* Footer: Team Credits */
  .footer {
    margin-top: 26px;
    border-top: 2.5px solid #0F172A;
    padding-top: 16px;
    display: grid;
    grid-template-columns: 230px 1fr;
    gap: 24px;
    align-items: start;
  }
  .footer-title {
    font-size: 18px;
    font-weight: 800;
    color: #0F172A;
  }
  .footer-sub {
    font-size: 13.5px;
    color: #64748B;
    margin-top: 4px;
  }
  .team-grid {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 10px 18px;
  }
  .member-name {
    font-size: 15px;
    font-weight: 700;
    color: #0F172A;
    line-height: 1.25;
  }
  .member-id {
    font-size: 13px;
    color: #475569;
  }
</style>
</head>
<body>
<div class="poster">

  <div>
    <!-- TOP METADATA RULE -->
    <div class="meta-bar mono">
      <span>IEEE STD 830-1998 · SOFTWARE ENGINEERING PHASE 2</span>
      <span>ENTERPRISE SECURITY &amp; OPERATIONS DIVISION · DEC 2026</span>
    </div>

    <!-- MASTHEAD -->
    <header class="masthead">
      <div>
        <div class="title-row">
          <h1 class="hero-title">SecOps Hub</h1>
          <span class="version-tag mono">v2.0</span>
        </div>
        <div class="hero-sub">IT Security Vulnerability &amp; Incident Tracking Platform</div>
      </div>
      <div class="live-card">
        <div class="live-label mono">Live Deployed Production Platform</div>
        <div class="live-url mono">https://secops-hub-theta.vercel.app</div>
        <div class="metric-strip tnum">
          <div><div class="m-val">5+</div><div class="m-lbl">MVC Modules</div></div>
          <div><div class="m-val">6</div><div class="m-lbl">RBAC Roles</div></div>
          <div><div class="m-val">&lt;10ms</div><div class="m-lbl">KPI Query</div></div>
          <div><div class="m-val" style="color:#34D399;">14/14</div><div class="m-lbl">Tests Pass</div></div>
        </div>
      </div>
    </header>

    <!-- ROW 1: PROBLEM/SOLUTION + REAL LIVE SCREENSHOTS -->
    <section class="showcase-row">
      <div class="editorial-panel">
        <div>
          <div class="ps-block">
            <div class="ps-kicker" style="color:#B91C1C;"><span class="dot" style="background:#DC2626;"></span>The Problem</div>
            <ul class="ps-list">
              <li>Manual spreadsheets miss critical remediation SLAs.</li>
              <li>Automated Qualys/Tenable scans flood teams with duplicate tickets.</li>
              <li>Unverified developer closures and editable logs fail ISO 27001 &amp; SOC 2 audits.</li>
            </ul>
          </div>
          <div class="ps-block">
            <div class="ps-kicker" style="color:#047857;"><span class="dot" style="background:#059669;"></span>Our Solution</div>
            <ul class="ps-list">
              <li>Automated CVSS-to-SLA deadlines &amp; CMDB owner routing.</li>
              <li>Active <code>(CVE + Asset)</code> scanner deduplication.</li>
              <li>Server-enforced RBAC verification &amp; DB-trigger immutable audit trail.</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="browser-frame">
        <div class="browser-chrome">
          <div class="dots"><i></i><i></i><i></i></div>
          <span class="mono">secops-hub-theta.vercel.app/dashboard.html</span>
          <span>1440×900 Desktop</span>
        </div>
        <img src="${dashShot}" alt="Executive Risk Dashboard">
        <div class="frame-caption">Live CISO Executive Dashboard — Open Count, MTTR, Exposure Score, SLA Compliance, Canvas Chart &amp; CSV/PDF Export</div>
      </div>

      <div class="phone-frame">
        <div class="phone-screen">
          <img src="${mobileShot}" alt="Mobile Responsive View">
        </div>
        <div class="phone-cap mono">375×812 Mobile · 0px Overflow</div>
      </div>
    </section>

    <!-- ROW 2: CRISP VECTOR SVG ARCHITECTURE + 5 CORE MODULES -->
    <section class="middle-row">
      <div class="arch-card">
        <div class="sec-head">
          <h2>4-Tier Layered MVC Architecture</h2>
          <span class="mono">Strategy + Observer + Repository</span>
        </div>
        <!-- Pure Hand-Engineered Vector SVG Diagram -->
        <svg viewBox="0 0 568 595" width="100%" height="585" xmlns="http://www.w3.org/2000/svg" style="display:block;">
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/>
            </marker>
          </defs>

          <!-- Tier 1 -->
          <rect x="2" y="4" width="564" height="106" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="2" y="4" width="8" height="106" rx="3" fill="#1D4ED8"/>
          <text x="24" y="30" font-size="14" font-weight="800" fill="#0F172A">TIER 1 · PRESENTATION LAYER (HTML5 + BOOTSTRAP 5 + ES6)</text>
          <rect x="24" y="44" width="166" height="50" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="107" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Executive Dashboard</text>
          <text x="107" y="82" text-anchor="middle" font-size="10.5" fill="#64748B">/dashboard.html · Canvas</text>
          <rect x="202" y="44" width="168" height="50" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="286" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Ticket Workspace</text>
          <text x="286" y="82" text-anchor="middle" font-size="10.5" fill="#64748B">/index.html · Split-Pane</text>
          <rect x="382" y="44" width="170" height="50" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="467" y="65" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Ingest · Alerts · Audit</text>
          <text x="467" y="82" text-anchor="middle" font-size="10.5" fill="#64748B">375px Mobile Verified</text>

          <line x1="284" y1="110" x2="284" y2="140" stroke="#475569" stroke-width="2" marker-end="url(#arr)"/>
          <text x="296" y="130" font-size="11" font-family="Consolas,monospace" fill="#475569">HTTPS / REST JSON + Bearer JWT</text>

          <!-- Tier 2 -->
          <rect x="2" y="144" width="564" height="92" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="2" y="144" width="8" height="92" rx="3" fill="#0F172A"/>
          <text x="24" y="170" font-size="14" font-weight="800" fill="#0F172A">TIER 2 · API GATEWAY &amp; SECURITY MIDDLEWARE (EXPRESS.JS)</text>
          <rect x="24" y="182" width="166" height="40" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="107" y="206" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0F172A">Helmet CSP &amp; Rate Limit</text>
          <rect x="202" y="182" width="168" height="40" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="286" y="206" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0F172A">bcrypt (12) + JWT Auth</text>
          <rect x="382" y="182" width="170" height="40" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="467" y="206" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0F172A">6-Role Server RBAC</text>

          <line x1="284" y1="236" x2="284" y2="266" stroke="#475569" stroke-width="2" marker-end="url(#arr)"/>

          <!-- Tier 3 -->
          <rect x="2" y="270" width="564" height="164" rx="6" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5"/>
          <rect x="2" y="270" width="8" height="164" rx="3" fill="#047857"/>
          <text x="24" y="296" font-size="14" font-weight="800" fill="#0F172A">TIER 3 · MVC CONTROLLERS, 5 SERVICES &amp; DESIGN PATTERNS</text>

          <rect x="24" y="310" width="256" height="50" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="152" y="331" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Vulnerability &amp; Lifecycle Services</text>
          <text x="152" y="348" text-anchor="middle" font-size="10.5" fill="#64748B">Dedup · State Machine · RBAC Guards</text>

          <rect x="296" y="310" width="256" height="50" rx="4" fill="#EFF6FF" stroke="#93C5FD"/>
          <text x="424" y="331" text-anchor="middle" font-size="12" font-weight="700" fill="#1E3A8A">Strategy Pattern</text>
          <text x="424" y="348" text-anchor="middle" font-size="10.5" fill="#1D4ED8">StandardCvssSlaStrategy (+7/+14/+30/+90d)</text>

          <rect x="24" y="372" width="256" height="48" rx="4" fill="#FFFFFF" stroke="#CBD5E1"/>
          <text x="152" y="393" text-anchor="middle" font-size="12" font-weight="700" fill="#0F172A">Alerting &amp; Reporting Services</text>
          <text x="152" y="409" text-anchor="middle" font-size="10.5" fill="#64748B">48h Warnings · CISO Breach · MTTR KPIs</text>

          <rect x="296" y="372" width="256" height="48" rx="4" fill="#ECFDF5" stroke="#A7F3D0"/>
          <text x="424" y="393" text-anchor="middle" font-size="12" font-weight="700" fill="#065F46">Observer Pattern</text>
          <text x="424" y="409" text-anchor="middle" font-size="10.5" fill="#047857">TicketEventPublisher → Audit + Alerts</text>

          <line x1="284" y1="434" x2="284" y2="464" stroke="#475569" stroke-width="2" marker-end="url(#arr)"/>
          <text x="296" y="454" font-size="11" font-family="Consolas,monospace" fill="#475569">6 Parameterized Repositories (Zero SQLi)</text>

          <!-- Tier 4 -->
          <rect x="2" y="468" width="564" height="118" rx="6" fill="#0F172A" stroke="#0F172A"/>
          <text x="22" y="495" font-size="14" font-weight="800" fill="#FFFFFF">TIER 4 · PERSISTENCE (7 NORMALIZED 3NF TABLES)</text>
          <text x="22" y="519" font-size="12" font-family="Consolas,monospace" fill="#93C5FD">roles · users · assets · vulnerabilities · comments · notifications · audit_logs</text>
          <rect x="22" y="534" width="524" height="36" rx="4" fill="#1E293B" stroke="#334155"/>
          <text x="284" y="556" text-anchor="middle" font-size="11.5" font-weight="700" fill="#34D399">PostgreSQL 15+ DDL &amp; SQLite · BEFORE UPDATE / DELETE Audit Immutability Triggers</text>
        </svg>
      </div>

      <div class="modules-card">
        <div class="sec-head">
          <h2>5 Core Functional Modules</h2>
          <span class="mono">REQ-SYS-101 — REQ-SYS-602</span>
        </div>

        <div class="mod-item">
          <div class="mod-num mono">01</div>
          <div>
            <div class="mod-title">Vulnerability Logging &amp; Auto-SLA <span class="mod-req mono">REQ-SYS-101..103</span></div>
            <div class="mod-desc">Validates CVSS 0.0–10.0 (blocks invalid scores like 12.5), auto-assigns the designated IT Developer from the CMDB asset store, and computes remediation SLA deadlines via the Strategy pattern:</div>
            <div class="sla-bar tnum">
              <div class="sla-chip sla-crit">9.0–10.0 · +7d Critical</div>
              <div class="sla-chip sla-high">7.0–8.9 · +14d High</div>
              <div class="sla-chip sla-med">4.0–6.9 · +30d Medium</div>
              <div class="sla-chip sla-low">0.0–3.9 · +90d Low</div>
            </div>
          </div>
        </div>

        <div class="mod-item">
          <div class="mod-num mono">02</div>
          <div>
            <div class="mod-title">Automated Scanner Ingestion &amp; Deduplication <span class="mod-req mono">REQ-SYS-201..202</span></div>
            <div class="mod-desc">Token-authenticated <code>POST /api/v1/vulnerabilities/ingest</code> (HTTP 401 on invalid token; HTTP 201 on valid Qualys/Tenable/Snyk JSON batches). Deduplicates active tickets matching <code>(cve_id + asset_id)</code> by incrementing <code>occurrence_count</code>.</div>
          </div>
        </div>

        <div class="mod-item">
          <div class="mod-num mono">03</div>
          <div>
            <div class="mod-title">Ticket Lifecycle &amp; Role-Gated Verification <span class="mod-req mono">REQ-SYS-301..303 · BR-02</span></div>
            <div class="mod-desc">Controlled progression across <code>OPEN → IN_PROGRESS → PENDING_VERIFICATION → CLOSED / RISK_ACCEPTED</code>. Rejects blank remediation comments (HTTP 400), blocks developer self-closure (HTTP 403), requires rejection notes on reopen, and auto-reverts CISO Risk Accepted tickets after 90 days.</div>
          </div>
        </div>

        <div class="mod-item">
          <div class="mod-num mono">04</div>
          <div>
            <div class="mod-title">Automated Alerting &amp; SLA Escalation Engine <span class="mod-req mono">REQ-SYS-401..403 · BR-01</span></div>
            <div class="mod-desc">Dispatches immediate Critical/High assignment alerts (SMTP), 48-hour SLA approaching warnings, CISO overdue Critical breach escalations (HMAC-SHA256 Teams/Slack webhooks), and unassigned Critical &gt;24h alerts.</div>
          </div>
        </div>

        <div class="mod-item">
          <div class="mod-num mono">05</div>
          <div>
            <div class="mod-title">Executive Risk Dashboard &amp; Immutable Audit Log <span class="mod-req mono">REQ-SYS-501..602</span></div>
            <div class="mod-desc">Dynamic KPIs (Open, MTTR, Exposure Score, SLA %), multi-attribute filters (&lt;10 ms), CSV &amp; printable PDF export, and an ISO 27001 / SOC 2 append-only audit ledger protected by API 403 + DB triggers.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- ROW 3: VERIFIED NEGATIVE/AUDIT EVIDENCE + TECHNICAL SPEC -->
    <section class="bottom-row">
      <div>
        <div class="sec-head">
          <h2>Verified Security &amp; Negative Test Evidence</h2>
          <span class="mono">Recorded via Playwright E2E (Desktop + Mobile)</span>
        </div>
        <div class="evidence-grid">
          <div class="mini-shot">
            <img src="${rbacShot}" alt="TC-08 Negative RBAC Closure">
            <div class="mini-cap">
              <strong>TC-08 · Unauthorized Closure Blocked (HTTP 403)</strong>
              IT Developer attempting CLOSED is denied by server-side RBAC; only Security Analyst or System Admin may close.
            </div>
          </div>
          <div class="mini-shot">
            <img src="${auditShot}" alt="TC-13 Audit Immutability">
            <div class="mini-cap">
              <strong>TC-13 · Dual-Layer Audit Immutability (403 + DB Trigger)</strong>
              Even System Admin DELETE/PUT requests are aborted by Express API and <code>trg_audit_logs_no_delete</code>.
            </div>
          </div>
        </div>
      </div>

      <div class="spec-card">
        <div class="sec-head">
          <h2>Tech Stack, Security &amp; QA Summary</h2>
          <span class="pass-pill">14 / 14 PASS</span>
        </div>
        <table class="spec-table">
          <tr><th>Front-End</th><td>HTML5, CSS3, Bootstrap 5.3, Vanilla ES6 JS, HTML5 Canvas</td></tr>
          <tr><th>Back-End</th><td>Node.js, Express.js (Layered MVC + Service + Repository)</td></tr>
          <tr><th>Database</th><td>7 Normalized 3NF Tables (PostgreSQL 15+ DDL &amp; SQLite)</td></tr>
          <tr><th>OWASP Controls</th><td>Parameterized SQL, HTML Escaping + Helmet CSP, bcrypt (12), JWT, Rate Limiter, CSV Formula Defense</td></tr>
          <tr><th>QA Verification</th><td>API Suite + Playwright E2E (<code>TC-01</code>–<code>TC-14</code> incl. <code>TC-06</code> 400 &amp; <code>TC-08</code> 403) + Desktop/Mobile Demo Videos</td></tr>
          <tr><th>Hosting</th><td>Vercel Production (Edge CDN + Serverless Express API)</td></tr>
        </table>
      </div>
    </section>
  </div>

  <!-- FOOTER: 10-STUDENT TEAM ROSTER -->
  <footer class="footer">
    <div>
      <div class="footer-title">Project Team</div>
      <div class="footer-sub">10 Software Engineering Students · Reconciled SRS v2.0</div>
    </div>
    <div class="team-grid">
      <div><div class="member-name">Sarah Ahmed Saeed</div><div class="member-id mono">692400287</div></div>
      <div><div class="member-name">Tawfik Hossam Tawfik</div><div class="member-id mono">692400139</div></div>
      <div><div class="member-name">Abdelrahman Ashraf</div><div class="member-id mono">692400138</div></div>
      <div><div class="member-name">Youssef Mina Ghais</div><div class="member-id mono">692400105</div></div>
      <div><div class="member-name">Omar Saeed Mahran</div><div class="member-id mono">692400130</div></div>
      <div><div class="member-name">Omar Alaa-Eldin</div><div class="member-id mono">692400147</div></div>
      <div><div class="member-name">Mohamed Mostafa</div><div class="member-id mono">692400131</div></div>
      <div><div class="member-name">Amr Mohamed Nasr-Eldin</div><div class="member-id mono">692400172</div></div>
      <div><div class="member-name">Mostafa Hossam</div><div class="member-id mono">692400163</div></div>
      <div><div class="member-name">Mohamed Saleh</div><div class="member-id mono">692400115</div></div>
    </div>
  </footer>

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
    const page = await browser.newPage({
      viewport: { width: 1680, height: 2376 },
      deviceScaleFactor: 2
    });
    await page.setContent(buildPosterHtml(), { waitUntil: 'load' });
    await page.screenshot({ path: OUT_PNG, fullPage: false });
    await page.pdf({
      path: OUT_PDF,
      width: '1680px',
      height: '2376px',
      printBackground: true,
      margin: { top: '0', right: '0', bottom: '0', left: '0' }
    });
    const pngKb = Math.round(fs.statSync(OUT_PNG).size / 1024);
    const pdfKb = Math.round(fs.statSync(OUT_PDF).size / 1024);
    console.log(`Poster PNG: ${OUT_PNG} (${pngKb} KB)`);
    console.log(`Poster PDF: ${OUT_PDF} (${pdfKb} KB)`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
