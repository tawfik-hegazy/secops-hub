# SecOps Hub v2.0 — IT Security Vulnerability & Incident Tracking Platform

**Live Production Website:** https://secops-hub-theta.vercel.app  
**Specification Baseline:** IEEE Std 830-1998 Software Requirements Specification (v2.0)

Implementation of an enterprise **IT Security Vulnerability & Incident Tracking Platform** using a responsive **HTML5 + Bootstrap 5** front-end and a layered **Node.js + Express.js 5-Module MVC** backend with **Strategy** and **Observer** design patterns, **JWT + bcrypt (cost 12) + 6-Role RBAC**, and **DB-enforced append-only audit log immutability**.

---

## Live Views

| View | Live URL | Purpose |
| --- | --- | --- |
| **Executive Dashboard** | https://secops-hub-theta.vercel.app/dashboard.html | Open count, MTTR, Exposure Score, SLA %, Canvas chart, CSV/PDF export |
| **Ticket Workspace** | https://secops-hub-theta.vercel.app/index.html | Manual logging, CVSS→SLA preview, lifecycle controls, comment thread |
| **Scanner Ingestion** | https://secops-hub-theta.vercel.app/ingestion.html | Bearer-token JSON batch ingestion (`401`/`201`) & active deduplication |
| **SLA & Alerts** | https://secops-hub-theta.vercel.app/alerts.html | 48-hour warnings, CISO breach escalations, notification log |
| **Immutable Audit Logs** | https://secops-hub-theta.vercel.app/audit-logs.html | Append-only audit ledger + live DELETE/PUT immutability verifier |
| **Users, RBAC & Assets** | https://secops-hub-theta.vercel.app/admin.html | 6-role RBAC management (`UC-07`) & CMDB asset ownership catalog |

---

## 5 Core Domain Modules

1. **Module 1 — Vulnerability Logging & Auto-SLA (`VulnerabilityService` + `StandardCvssSlaStrategy`)**
   - Manual creation with CVSS `0.0–10.0` validation (`REQ-SYS-101`).
   - Automatic asset-to-developer owner mapping from the CMDB `assets` store (`REQ-SYS-102`).
   - Automatic severity & SLA deadline calculation: Critical `+7d`, High `+14d`, Medium `+30d`, Low `+90d` (`REQ-SYS-103`).
2. **Module 2 — Scanner Ingestion & Deduplication (`POST /api/v1/vulnerabilities/ingest`)**
   - Token-authenticated JSON batch ingestion (`Authorization: Bearer secops-scanner-token-2026`, `REQ-SYS-201`).
   - Active `(cve_id + asset_id)` deduplication incrementing `occurrence_count` and refreshing `updated_at` (`REQ-SYS-202`).
3. **Module 3 — Ticket Lifecycle & Verification (`LifecycleService`)**
   - Controlled state machine: `OPEN` → `IN_PROGRESS` → `PENDING_VERIFICATION` → `CLOSED` / `RISK_ACCEPTED` (`REQ-SYS-301`).
   - Mandatory remediation comment on `PENDING_VERIFICATION` (`REQ-SYS-302`, HTTP 400 if blank).
   - Role-gated closure restricted to `Security Analyst` and `System Administrator` (`REQ-SYS-303`, HTTP 403 for `IT Developer`).
   - Rejection reopen flow back to `OPEN` with mandatory reason and developer alert; 90-day CISO `RISK_ACCEPTED` expiration (`BR-02`).
4. **Module 4 — Alerting & SLA Escalation Engine (`AlertingService` + `NotificationObserver`)**
   - Immediate assignment alerts on Critical/High findings (`REQ-SYS-401`).
   - 48-hour SLA warnings (`REQ-SYS-402`), overdue Critical CISO breach escalations (`REQ-SYS-403`), and unassigned Critical >24h (`BR-01`).
   - HMAC-SHA256 webhook signature metadata for Slack/Teams payloads.
5. **Module 5 — Executive Risk Reporting & Immutable Audit Log (`ReportingService` + `AuditLogObserver`)**
   - Live KPIs (Open count, MTTR, Composite Exposure Score, SLA Compliance %), Canvas severity chart, multi-attribute filters, and CSV / Print-to-PDF export (`REQ-SYS-501..503`).
   - Append-only `audit_logs` protected at both API (`HTTP 403` on `PUT`/`PATCH`/`DELETE`) and database trigger layers (`trg_audit_logs_no_update`, `trg_audit_logs_no_delete`, `REQ-SYS-601..602`).

---

## Project Documentation, Poster, Slides & Demo Videos

- **Phase 2 Project Poster (Print-Ready A1 PDF):** [`docs/SecOps_Hub_Phase2_Project_Poster.pdf`](docs/SecOps_Hub_Phase2_Project_Poster.pdf) | [High-Res PNG](docs/SecOps_Hub_Phase2_Project_Poster.png)
- **Technical Report & Doctor Defense Guide (PDF):** [`docs/SecOps_Hub_Technical_Report_and_Doctor_Guide.pdf`](docs/SecOps_Hub_Technical_Report_and_Doctor_Guide.pdf) | [Markdown](docs/SECOPS_HUB_TECHNICAL_DOCUMENTATION_AND_REPORT.md)
- **Doctor Defense Presentation (12-Slide PPTX):** [`docs/SecOps_Hub_Doctor_Defense_Presentation.pptx`](docs/SecOps_Hub_Doctor_Defense_Presentation.pptx) | [Live Script](docs/DOCTOR_PRESENTATION_GUIDE.md)
- **Website User Manual & Instructions (PDF):** [`docs/SecOps_Hub_User_Manual_and_Instructions.pdf`](docs/SecOps_Hub_User_Manual_and_Instructions.pdf) | [Markdown](docs/SECOPS_HUB_USER_MANUAL.md)
- **Automated Test Execution Report (`14/14 PASS`):** [`demos/TEST_EXECUTION_REPORT.md`](demos/TEST_EXECUTION_REPORT.md)
- **Recorded Demo Videos:**
  - Desktop Full Walkthrough (`1440×900`, `TC-01`–`TC-13`): [`demos/secops-hub-full-demo-desktop.webm`](demos/secops-hub-full-demo-desktop.webm)
  - Mobile Responsive Check (`375×812`, `TC-14`): [`demos/secops-hub-mobile-responsive.webm`](demos/secops-hub-mobile-responsive.webm)

---

## Quick Start (Local)

```bash
npm install
npm start
```

Open `http://127.0.0.1:3080/dashboard.html`.

### Seeded Accounts (Password: `SecOps@2026!`)

| Username | Role |
| --- | --- |
| `sarah.analyst` | Security Analyst |
| `abdelrahman.backend` | IT Developer |
| `tawfik.dev` | IT Developer |
| `youssef.ciso` | CISO |
| `omar.admin` | System Administrator |
| `mohamed.auditor` | Compliance Auditor |
| Bearer Token: `secops-scanner-token-2026` | Scanner Engine API |

## Automated Tests & Demo Recording

```bash
# API & DB immutability test suite (TC-01 through TC-13)
npm run test:api

# Full Playwright E2E suite (TC-01 through TC-14) + desktop & mobile video recording
npm run test:e2e
```

---

## Team Members (10 Students)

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
