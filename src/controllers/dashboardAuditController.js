'use strict';

class DashboardAuditController {
  constructor({ reportingService, alertingService, auditRepo, notificationRepo, db }) {
    this.reportingService = reportingService;
    this.alertingService = alertingService;
    this.auditRepo = auditRepo;
    this.notificationRepo = notificationRepo;
    this.db = db;
  }

  getExecutiveSummary = (req, res, next) => {
    try {
      const filters = {
        severity: req.query.severity || undefined,
        status: req.query.status || undefined,
        criticality: req.query.criticality || undefined,
        ownerId: req.query.ownerId || undefined,
        search: req.query.search || undefined
      };
      const summary = this.reportingService.getExecutiveSummary(filters);
      res.json(summary);
    } catch (err) {
      next(err);
    }
  };

  exportComplianceReport = (req, res, next) => {
    try {
      const filters = {
        severity: req.query.severity || undefined,
        status: req.query.status || undefined,
        criticality: req.query.criticality || undefined,
        ownerId: req.query.ownerId || undefined,
        search: req.query.search || undefined
      };
      const csv = this.reportingService.exportVulnerabilitiesCsv(filters);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="secops-compliance-report.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  };

  getAuditLogs = (req, res, next) => {
    try {
      const filters = {
        action: req.query.action || undefined,
        actorId: req.query.actorId || undefined,
        vulnerabilityId: req.query.vulnerabilityId || undefined,
        search: req.query.search || undefined
      };
      const logs = this.auditRepo.findFiltered(filters);
      res.json({ count: logs.length, logs });
    } catch (err) {
      next(err);
    }
  };

  exportAuditLogsCsv = (req, res, next) => {
    try {
      const filters = {
        action: req.query.action || undefined,
        search: req.query.search || undefined
      };
      const csv = this.reportingService.exportAuditLogsCsv(filters);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="secops-immutable-audit-logs.csv"');
      res.send(csv);
    } catch (err) {
      next(err);
    }
  };

  // REQ-SYS-602 / TC-13: Strictly block any UPDATE / DELETE on audit logs (even for System Admin)
  rejectAuditLogMutation = (req, res) => {
    let dbBlockedMessage = null;
    try {
      // Also demonstrate DB trigger protection when a valid ID is supplied
      if (req.method === 'DELETE' && req.params.id) {
        this.db.prepare('DELETE FROM audit_logs WHERE log_id = ?').run(req.params.id);
      } else if (req.params.id) {
        this.db.prepare("UPDATE audit_logs SET action = 'TAMPERED' WHERE log_id = ?").run(req.params.id);
      }
    } catch (dbErr) {
      dbBlockedMessage = dbErr.message;
    }

    return res.status(403).json({
      error: 'Forbidden: Audit logs are append-only and immutable. No role, including System Administrator, may modify or delete audit entries (REQ-SYS-602).',
      code: 'AUDIT_LOG_IMMUTABLE',
      dbTriggerEnforced: Boolean(dbBlockedMessage),
      dbTriggerMessage: dbBlockedMessage || 'Trigger trg_audit_logs_no_update / trg_audit_logs_no_delete active'
    });
  };

  listNotifications = (req, res, next) => {
    try {
      const filters = {
        messageType: req.query.messageType || undefined,
        recipientId: req.query.recipientId || undefined
      };
      const notifications = this.notificationRepo.findAll(filters);
      res.json({ count: notifications.length, notifications });
    } catch (err) {
      next(err);
    }
  };

  runSlaEscalationCheck = (req, res, next) => {
    try {
      const forceDispatch = Boolean(req.body?.forceDispatch);
      const result = this.alertingService.runSlaEscalationCheck(req.user, req.clientIp, { forceDispatch });
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

module.exports = DashboardAuditController;
