# SecOps Hub v2.0 — Website User Manual & Operating Instructions

**Live Website:** https://secops-hub-theta.vercel.app  
**Local URL (when running on your PC):** `http://127.0.0.1:3080/dashboard.html`  
**Audience:** Security Analysts, IT Developers, CISO / Executives, System Administrators, Compliance Auditors, and Automated Scanner Integrators.

---

## 1. Getting Started & Signing In

### Option A: Use the Live Cloud Website
Open **https://secops-hub-theta.vercel.app** in Chrome, Edge, Firefox, or Safari (desktop or mobile). You will land directly on the **Executive Security Risk Dashboard**.

### Option B: Run Locally on Your Computer
```powershell
cd "d:\Cs Year 3\Software Engineering\secops-hub"
npm install
npm start
```
Then open `http://127.0.0.1:3080/dashboard.html`.

### Demo Accounts & How to Switch Roles
Every seeded account uses the password **`SecOps@2026!`** (hashed with bcrypt cost 12).

| Role | Username | Full Name | Primary Responsibilities |
| --- | --- | --- | --- |
| **Security Analyst** | `sarah.analyst` | Sarah Ahmed Saeed | Log vulnerabilities, verify fixes, close or reopen tickets, run SLA checks |
| **IT Developer** | `abdelrahman.backend` | Abdelrahman Ashraf | Work assigned tickets, move to `IN_PROGRESS`, add patch notes, submit `PENDING_VERIFICATION` |
| **IT Developer** | `tawfik.dev` | Tawfik Hossam Tawfik | Work assigned tickets on payment, staging, and analytics assets |
| **CISO / Executive** | `youssef.ciso` | Youssef Mina Ghais | View Executive KPIs, export CSV/PDF reports, approve 90-day `RISK_ACCEPTED`, inspect audit logs |
| **System Administrator** | `omar.admin` | Omar Saeed Mahran | Manage users & RBAC roles (`UC-07`), view CMDB assets, full ticket & audit read access |
| **Compliance Auditor** | `mohamed.auditor` | Mohamed Mostafa | Read-only inspection and CSV export of compliance reports and immutable audit logs |
| **Scanner Engine API** | Bearer Token: `secops-scanner-token-2026` | Automated Scanner | Submit JSON vulnerability batches to `POST /api/v1/vulnerabilities/ingest` |

**Two ways to change your active account:**
1. **Quick Switch (Top Navigation Bar):** Use the **Active Role** dropdown in the top-right corner of the blue navigation bar to switch personas instantly (this issues a real signed JWT and logs an audit entry).
2. **Full Password Login:** Click **Sign In** in the top-right corner, enter any username above and password `SecOps@2026!`, and click **Authenticate**.

---

## 2. Role Permissions Quick Reference

| Action | Security Analyst | IT Developer | CISO | System Admin | Compliance Auditor |
| --- | :-: | :-: | :-: | :-: | :-: |
| View Dashboard & Tickets | Yes | Yes | Yes | Yes | Yes |
| Log New Vulnerability | **Yes** | No | No | **Yes** | No |
| Move Ticket to `IN_PROGRESS` / `PENDING_VERIFICATION` | Yes | **Yes** | No | Yes | No |
| Verify & Close / Reopen Ticket | **Yes** | **Blocked (403)** | No | **Yes** | No |
| Approve `RISK_ACCEPTED` (90 days) | No | No | **Yes** | **Yes** | No |
| Run SLA Escalation Check | **Yes** | No | **Yes** | **Yes** | No |
| View & Export Audit Logs | Read only | Blocked (403) | **Read + Export** | **Read + Export** | **Read + Export** |
| Delete / Edit Audit Logs | **Blocked (403)** | **Blocked (403)** | **Blocked (403)** | **Blocked (403)** | **Blocked (403)** |
| Create / Modify User Accounts | No | No | No | **Yes** | No |

---

## 3. Step-by-Step Instructions by Page

### 3.1 Executive Security Risk Dashboard (`/dashboard.html`)
Use this page to monitor overall security posture and generate executive reports.

1. **Read the 4 Live KPI Cards** at the top:
   - **Open Vulnerabilities:** Total active (non-closed) tickets, plus how many are overdue or due within 48 hours.
   - **Mean Time To Remediate (MTTR):** Average hours/days from creation to verified closure across closed tickets.
   - **Composite Exposure Score (0–100):** Weighted risk score combining CVSS scores and asset criticality tiers.
   - **SLA Compliance Rate (%):** Percentage of tickets closed or progressing within their target SLA window.
2. **Filter Vulnerabilities:** Use any combination of **Severity**, **Asset Criticality**, **Lifecycle Status**, **Assigned Owner**, or the **Search** box (`CVE ID`, title, or asset name). The KPI cards, **Severity Distribution** chart, **Lifecycle Breakdown** bars, and table update immediately. Click **Reset** to clear all filters.
3. **Export Reports:**
   - Click **Export CSV** to download a spreadsheet of the currently filtered vulnerabilities.
   - Click **Print / Save PDF** to open a clean print-formatted compliance report (choose *Save as PDF* in the print dialog).
4. **Inspect Any Ticket:** Click any CVE ID in the table to jump straight into that ticket inside the **Ticket Workspace**.

---

### 3.2 Vulnerability & Ticket Workspace (`/index.html`)
Use this split-pane page to log vulnerabilities, track patches, and perform verification.

#### A. How to Log a New Vulnerability *(Security Analyst or System Admin)*
1. Switch **Active Role** to `Security Analyst — sarah.analyst` (or `System Administrator`).
2. Click **Log Vulnerability** in the top-right corner.
3. Fill in the form:
   - **CVE Reference ID** (e.g., `CVE-2026-31892`)
   - **Target Asset** (e.g., `prod-auth-gw-01`) — notice the system automatically displays the designated IT Developer owner from the CMDB below the dropdown.
   - **Vulnerability Title** and **Technical Description & Impact**.
   - **CVSS Score (`0.0` – `10.0`):** As you type, the **Calculated Severity & SLA Preview** updates automatically:
     - `9.0 – 10.0` → **CRITICAL** (`+7 days`)
     - `7.0 – 8.9` → **HIGH** (`+14 days`)
     - `4.0 – 6.9` → **MEDIUM** (`+30 days`)
     - `0.0 – 3.9` → **LOW** (`+90 days`)
4. Click **Create Vulnerability Ticket**. The ticket opens in `OPEN` status, assigns automatically to the asset owner, appends an audit entry, and dispatches an assignment alert if Critical or High.

#### B. How to Remediate & Submit for Verification *(IT Developer)*
1. Switch **Active Role** to `IT Developer — abdelrahman.backend` (or `tawfik.dev`).
2. Click a ticket in the left **Ticket Queue** (you can filter the queue by Status, Severity, or Search).
3. Under **Lifecycle & Verification Controls**:
   - Select **Target Status → `IN PROGRESS`** and click **Save Transition** when starting work.
   - Once your patch is applied, select **Target Status → `PENDING VERIFICATION`**.
   - **Required:** Type a clear patch summary in **Remediation / Verification Comment** (e.g., *"Patched OpenSSL to 3.3.2 in staging"*). Leaving it empty will be rejected with `HTTP 400`.
   - Click **Save Transition**. Your comment is saved in the thread and the Security Analyst is automatically notified.

#### C. How to Verify, Close, or Reopen a Ticket *(Security Analyst or System Admin)*
1. Switch **Active Role** to `Security Analyst — sarah.analyst`.
2. Select a ticket in `PENDING VERIFICATION` state and review the developer's comment in the **Remediation & Verification Thread**.
3. Choose one of two actions:
   - **If the fix passes retesting:** Optionally enter verification notes and click the green **Verify & Close** button. The status changes to `CLOSED`, `closed_at` is stamped, and MTTR updates automatically.
   - **If the vulnerability is still present:** Type a clear rejection reason in the comment box (e.g., *"Port 8443 still vulnerable"*) and click the red **Reopen** button. The ticket reverts to `OPEN` and an alert is dispatched back to the developer.

#### D. How to Approve Risk Acceptance *(CISO or System Admin)*
1. Switch **Active Role** to `CISO — youssef.ciso`.
2. Select an open ticket, enter justification in the comment box, and click **Accept Risk (90d)**. The ticket enters `RISK_ACCEPTED` and will automatically revert to `OPEN` after 90 days for re-evaluation.

---

### 3.3 Automated Scanner Ingestion & Deduplication (`/ingestion.html`)
Use this console to simulate or test automated JSON scan imports from Qualys, Tenable, Rapid7, or Snyk.

1. **Check the Scanner Bearer Token:**
   - Click **Valid Token** to fill `secops-scanner-token-2026`.
   - *(Optional security test)* Click **Invalid Token (Test 401)** and submit to verify unauthorized requests are blocked with `HTTP 401`.
2. **Prepare the JSON Payload:**
   - Click **Load 2-CVE Batch (TC-03)** to load two new findings, or **Load Dedup Re-Scan (TC-04)** to re-submit an active CVE on the same host, or paste your own JSON (`{ "scanner": "...", "findings": [ ... ] }`).
3. **Click Ingest JSON Batch:**
   - The right panel displays the HTTP status (`HTTP 201 Created`), **Created** count, **Deduplicated** count, processing time in milliseconds, and each affected ticket.
   - When an active ticket (`status != CLOSED`) already exists for the same `(cve_id + asset_id)`, no duplicate is created — the existing ticket's `occurrence_count` increments (`1x → 2x`) and its `updated_at` timestamp refreshes.

---

### 3.4 SLA & Escalation Alerts (`/alerts.html`)
Use this page to monitor notifications and run on-demand SLA sweeps.

1. Switch to `Security Analyst`, `CISO`, or `System Administrator`.
2. Click **Run SLA Escalation Check** at the top right.
3. A green summary banner reports how many active tickets were evaluated, how many **48-hour SLA warnings** (`SLA_WARNING_48H`) were dispatched to developers, and how many **CISO SLA breach escalations** (`SLA_BREACH_ESCALATION`) were dispatched for overdue Critical vulnerabilities.
4. Use the **All Alert Types** dropdown to filter by `Assignment Alerts`, `48-Hour SLA Warnings`, `CISO SLA Breach Escalations`, `Verification Requested`, or `Verification Rejected / Reopened`.

---

### 3.5 Tamper-Evident Immutable Audit Logs (`/audit-logs.html`)
Use this compliance ledger to inspect every security-relevant event and verify log integrity.

1. Switch to `System Administrator`, `Compliance Auditor`, `CISO`, or `Security Analyst`. *(IT Developers receive `HTTP 403` because audit logs are restricted by RBAC.)*
2. Use the **All Actions** dropdown or **Search** bar to filter by action (`TICKET_CREATED`, `SCAN_DEDUPLICATED`, `STATUS_CHANGE`, `TICKET_VERIFIED_CLOSED`, `RBAC_UPDATED`, etc.), actor username, or CVE ID.
3. Click **Export Audit CSV** *(CISO, Admin, Auditor)* to download the audit trail for external compliance review.
4. **Verify Immutability:** Click **Test Delete Prevention (TC-13)** or **Test Update Prevention**. A green confirmation box proves the attempt was blocked with **`HTTP 403 Forbidden`** and shows the database trigger rejection message (`trg_audit_logs_no_delete` / `trg_audit_logs_no_update`).

---

### 3.6 Users, RBAC & Asset Ownership Catalog (`/admin.html`)
Use this page to inspect CMDB routing rules and administer user accounts.

1. **Provision a New User *(System Administrator only)*:** Fill in Username, Full Name, Email, Initial Password (minimum 8 characters), select one of the 6 RBAC Roles, and click **Create Account**. Duplicate usernames or emails are rejected with `HTTP 409 Conflict`.
2. **Update Account Status *(System Administrator only)*:** Change any user's dropdown between `ACTIVE`, `INACTIVE`, and `LOCKED`. Every change is recorded in the immutable audit trail.
3. **Inspect Asset Ownership Store (CMDB):** Scroll to the bottom table to see which IT Developer automatically receives vulnerabilities logged against each server (`prod-auth-gw-01`, `prod-pay-api-02`, `staging-web-03`, `corp-hr-portal-01`, `db-analytics-01`).

---

## 4. Using SecOps Hub on Mobile Devices

SecOps Hub is built with responsive Bootstrap 5 layouts tested at `375×812` mobile viewports:
- Tap the **hamburger menu icon (`☰`)** in the top-right corner to open navigation links, switch your **Active Role**, or open **Sign In**.
- KPI cards and the Ticket Workspace split-pane automatically stack vertically for comfortable scrolling without horizontal page overflow.
- Wide data tables (Vulnerability Register, Alerts, Audit Logs) scroll smoothly inside their own horizontal containers.

---

## 5. Troubleshooting & Common Messages

| Message / Error Shown | Why It Happened | How to Resolve |
| --- | --- | --- |
| `CVSS must be between 0.0 and 10.0` | Entered a score below `0.0` or above `10.0` (e.g., `12.5`). | Enter a valid CVSS score from `0.0` to `10.0`. |
| `HTTP 400: Remediation comment is mandatory` | Tried moving a ticket to `PENDING_VERIFICATION` or reopening it with an empty comment box. | Enter a short description of the patch or rejection reason, then click **Save Transition** again. |
| `HTTP 401: Unauthorized: Invalid Scanner API Bearer token` | Missing or wrong token on the Scanner Ingestion page. | Click **Valid Token** (`secops-scanner-token-2026`) and retry. |
| `HTTP 403: Only Security Analyst or System Administrator can verify and close tickets` | Tried setting a ticket to `CLOSED` while acting as an `IT Developer` or read-only role. | Switch **Active Role** to `Security Analyst — sarah.analyst` or `System Administrator — omar.admin` to verify and close. |
| `HTTP 403: Audit logs are append-only and immutable` | Clicked Delete/Update verification or sent `DELETE`/`PUT` to `/api/v1/audit-logs/:id`. | Expected security behavior (`REQ-SYS-602`) — audit logs can never be edited or deleted. |
| `HTTP 409: Username / Email already exists` | Tried creating a duplicate account in Users & RBAC. | Choose a unique username and email address. |
| Demo data resets after idle time on Vercel | Vercel serverless `/tmp` storage re-initializes on cold starts. | Normal for serverless demo hosting; all seeded accounts, assets, and tickets reload automatically. |
