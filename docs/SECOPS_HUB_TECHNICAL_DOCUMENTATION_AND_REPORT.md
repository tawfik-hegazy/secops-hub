# SecOps Hub (v2.0) — Technical Documentation & Phase 2 Project Report

**Project Title:** IT Security Vulnerability & Incident Tracking Platform (SecOps Hub)  
**Baseline Specification:** IEEE Std 830-1998 Software Requirements Specification (v2.0)  
**Live Deployed Website:** https://secops-hub-theta.vercel.app  
**Date:** December 10, 2026  

---

## 1. Team Members

| No. | Student Name | Student ID |
| :-: | --- | --- |
| 1 | Sarah Ahmed Saeed | 692400287 |
| 2 | Tawfik Hossam Tawfik | 692400139 |
| 3 | Abdelrahman Ashraf | 692400138 |
| 4 | Youssef Mina Ghais | 692400105 |
| 5 | Omar Saeed Mahran | 692400130 |
| 6 | Omar Alaa-Eldin | 692400147 |
| 7 | Mohamed Mostafa | 692400131 |
| 8 | Amr Mohamed Nasr-Eldin | 692400172 |
| 9 | Mostafa Hossam | 692400163 |
| 10 | Mohamed Saleh | 692400115 |

---

## 2. Executive Summary & Problem Statement

Enterprise security teams frequently struggle with fragmented vulnerability spreadsheets, duplicate alerts from automated scanners (Qualys, Tenable, Rapid7, Snyk), missed remediation SLAs, unverified developer closures, and mutable tracking records that fail ISO/IEC 27001 and SOC 2 Type II audits.

**SecOps Hub v2.0** solves these gaps through a unified, role-gated web platform featuring:
- Automated **CVSS v3.1/v4.0 severity classification and SLA deadline calculation** (`+7d`, `+14d`, `+30d`, `+90d`).
- Automated **asset-to-developer ownership routing** backed by an internal CMDB (`assets` table).
- Token-authenticated **scanner JSON batch ingestion** with active `(cve_id + asset_id)` deduplication.
- Strict **ticket lifecycle governance** requiring mandatory remediation notes and role-gated analyst verification.
- Proactive **48-hour SLA warnings**, **CISO overdue Critical escalations**, and **90-day Risk Acceptance expiration**.
- Real-time **Executive Risk KPIs** (Open count, MTTR, Exposure Score, SLA Compliance %) with CSV/PDF export.
- **Tamper-evident, append-only audit logging** enforced at both the REST API (`HTTP 403`) and Database Trigger layers.

---

## 3. System Architecture & Design Patterns

SecOps Hub follows a **4-Tier Layered MVC + Service + Repository Architecture** aligned with Appendix B of the SRS:

```mermaid
flowchart TD
  subgraph T1["Tier 1: Presentation Layer (Responsive HTML5 + Bootstrap 5 + ES6 JS)"]
    V1["Executive Dashboard (/dashboard.html)"]
    V2["Ticket Workspace (/index.html)"]
    V3["Scanner Ingestion (/ingestion.html)"]
    V4["SLA & Alerts (/alerts.html)"]
    V5["Immutable Audit Logs (/audit-logs.html)"]
    V6["Users & RBAC (/admin.html)"]
  end

  subgraph T2["Tier 2: API Gateway & Security Middleware (Express.js)"]
    MW1["Helmet CSP + Express Rate Limiter"]
    MW2["JWT Auth + Scanner Bearer Token Guard"]
    MW3["6-Role Server-Side RBAC Middleware"]
  end

  subgraph T3["Tier 3: MVC Controllers, 5 Core Modules & Design Patterns"]
    C1["VulnerabilityController"]
    C2["DashboardAuditController"]
    C3["AdminAuthController"]
    S1["Mod 1 & 2: VulnerabilityService + StandardCvssSlaStrategy"]
    S2["Mod 3: LifecycleService (State Machine + RBAC)"]
    S3["Mod 4: AlertingService + NotificationObserver"]
    S4["Mod 5: ReportingService + AuditLogObserver"]
    PUB["TicketEventPublisher (Observer Pattern)"]
  end

  subgraph T4["Tier 4: Persistence & External Channels"]
    REPO["6 Parameterized Repositories"]
    DB[("3NF Relational DB (7 Tables + Immutability Triggers)")]
    HOOK["SMTP / HMAC-SHA256 Slack & Teams Webhooks"]
  end

  T1 -->|"HTTPS / JSON"| T2
  T2 --> C1 & C2 & C3
  C1 --> S1 & S2
  C2 --> S3 & S4
  C3 --> S4
  S1 & S2 & S3 --> PUB
  PUB --> S3 & S4
  S1 & S2 & S3 & S4 --> REPO --> DB
  S3 --> HOOK
```

### Key Software Engineering Design Patterns Applied
1. **Strategy Pattern (`src/patterns/slaStrategy.js`):**  
   `StandardCvssSlaStrategy.computeDeadline(cvss, createdAt)` encapsulates CVSS-to-Severity and SLA window rules so organizations can swap SLA policies (e.g., PCI-DSS vs. FedRAMP timelines) without changing `VulnerabilityService`.
2. **Observer Pattern (`src/patterns/ticketObserver.js`):**  
   `TicketEventPublisher` decouples ticket mutations (`TICKET_CREATED`, `SCAN_DEDUPLICATED`, `STATUS_CHANGED`, `TICKET_REOPENED`, `TICKET_CLOSED`, `RISK_ACCEPTED`) from side effects handled by `AuditLogObserver` (appending immutable records) and `NotificationObserver` (dispatching SMTP/Slack/Teams alerts). Delivery errors are isolated so notification failures never block core ticket writes (`UC-05`).
3. **Repository Pattern (`src/repositories/`):**  
   Six focused repositories (`VulnerabilityRepository`, `AuditLogRepository`, `CommentRepository`, `NotificationRepository`, `AssetRepository`, `UserRepository`) isolate all parameterized SQL queries. `AuditLogRepository` intentionally exposes **only** `append()` and read methods — no `update()` or `delete()`.

---

## 4. Database Design (3NF Relational Schema)

Both a production **PostgreSQL 15+ schema** (`src/db/schema.postgres.sql`) and an identically structured **embedded SQLite database** (`src/db/database.js` using Node 24/26 built-in `node:sqlite`) implement all **7 normalized tables**:

| Table | Primary Key | Foreign Keys | Core Purpose |
| --- | --- | --- | --- |
| `roles` | `role_id` | — | Stores the 6 RBAC roles and JSON permission matrices. |
| `users` | `user_id` | `role_id → roles` | User accounts, bcrypt (cost 12) password hashes, and `ACTIVE`/`INACTIVE`/`LOCKED` status. |
| `assets` | `asset_id` | `owner_id → users` | CMDB inventory (`asset_name`, `ip_address`, `fqdn`, `environment`, `criticality`) for auto-assignment. |
| `vulnerabilities` | `vulnerability_id` | `asset_id`, `logged_by_id`, `assigned_to_id` | Vulnerability tickets, CVSS (`CHECK 0.0..10.0`), severity, lifecycle status, `occurrence_count`, SLA deadline, `closed_at`. |
| `comments` | `comment_id` | `vulnerability_id`, `author_id` | Mandatory patch remediation notes and analyst verification/rejection comments. |
| `notifications` | `notification_id` | `vulnerability_id`, `recipient_id` | Assignment alerts, 48h warnings, CISO breach escalations, channel, delivery status, HMAC-SHA256 signature. |
| `audit_logs` | `log_id` | `vulnerability_id`, `actor_id` | Append-only audit trail (`action`, `attribute_modified`, `old_value`, `new_value`, `timestamp`, `ip_address`). |

### Database-Level Audit Immutability (`REQ-SYS-602`)
In addition to REST API blocks (`HTTP 403`), database triggers (`trg_audit_logs_no_update` and `trg_audit_logs_no_delete`) abort any `UPDATE` or `DELETE` SQL statement executed against `audit_logs`, protecting audit integrity even against privileged accounts.

---

## 5. Module-by-Module Implementation & Requirements Traceability

### Module 1: Vulnerability Logging & Auto-SLA (`REQ-SYS-101`–`103`, `SEC-1..SEC-3`)
- **UI:** `Log Vulnerability` modal on `/index.html` with live Asset Owner preview and real-time CVSS-to-SLA badge calculation.
- **Validation:** Both client and server reject out-of-range scores (e.g., `12.5`) with `"CVSS must be between 0.0 and 10.0"`.
- **SLA Mapping:**
  - `9.0 – 10.0` → **CRITICAL** (`+7 days`)
  - `7.0 – 8.9` → **HIGH** (`+14 days`)
  - `4.0 – 6.9` → **MEDIUM** (`+30 days`)
  - `0.0 – 3.9` → **LOW** (`+90 days`)
- **Auto-Ownership:** Selecting an asset (e.g., `prod-auth-gw-01`) automatically assigns `assigned_to_id` to its CMDB owner (`abdelrahman.backend`).

### Module 2: Scanner Ingestion & Deduplication (`REQ-SYS-201`–`202`, `SEC-4..SEC-5`)
- **Endpoint:** `POST /api/v1/vulnerabilities/ingest` protected by Bearer token authentication (`secops-scanner-token-2026`); invalid or missing tokens return `HTTP 401 Unauthorized`.
- **Deduplication Rule:** Before inserting, the service queries `findActiveByCveAndAsset(cve_id, asset_id)` where `status != 'CLOSED'`. If a match exists, no duplicate ticket is created; instead, `occurrence_count` increments (`1 → 2`) and `updated_at` refreshes, logged as `SCAN_DEDUPLICATED`.
- **UI Console:** `/ingestion.html` allows testing invalid tokens (`401`), 2-CVE batch uploads (`201`), and deduplication re-scans.

### Module 3: Ticket Lifecycle & Verification (`REQ-SYS-301`–`303`, `BR-02`, `SEC-6..SEC-8`)

```mermaid
stateDiagram-v2
  [*] --> OPEN
  OPEN --> IN_PROGRESS: IT Developer starts work
  IN_PROGRESS --> PENDING_VERIFICATION: Mandatory remediation comment (HTTP 400 if empty)
  PENDING_VERIFICATION --> CLOSED: Security Analyst / Admin only (HTTP 403 for Developer)
  PENDING_VERIFICATION --> OPEN: Analyst rejects & reopens (mandatory reason + alert)
  OPEN --> RISK_ACCEPTED: CISO / Admin sign-off (auto-reverts after 90 days)
  IN_PROGRESS --> RISK_ACCEPTED: CISO / Admin sign-off
  RISK_ACCEPTED --> OPEN: 90-day expiry or manual reopen
  CLOSED --> [*]
```

- **Negative Test Safeguards:**
  - Leaving remediation comment blank on `PENDING_VERIFICATION` returns `HTTP 400 Bad Request` (`"Remediation comment is mandatory"`).
  - An `IT Developer` attempting to set status to `CLOSED` returns `HTTP 403 Forbidden` (`UNAUTHORIZED_CLOSURE`).
  - Reopening from `PENDING_VERIFICATION` to `OPEN` requires a rejection reason and triggers a notification to the developer.

### Module 4: Alerting & SLA Escalation Engine (`REQ-SYS-401`–`403`, `BR-01`, `BR-02`, `SEC-9`)
- **Immediate Assignment Alerts (`REQ-SYS-401`):** Critical/High creation dispatches an `ASSIGNMENT_ALERT` to the assigned owner.
- **48-Hour SLA Warning (`REQ-SYS-402`):** `POST /api/v1/alerts/run-sla-check` detects open tickets due within 48 hours and issues `SLA_WARNING_48H`.
- **CISO Breach Escalation (`REQ-SYS-403`):** Overdue Critical tickets generate `SLA_BREACH_ESCALATION` alerts routed to the CISO (`youssef.ciso`) via `TEAMS_WEBHOOK` with HMAC-SHA256 signatures.
- **Business Rules:** Flags Critical tickets unassigned >24h (`BR-01`) and reverts expired 90-day `RISK_ACCEPTED` tickets to `OPEN` (`BR-02`).

### Module 5: Executive Dashboard, Reports & Immutable Audit Log (`REQ-SYS-501`–`602`, `SEC-10..SEC-12`)
- **Executive Dashboard (`/dashboard.html`):** Computes Open Vulnerabilities, MTTR (hours & days), Composite Exposure Score (`0–100`), and SLA Compliance Rate (%), renders a native HTML5 Canvas severity distribution chart, supports multi-attribute filtering in `< 10 ms` (well below the `2.0s` `NFR-PERF-01` ceiling), and exports CSV (`GET /api/v1/reports/export.csv`) and Print-to-PDF reports.
- **Immutable Audit Logs (`/audit-logs.html`):** Read-only compliance viewer with action/text filters, CSV export, and interactive `Test Delete Prevention (TC-13)` & `Test Update Prevention` buttons proving both `HTTP 403` and DB trigger rejection.

### Module 6 (Supporting UC-07): Users, RBAC & Asset Catalog (`/admin.html`)
- Supports all **6 SRS actors** (`Security Analyst`, `IT Developer`, `CISO`, `System Administrator`, `Compliance Auditor`, `Scanner Engine API`).
- System Administrator can provision new users (rejecting duplicate usernames/emails with `HTTP 409 Conflict`) and toggle account statuses (`ACTIVE`/`INACTIVE`/`LOCKED`), with every RBAC change logged to `audit_logs`.

---

## 6. Security Controls (OWASP Top 10 & SRS Section 2.5 / 5.3)

| Security Control | Implementation in SecOps Hub |
| --- | --- |
| **RBAC Enforcement (`NFR-SEC-01`)** | Server-side role middleware (`requireRoles`) + service-layer guards on every mutation endpoint. |
| **Password Hashing (`NFR-SEC-02`)** | `bcryptjs` with **cost factor 12**; signed JWTs (`8h` expiry) for user sessions. |
| **SQL Injection Prevention** | 100% parameterized prepared statements across all 6 repositories. |
| **XSS Prevention** | Central `SecOps.esc()` HTML entity escaping on all dynamic UI rendering + Helmet CSP (`script-src 'self'`). |
| **CSV Formula Injection Defense** | Leading `=`, `+`, `-`, `@` characters prefixed during CSV report generation. |
| **Abuse & Transport Protection** | `express-rate-limit` (600 req/min/IP), `helmet` security headers, HTTPS/TLS on Vercel production, HMAC-SHA256 webhook signing. |
| **Audit Immutability (`REQ-SYS-602`)** | `HTTP 403` on `PUT`/`PATCH`/`DELETE` + SQLite/PostgreSQL `BEFORE UPDATE`/`BEFORE DELETE` abort triggers. |

---

## 7. REST API Reference Summary

| Method & Path | Allowed Roles | Purpose |
| --- | --- | --- |
| `POST /api/v1/auth/login` | Public | Authenticate with username + password (`bcrypt` + JWT). |
| `POST /api/v1/auth/switch-persona` | Public (Demo) | Switch active seeded persona with real JWT issuance & audit entry. |
| `GET /api/v1/vulnerabilities` | Authenticated | List & filter vulnerabilities (severity, status, criticality, owner, search). |
| `POST /api/v1/vulnerabilities` | Analyst, Admin | Log manual vulnerability with auto-SLA and auto-asset owner mapping. |
| `POST /api/v1/vulnerabilities/ingest` | Scanner Token, Analyst, Admin | Batch JSON ingestion with active `(cve_id + asset_id)` deduplication. |
| `PATCH /api/v1/vulnerabilities/:id/status` | Role-gated per state | Transition lifecycle state with mandatory comment & RBAC checks. |
| `GET /api/v1/notifications` | Authenticated | View dispatched assignment, verification, warning, and breach alerts. |
| `POST /api/v1/alerts/run-sla-check` | Analyst, CISO, Admin | Evaluate active SLA windows and dispatch 48h warnings & CISO escalations. |
| `GET /api/v1/dashboard/summary` | Authenticated | Executive KPIs, severity/status counts, filtered register, query latency. |
| `GET /api/v1/reports/export.csv` | Analyst, CISO, Admin, Auditor | Download compliance vulnerability CSV report. |
| `GET /api/v1/audit-logs` | Analyst, CISO, Admin, Auditor | Query immutable append-only audit log entries. |
| `PUT/PATCH/DELETE /api/v1/audit-logs/:id` | **None (Always 403)** | Blocked by API + DB immutability trigger (`REQ-SYS-602`). |
| `GET/POST/PATCH /api/v1/admin/users` | Admin (mutations) | User & RBAC administration (`UC-07`). |

---

## 8. Verification & Test Results Summary (`TC-01` – `TC-14`)

Both an automated API/DB integration suite (`npm run test:api`) and a full browser Playwright E2E walkthrough (`npm run test:e2e`) executed all **14 SRS test cases** with **100% pass rate (14/14 PASS)**:

| TC ID | Module | Verified Behavior | Result |
| --- | --- | --- | :-: |
| `TC-01` | Mod 1 | Log `CVE-2026-31892` (CVSS `9.8`) on `prod-auth-gw-01` → `CRITICAL`, `+7d` SLA, owner `abdelrahman.backend` | **PASS** |
| `TC-02` | Mod 1 | Out-of-range CVSS (`12.5`) rejected with `"CVSS must be between 0.0 and 10.0"` | **PASS** |
| `TC-03` | Mod 2 | Invalid scanner token → `HTTP 401`; valid 2-CVE batch → `HTTP 201` (2 tickets created) | **PASS** |
| `TC-04` | Mod 2 | Re-ingesting active `CVE-2026-31892` on `prod-auth-gw-01` deduplicates → `occurrence_count: 1 → 2` | **PASS** |
| `TC-05` | Mod 3 | Developer transitions ticket `OPEN → IN_PROGRESS`; recorded in audit trail | **PASS** |
| `TC-06` | Mod 3 | **Negative Test:** `PENDING_VERIFICATION` with blank comment rejected (`HTTP 400`) | **PASS** |
| `TC-07` | Mod 3 | `PENDING_VERIFICATION` with patch note succeeds; comment persisted & Analyst alerted | **PASS** |
| `TC-08` | Mod 3 | **Negative RBAC Test:** Developer attempting `CLOSED` blocked (`HTTP 403 Forbidden`) | **PASS** |
| `TC-09` | Mod 3 | Security Analyst verifies & closes ticket; `closed_at` recorded & MTTR recalculated | **PASS** |
| `TC-10` | Mod 3 | Security Analyst rejects fix & reopens `CVE-2026-30811` with mandatory reason; Developer alerted | **PASS** |
| `TC-11` | Mod 4 | SLA sweep generates both `SLA_WARNING_48H` and CISO `SLA_BREACH_ESCALATION` alerts | **PASS** |
| `TC-12` | Mod 5 | CISO Dashboard KPIs & `CRITICAL` filter update dynamically in `< 2.0s` (measured `< 10ms`) | **PASS** |
| `TC-13` | Mod 5 | Audit trail shows all state transitions; `DELETE`/`PUT` blocked by `HTTP 403` + DB trigger | **PASS** |
| `TC-14` | UI-RESP | Responsive Bootstrap 5 layout verified at `1440×900` and `375×812` with zero horizontal overflow | **PASS** |

### Supporting Artifacts
- **Live Website:** https://secops-hub-theta.vercel.app
- **Desktop Walkthrough Video (`1440×900`):** `demos/secops-hub-full-demo-desktop.webm`
- **Mobile Responsive Video (`375×812`):** `demos/secops-hub-mobile-responsive.webm`
- **Automated Test Execution Log:** `demos/TEST_EXECUTION_REPORT.md`
- **Screenshots:** `demos/screenshots/` (9 verified UI captures)
