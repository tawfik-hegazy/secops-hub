'use strict';

const crypto = require('node:crypto');
const { signWebhookPayload } = require('../patterns/ticketObserver');

/**
 * Module 4: Automated Alerting & SLA Escalation Engine
 * Implements REQ-SYS-401..403, BR-01 (24h unassigned Critical), BR-02 (90d Risk Accepted expiry).
 */
class AlertingService {
  constructor({ vulnRepo, notificationRepo, userRepo, eventPublisher }) {
    this.vulnRepo = vulnRepo;
    this.notificationRepo = notificationRepo;
    this.userRepo = userRepo;
    this.eventPublisher = eventPublisher;
  }

  runSlaEscalationCheck(actor, ipAddress = '127.0.0.1', { forceDispatch = false } = {}) {
    const now = new Date();
    const nowMs = now.getTime();
    const nowIso = now.toISOString();
    const activeTickets = this.vulnRepo.findActiveTickets();
    const cisos = this.userRepo.findByRoleName('CISO');
    const admins = this.userRepo.findByRoleName('System Administrator');
    const leadershipRecipients = cisos.length > 0 ? cisos : admins;

    const generatedAlerts = [];
    const revertedRiskAccepted = [];

    for (const t of activeTickets) {
      // BR-02: Auto-revert RISK_ACCEPTED tickets after 90 days
      if (t.status === 'RISK_ACCEPTED' && t.risk_accepted_until) {
        if (new Date(t.risk_accepted_until).getTime() <= nowMs) {
          this.vulnRepo.updateStatus(t.vulnerability_id, 'OPEN', {
            updatedAt: nowIso,
            riskAcceptedUntil: null
          });
          revertedRiskAccepted.push(t.cve_id);
          this.eventPublisher.notify({
            type: 'RISK_ACCEPTANCE_EXPIRED',
            vulnerabilityId: t.vulnerability_id,
            actorId: actor.user_id,
            actorUsername: actor.username,
            ipAddress,
            timestamp: nowIso,
            ticket: t,
            audit: {
              action: 'RISK_ACCEPTANCE_EXPIRED',
              attributeModified: 'status',
              oldValue: 'RISK_ACCEPTED',
              newValue: 'OPEN'
            }
          });
        }
        continue;
      }

      if (t.status === 'RISK_ACCEPTED') continue;

      const deadlineMs = new Date(t.target_remediation_date).getTime();
      const hoursRemaining = (deadlineMs - nowMs) / (3600 * 1000);

      // REQ-SYS-402: Open tickets within 48 hours of SLA deadline
      if (hoursRemaining > 0 && hoursRemaining <= 48 && t.assigned_to_id) {
        const recent = !forceDispatch && this.notificationRepo.existsRecentOfType(
          t.vulnerability_id,
          t.assigned_to_id,
          'SLA_WARNING_48H',
          12
        );
        if (!recent) {
          const summary = `48-hour SLA warning: ${t.severity} ticket ${t.cve_id} on ${t.asset_name} is due in ${Math.max(1, Math.round(hoursRemaining))}h (${t.target_remediation_date.slice(0, 16).replace('T', ' ')} UTC).`;
          const created = this._createAlert({
            vulnerabilityId: t.vulnerability_id,
            recipientId: t.assigned_to_id,
            channel: 'SMTP',
            messageType: 'SLA_WARNING_48H',
            summary,
            sentAt: nowIso
          });
          generatedAlerts.push(created);
        }
      }

      // REQ-SYS-403: Overdue Critical vulnerability -> Escalate to Department Leadership & CISO
      if (hoursRemaining <= 0 && t.severity === 'CRITICAL') {
        for (const leader of leadershipRecipients) {
          const recent = !forceDispatch && this.notificationRepo.existsRecentOfType(
            t.vulnerability_id,
            leader.user_id,
            'SLA_BREACH_ESCALATION',
            12
          );
          if (!recent) {
            const overdueHours = Math.max(1, Math.round(Math.abs(hoursRemaining)));
            const summary = `SLA BREACH ESCALATION (CISO): CRITICAL ${t.cve_id} on ${t.asset_name} exceeded remediation SLA by ${overdueHours}h. Immediate executive intervention required.`;
            const created = this._createAlert({
              vulnerabilityId: t.vulnerability_id,
              recipientId: leader.user_id,
              channel: 'TEAMS_WEBHOOK',
              messageType: 'SLA_BREACH_ESCALATION',
              summary,
              sentAt: nowIso
            });
            generatedAlerts.push(created);
          }
        }
      }

      // BR-01: Critical vulnerability unassigned for > 24 hours
      const hoursSinceCreated = (nowMs - new Date(t.created_at).getTime()) / (3600 * 1000);
      if (t.severity === 'CRITICAL' && !t.assigned_to_id && hoursSinceCreated >= 24) {
        for (const leader of leadershipRecipients) {
          const recent = !forceDispatch && this.notificationRepo.existsRecentOfType(
            t.vulnerability_id,
            leader.user_id,
            'UNASSIGNED_CRITICAL_24H',
            12
          );
          if (!recent) {
            const summary = `BR-01 Escalation: CRITICAL ${t.cve_id} on ${t.asset_name} has remained unassigned for ${Math.round(hoursSinceCreated)}h.`;
            const created = this._createAlert({
              vulnerabilityId: t.vulnerability_id,
              recipientId: leader.user_id,
              channel: 'SLACK_WEBHOOK',
              messageType: 'UNASSIGNED_CRITICAL_24H',
              summary,
              sentAt: nowIso
            });
            generatedAlerts.push(created);
          }
        }
      }
    }

    this.eventPublisher.notify({
      type: 'SLA_CHECK_EXECUTED',
      vulnerabilityId: null,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      audit: {
        action: 'SLA_ESCALATION_CHECK',
        attributeModified: 'notifications',
        oldValue: null,
        newValue: `Evaluated ${activeTickets.length} active tickets; generated ${generatedAlerts.length} alert(s)`
      }
    });

    return {
      evaluatedTickets: activeTickets.length,
      generatedCount: generatedAlerts.length,
      revertedRiskAcceptedCount: revertedRiskAccepted.length,
      alerts: generatedAlerts,
      checkedAt: nowIso
    };
  }

  _createAlert({ vulnerabilityId, recipientId, channel, messageType, summary, sentAt }) {
    const payload = { vulnerabilityId, recipientId, channel, messageType, summary, sentAt };
    return this.notificationRepo.create({
      notification_id: crypto.randomUUID(),
      vulnerability_id: vulnerabilityId,
      recipient_id: recipientId,
      channel,
      message_type: messageType,
      delivery_status: 'SENT',
      payload_summary: summary,
      hmac_signature: signWebhookPayload(payload),
      sent_at: sentAt
    });
  }
}

module.exports = AlertingService;
