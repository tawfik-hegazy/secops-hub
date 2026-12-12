# SecOps Hub v2.0 — Automated E2E Test Execution Report (TC-01 through TC-14)

- **Executed:** 2026-12-10T16:58:24.177Z
- **Desktop Demo Recording (1440×900):** `demos/secops-hub-full-demo-desktop.webm`
- **Mobile Responsive Recording (375×812):** `demos/secops-hub-mobile-responsive.webm`
- **Result:** 14/14 PASS

| TC ID | Module | Scenario | Observed Result | Status |
| --- | --- | --- | --- | --- |
| TC-02 | Mod 1 | Reject CVSS = 12.5 | Validation blocked submission: "CVSS must be between 0.0 and 10.0" | **PASS** |
| TC-01 | Mod 1 | Log Critical Vulnerability & Auto-SLA | CVE-2026-31892 created as CRITICAL (+7d SLA), auto-mapped to abdelrahman.backend | **PASS** |
| TC-03 | Mod 2 | Automated Scanner JSON Batch Ingestion | Invalid token -> HTTP 401; Valid token -> HTTP 201 (2 new tickets created) | **PASS** |
| TC-04 | Mod 2 | Scanner Deduplication on Active CVE + Asset | No duplicate created; occurrence_count incremented 1 -> 2 | **PASS** |
| TC-05 | Mod 3 | Developer Transitions OPEN -> IN_PROGRESS | Status updated to IN_PROGRESS and audited | **PASS** |
| TC-06 | Mod 3 | Negative Test: Missing Remediation Comment | Rejected cleanly: "HTTP 400: Remediation comment is mandatory when moving a ticket to PENDING_VERIFICATION." | **PASS** |
| TC-07 | Mod 3 | Positive Test: Pending Verification With Comment | Patch comment persisted, status=PENDING_VERIFICATION, Analyst alert created | **PASS** |
| TC-08 | Mod 3 | Negative RBAC Test: Unauthorized Closure by Developer | Blocked with HTTP 403: "HTTP 403: Forbidden: Only Security Analyst or System Administrator can verify and close tickets." | **PASS** |
| TC-09 | Mod 3 | Analyst Verifies & Closes Ticket | Ticket CLOSED and MTTR updated | **PASS** |
| TC-10 | Mod 3 | Analyst Rejects Fix & Reopens Ticket | Ticket reverted to OPEN with rejection note; Developer notified | **PASS** |
| TC-11 | Mod 4 | 48h Warning & CISO Breach Escalation | Both SLA_WARNING_48H and CISO SLA_BREACH_ESCALATION alerts persisted | **PASS** |
| TC-12 | Mod 5 | Executive Dashboard KPIs & CRITICAL Filter | Dynamic KPIs & Canvas chart updated; 2 CRITICAL row(s) shown | **PASS** |
| TC-13 | Mod 5 | Immutable Audit Log & Delete Prevention | All state transitions logged; DELETE/PUT rejected with HTTP 403 + DB trigger | **PASS** |
| TC-14 | UI-RESP-01 | Responsive Mobile (375x812) vs Desktop (1440x900) | Zero horizontal overflow across Dashboard, Workspace, and Audit Logs; mobile navbar verified | **PASS** |