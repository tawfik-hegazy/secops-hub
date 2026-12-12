'use strict';

/**
 * Module 5: Executive Risk Reporting & Immutable Compliance Audit Export
 * Implements REQ-SYS-501..503, REQ-SYS-601..602.
 */
class ReportingService {
  constructor({ vulnRepo, auditRepo, assetRepo }) {
    this.vulnRepo = vulnRepo;
    this.auditRepo = auditRepo;
    this.assetRepo = assetRepo;
  }

  getExecutiveSummary(filters = {}) {
    const startedAt = Date.now();
    const tickets = this.vulnRepo.findFiltered(filters);
    const nowMs = Date.now();

    const openTickets = tickets.filter((t) => t.status !== 'CLOSED');
    const closedTickets = tickets.filter((t) => t.status === 'CLOSED' && t.closed_at);

    // Mean Time To Remediate (hours)
    let mttrHours = 0;
    if (closedTickets.length > 0) {
      const totalHours = closedTickets.reduce((acc, t) => {
        const diff = Math.max(0.1, (new Date(t.closed_at).getTime() - new Date(t.created_at).getTime()) / (3600 * 1000));
        return acc + diff;
      }, 0);
      mttrHours = Math.round((totalHours / closedTickets.length) * 10) / 10;
    }

    // Exposure Score (weighted by CVSS & asset criticality on open vulnerabilities, normalized 0-100)
    const criticalityWeight = {
      TIER_1_CRITICAL: 1.5,
      TIER_2_HIGH: 1.2,
      TIER_3_MEDIUM: 1.0,
      TIER_4_LOW: 0.7
    };
    const rawExposure = openTickets.reduce((sum, t) => {
      const w = criticalityWeight[t.asset_criticality] || 1.0;
      return sum + Number(t.cvss_score) * w * (t.status === 'RISK_ACCEPTED' ? 0.5 : 1.0);
    }, 0);
    const exposureScore = Math.min(100, Math.round(rawExposure * 1.8));

    // SLA Compliance Rate (%)
    let withinSla = 0;
    let overdueCount = 0;
    let warning48hCount = 0;
    for (const t of tickets) {
      const deadlineMs = new Date(t.target_remediation_date).getTime();
      if (t.status === 'CLOSED') {
        const closedMs = new Date(t.closed_at || t.updated_at).getTime();
        if (closedMs <= deadlineMs) withinSla++;
      } else {
        const hoursLeft = (deadlineMs - nowMs) / (3600 * 1000);
        if (hoursLeft >= 0) {
          withinSla++;
          if (hoursLeft <= 48) warning48hCount++;
        } else {
          overdueCount++;
        }
      }
    }
    const slaComplianceRate = tickets.length > 0 ? Math.round((withinSla / tickets.length) * 1000) / 10 : 100;

    const severityCounts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    const statusCounts = { OPEN: 0, IN_PROGRESS: 0, PENDING_VERIFICATION: 0, RISK_ACCEPTED: 0, CLOSED: 0 };

    for (const t of tickets) {
      if (severityCounts[t.severity] !== undefined) severityCounts[t.severity]++;
      if (statusCounts[t.status] !== undefined) statusCounts[t.status]++;
    }

    return {
      kpis: {
        totalTickets: tickets.length,
        openVulnerabilities: openTickets.length,
        closedVulnerabilities: closedTickets.length,
        mttrHours,
        mttrDays: Math.round((mttrHours / 24) * 10) / 10,
        exposureScore,
        slaComplianceRate,
        overdueCount,
        warning48hCount
      },
      severityCounts,
      statusCounts,
      tickets,
      queryTimeMs: Date.now() - startedAt
    };
  }

  exportVulnerabilitiesCsv(filters = {}) {
    const tickets = this.vulnRepo.findFiltered(filters);
    const headers = [
      'Vulnerability ID',
      'CVE ID',
      'Title',
      'CVSS Score',
      'Severity',
      'Status',
      'Occurrence Count',
      'Asset Name',
      'Asset Criticality',
      'Assigned Owner',
      'SLA Deadline (UTC)',
      'Created At (UTC)',
      'Closed At (UTC)'
    ];
    const rows = tickets.map((t) => [
      t.vulnerability_id,
      t.cve_id,
      t.title,
      t.cvss_score,
      t.severity,
      t.status,
      t.occurrence_count,
      t.asset_name,
      t.asset_criticality,
      t.assigned_to_username || 'UNASSIGNED',
      t.target_remediation_date,
      t.created_at,
      t.closed_at || ''
    ]);
    return this._toCsv(headers, rows);
  }

  exportAuditLogsCsv(filters = {}) {
    const logs = this.auditRepo.findFiltered(filters);
    const headers = [
      'Log ID',
      'Timestamp (UTC)',
      'Actor Username',
      'Actor Role',
      'Action',
      'CVE ID',
      'Attribute Modified',
      'Old Value',
      'New Value',
      'IP Address'
    ];
    const rows = logs.map((l) => [
      l.log_id,
      l.timestamp,
      l.actor_username,
      l.actor_role,
      l.action,
      l.cve_id || '',
      l.attribute_modified,
      l.old_value || '',
      l.new_value || '',
      l.ip_address
    ]);
    return this._toCsv(headers, rows);
  }

  _toCsv(headers, rows) {
    const escapeCell = (val) => {
      const str = String(val ?? '');
      // Prevent CSV formula injection
      const safe = /^[=+\-@]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\r\n');
  }
}

module.exports = ReportingService;
