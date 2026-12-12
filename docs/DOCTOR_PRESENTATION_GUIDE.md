# Doctor Defense & Live Presentation Guide — SecOps Hub v2.0

This guide gives your team a **clear, structured script** to explain and live-demo **SecOps Hub** (`https://secops-hub-theta.vercel.app`) to the Doctor, plus **10-member speaking assignments** and **answers to common professor defense questions**.

---

## 1. Opening Pitch (30–45 Seconds)

> "Good morning/afternoon Doctor. We built **SecOps Hub v2.0**, an enterprise **IT Security Vulnerability & Incident Tracking Platform** fully reconciled with our IEEE Std 830-1998 SRS.  
> Instead of tracking vulnerabilities in manual spreadsheets where critical patches miss deadlines and duplicate scanner alerts flood teams, SecOps Hub automates **CVSS-to-SLA calculation**, **CMDB owner routing**, **scanner deduplication**, **role-gated ticket verification**, **SLA escalation alerts**, and **tamper-evident immutable audit logging** across a responsive HTML5 + Bootstrap 5 UI and a 5-module MVC Express.js backend."

---

## 2. Live Demo Walkthrough Script (8–10 Minutes on Live Website)

Open **https://secops-hub-theta.vercel.app** in your browser.  
*(Tip: Use the **Active Role** dropdown in the top-right navbar to switch live between actors — it issues real signed JWTs and logs every switch in the audit trail. You can also click **Sign In** with `SecOps@2026!` to prove real bcrypt + JWT login.)*

### Step 1 — Executive Dashboard & Architecture Intro (`TC-12`)
1. Stay on **Executive Dashboard** (`/dashboard.html`) and verify **Active Role** = `CISO — youssef.ciso`.
2. **What to say:**
   - Point to the 4 live KPI cards: **Open Vulnerabilities**, **MTTR (Mean Time To Remediate)**, **Composite Exposure Score**, and **SLA Compliance Rate**.
   - Filter **Severity → CRITICAL** and point to the latency badge (`Query: < 10 ms`, beating the `< 2.0s` `NFR-PERF-01` requirement) and the live HTML5 Canvas chart updating immediately.
   - Mention the **Export CSV** and **Print / Save PDF** compliance report buttons (`REQ-SYS-503`).

### Step 2 — Module 1: Manual Logging, Validation & Auto-SLA (`TC-02` then `TC-01`)
1. Go to **Ticket Workspace** (`/index.html`) and switch **Active Role** → `Security Analyst — sarah.analyst`.
2. Click **Log Vulnerability**.
3. **Show Negative Validation (`TC-02`):**
   - Select asset `prod-auth-gw-01` (point out that the UI immediately shows its auto-mapped IT Developer owner: `abdelrahman.backend`).
   - Enter CVE `CVE-2026-31892`, Title `OpenSSL Remote Buffer Overflow on Core Auth Gateway`, CVSS `12.5`, and a short description.
   - Click **Create Vulnerability Ticket** → Show the red validation error: **`CVSS must be between 0.0 and 10.0`**.
4. **Show Positive Creation (`TC-01`):**
   - Change CVSS to `9.8` → Point out the live preview immediately shows **CRITICAL** and **SLA Target: +7 days** (using our **Strategy Pattern**: `StandardCvssSlaStrategy`).
   - Click **Create Vulnerability Ticket** → Ticket appears as `OPEN`, `CRITICAL`, assigned automatically to `abdelrahman.backend`.

### Step 3 — Module 2: Automated Scanner Ingestion & Deduplication (`TC-03` & `TC-04`)
1. Go to **Scanner Ingestion** (`/ingestion.html`).
2. **Show Auth Guard (`UC-02`):** Click **Invalid Token (Test 401)** → click **Ingest JSON Batch** → Show **`HTTP 401 Unauthorized`**.
3. **Show Batch Ingestion (`TC-03`):** Click **Valid Token** → **Load 2-CVE Batch (TC-03)** → **Ingest JSON Batch** → Show **`HTTP 201 Created`** with 2 new tickets auto-mapped to owners and SLAs.
4. **Show Deduplication (`TC-04`):** Click **Load Dedup Re-Scan (TC-04)** (which re-submits `CVE-2026-31892` on `prod-auth-gw-01`) → click **Ingest JSON Batch** → Show **`DEDUPLICATED (2x)`** with `Created: 0, Deduplicated: 1`.
   - **What to say:** *"Instead of flooding the backlog with duplicate tickets from nightly Qualys or Tenable scans, our repository checks for active (`status != CLOSED`) matches on `(cve_id + asset_id)` and increments `occurrence_count`."*

### Step 4 — Module 3: Lifecycle, Mandatory Comment & RBAC Enforcement (`TC-05`–`TC-10`)
1. Return to **Ticket Workspace** (`/index.html`), select `CVE-2026-31892`, and switch **Active Role** → `IT Developer — abdelrahman.backend`.
   - Point out that **Log Vulnerability** is automatically disabled for IT Developers.
2. **Start Work (`TC-05`):** Set Target Status → `IN PROGRESS` → click **Save Transition**.
3. **Show Negative Test — Missing Remediation Comment (`TC-06`):**
   - Set Target Status → `PENDING VERIFICATION`, leave the comment field **blank**, and click **Save Transition**.
   - Point to the red server error: **`HTTP 400: Remediation comment is mandatory when moving a ticket to PENDING_VERIFICATION.`**
4. **Show Positive Patch Submission (`TC-07`):**
   - Type `Patched OpenSSL to 3.3.2 in staging.` in the comment field and click **Save Transition** → Ticket moves to `PENDING_VERIFICATION`, comment appears in the thread, and the Observer pattern notifies the Security Analyst.
5. **Show Negative RBAC Test — Unauthorized Closure (`TC-08`):**
   - Still logged in as `IT Developer`, set Target Status → `CLOSED` and click **Save Transition**.
   - Point to the red server RBAC rejection: **`HTTP 403: Forbidden: Only Security Analyst or System Administrator can verify and close tickets.`**
   - **What to say:** *"Even if someone bypasses the UI and sends a raw `PATCH /api/v1/vulnerabilities/:id/status` request, server-side RBAC enforces separation of duties so developers cannot close their own security tickets."*
6. **Show Analyst Verification & Closure (`TC-09`):**
   - Switch **Active Role** → `Security Analyst — sarah.analyst` → click the green **Verify & Close** button → Ticket moves to `CLOSED`, `closed_at` is stamped, and MTTR recalculates.
7. **Show Rejection & Reopen (`TC-10`):**
   - Click `CVE-2026-30811` (currently `PENDING_VERIFICATION`), enter rejection note `Port 8443 still vulnerable`, and click **Reopen** → Reverts to `OPEN` and notifies the developer.

### Step 5 — Module 4: Automated SLA & Escalation Alerts (`TC-11`)
1. Go to **SLA & Alerts** (`/alerts.html`) and click **Run SLA Escalation Check**.
2. Point to the generated alerts in the table:
   - **`SLA WARNING 48H`** (for `CVE-2026-22901`, due within 48h)
   - **`SLA BREACH ESCALATION`** (for overdue Critical `CVE-2026-10412`, escalated to CISO `Youssef Mina Ghais` over `TEAMS_WEBHOOK`)
   - Plus the assignment, verification, and reopen alerts generated during the live demo!

### Step 6 — Module 5: Tamper-Evident Immutable Audit Logs (`TC-13`) & Admin RBAC (`UC-07`)
1. Go to **Audit Logs** (`/audit-logs.html`) and switch **Active Role** → `System Administrator — omar.admin`.
2. Show every single action from the demo logged with timestamp, actor, role, action, old value, new value, and IP address.
3. **Prove Immutability (`TC-13`):** Click **Test Delete Prevention (TC-13)** (and optionally **Test Update Prevention**).
   - Point to the green proof banner: **`HTTP 403 Forbidden`** + **`DB Trigger Proof: Audit logs are append-only and immutable (REQ-SYS-602)`**.
   - **What to say:** *"Not even the System Administrator can delete or edit an audit record — it is blocked at both the Express API layer and inside the database using `BEFORE DELETE` and `BEFORE UPDATE` triggers."*
4. Briefly open **Users & RBAC** (`/admin.html`) to show the 6 roles, user provisioning form (`UC-07`), and the CMDB Asset Ownership table.

### Step 7 — Responsive Mobile View (`TC-14`)
1. Press `F12` → toggle Chrome/Edge Device Toolbar to **iPhone (375×812)**.
2. Show the Bootstrap 5 navbar collapsing cleanly into the hamburger menu, KPI cards and split-pane ticket workspace stacking vertically with **zero horizontal scroll/overflow**.

---

## 3. Suggested Speaking Division for All 10 Team Members

| Team Member | Presentation Segment (≈ 45–60 sec each) |
| --- | --- |
| **1. Sarah Ahmed Saeed** | Project overview, problem statement, IEEE 830 SRS scope, and live **Module 1** demo (`TC-01` & `TC-02`). |
| **2. Tawfik Hossam Tawfik** | 4-Tier Layered MVC architecture, Express API gateway, Vercel cloud deployment, and live walkthrough navigation. |
| **3. Abdelrahman Ashraf** | **Module 3** Ticket Lifecycle state machine, mandatory comment negative test (`TC-06`), and positive submission (`TC-07`). |
| **4. Youssef Mina Ghais** | **Module 5** Executive Risk Dashboard (`TC-12`), KPI formulas (MTTR, Exposure Score, SLA %), Canvas chart, and CSV/PDF export. |
| **5. Omar Saeed Mahran** | **Users & RBAC (`UC-07`)**, separation of duties (`TC-08` unauthorized closure), and security controls (bcrypt cost 12, JWT, Helmet, Rate Limiter). |
| **6. Omar Alaa-Eldin** | **Module 2** Automated Scanner JSON Ingestion (`TC-03`), Bearer token auth (`401`), and active `(cve_id + asset_id)` deduplication (`TC-04`). |
| **7. Mohamed Mostafa** | **Module 5** Immutable Audit Trail (`TC-13`), ISO 27001 / SOC 2 compliance, and dual-layer API `403` + DB trigger immutability. |
| **8. Amr Mohamed Nasr-Eldin** | **Database Design** — 7 normalized 3NF tables (Appendix D ERD), PostgreSQL 15+ DDL vs embedded SQLite, and parameterized queries (SQLi prevention). |
| **9. Mostafa Hossam** | **Design Patterns & Module 4** — Strategy Pattern (`StandardCvssSlaStrategy`), Observer Pattern (`TicketEventPublisher`), and SLA Escalation demo (`TC-11`). |
| **10. Mohamed Saleh** | **QA & Verification** — All 14 test cases (`TC-01`–`TC-14`), responsive Bootstrap 5 desktop vs. mobile check (`TC-14`), and demo video summary. |

---

## 4. Anticipated Doctor Questions & Strong Answers

### Q1: "Why did you use both Strategy and Observer design patterns instead of writing everything inside the controller?"
- **Answer:** Keeping business rules out of controllers makes the codebase modular, testable, and compliant with Open/Closed Principle (NFR maintainability).
  - **Strategy (`StandardCvssSlaStrategy`)** lets us change CVSS-to-SLA policies (e.g., stricter 3-day SLA for regulated banking assets) without touching `VulnerabilityService`.
  - **Observer (`TicketEventPublisher` → `AuditLogObserver` + `NotificationObserver`)** ensures every ticket mutation automatically emits an audit record and notification without tightly coupling `LifecycleService` to email/Slack/audit repositories — and isolates notification failures so alerting outages never block ticket saves.

### Q2: "How do you prevent an IT Developer from closing a ticket by sending a direct Postman/curl `PATCH` request?"
- **Answer:** We enforce RBAC on the **server**, not just in the UI. In `LifecycleService.changeStatus()`, before any state transition is persisted, the server verifies `actor.role_name` from the signed JWT. If `targetStatus === 'CLOSED'` and the role is not `Security Analyst` or `System Administrator`, it throws `AppError(403, ..., 'UNAUTHORIZED_CLOSURE')`. This is verified in **TC-08** both via API tests and in the UI.

### Q3: "How does deduplication work if the exact same vulnerability reappears *after* an old ticket was already closed?"
- **Answer:** `REQ-SYS-202` specifically deduplicates only against **active** tickets (`status != 'CLOSED'`) matching both `cve_id` and `asset_id`. If a previously closed vulnerability regresses and reappears in a later scan, the query finds no active match, so SecOps Hub opens a **brand-new ticket** (preserving the historical MTTR and closure record of the old ticket).

### Q4: "If the System Administrator has full privileges, why can't they delete an audit log entry?"
- **Answer:** Under ISO/IEC 27001 and SOC 2 Type II (`REQ-SYS-602`), audit trails must be **tamper-evident and append-only** to prevent insider cover-ups. We enforce this with defense-in-depth at three layers:
  1. `AuditLogRepository` has no `update()` or `delete()` methods.
  2. Express explicitly rejects `PUT`, `PATCH`, and `DELETE` on `/api/v1/audit-logs/:id` with `HTTP 403`.
  3. Database triggers (`trg_audit_logs_no_update`, `trg_audit_logs_no_delete`) abort any raw SQL `UPDATE`/`DELETE` at the storage engine level.

### Q5: "How is your application protected against OWASP Top 10 attacks like SQL Injection and XSS?"
- **Answer:**
  - **SQL Injection:** Every query across all 6 repositories uses parameterized `?` bindings (zero string concatenation of user input into SQL).
  - **XSS:** Every dynamic field rendered in the Bootstrap 5 UI passes through `SecOps.esc()` HTML entity encoding, reinforced by `Helmet` Content-Security-Policy (`script-src 'self'`).
  - **Broken Access Control & Auth:** Passwords use `bcryptjs` (cost 12), sessions use signed JWTs, and every endpoint enforces server-side role checks and rate limiting.
  - **CSV Formula Injection:** Exported CSV cells starting with `=`, `+`, `-`, or `@` are neutralized so Excel cannot execute formulas from untrusted ticket titles.

### Q6: "Your SRS specifies PostgreSQL 15+, how did you deploy it on Vercel?"
- **Answer:** We ship the complete 7-table **PostgreSQL 15+ DDL with PL/pgSQL immutability triggers** in `src/db/schema.postgres.sql` matching Appendix D, and for zero-configuration local grading and live Vercel demo hosting we run the exact same 7-table 3NF schema and immutability triggers on Node's built-in `node:sqlite` engine (in `/tmp` on Vercel). Because all SQL lives inside our 6 Repository classes, swapping to a managed PostgreSQL instance (like Supabase or Neon) requires only changing the repository adapter without touching any service, controller, or UI code.

### Q7: "How is MTTR calculated, and what happens to Risk Accepted tickets?"
- **Answer:**
  - **MTTR** = average elapsed hours between `created_at` and `closed_at` across all `CLOSED` tickets; it updates automatically whenever an analyst verifies and closes a ticket (`TC-09`).
  - **Risk Accepted (`BR-02`)** requires `CISO` (or `System Administrator`) sign-off, stamps `risk_accepted_until = created + 90 days`, and automatically reverts the ticket back to `OPEN` during the SLA sweep once 90 days expire so accepted risks are never forgotten permanently.

### Q8: "How did you verify all 14 test cases?"
- **Answer:** We built two automated verification suites:
  1. `npm run test:api` — tests all 13 API & DB-trigger contracts (`TC-01`–`TC-13`) in under 1 second.
  2. `npm run test:e2e` — runs a real browser (Playwright + Edge) through all 14 UI test cases (`TC-01`–`TC-14`), asserting every positive and negative outcome while recording both the `1440×900` desktop demo video and the `375×812` mobile responsiveness video (`0px` horizontal overflow).
