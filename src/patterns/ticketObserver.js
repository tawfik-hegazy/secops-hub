'use strict';

const crypto = require('node:crypto');

const WEBHOOK_SECRET = process.env.SECOPS_WEBHOOK_SECRET || 'secops-hub-hmac-sha256-secret';

function signWebhookPayload(payload) {
  return crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex');
}

/**
 * Observer Pattern (SRS Appendix B, MVC Class Diagram & Detailed Sequence Diagram):
 * Decouples ticket domain mutations from append-only audit logging and alerting.
 */
class TicketEventPublisher {
  constructor() {
    this.observers = [];
  }

  subscribe(observer) {
    this.observers.push(observer);
  }

  notify(event) {
    for (const observer of this.observers) {
      try {
        observer.onTicketEvent(event);
      } catch (err) {
        // UC-05 alternative flow: delivery error logged without blocking core ticket app
        console.error(`[TicketEventPublisher] Observer ${observer.constructor.name} error:`, err.message);
      }
    }
  }
}

class AuditLogObserver {
  constructor(auditRepo) {
    this.auditRepo = auditRepo;
  }

  onTicketEvent(event) {
    if (!event.audit) return;
    this.auditRepo.append({
      log_id: crypto.randomUUID(),
      vulnerability_id: event.vulnerabilityId || null,
      actor_id: event.actorId,
      action: event.audit.action,
      attribute_modified: event.audit.attributeModified,
      old_value: event.audit.oldValue ?? null,
      new_value: event.audit.newValue ?? null,
      timestamp: event.timestamp || new Date().toISOString(),
      ip_address: event.ipAddress || '127.0.0.1'
    });
  }
}

class NotificationObserver {
  constructor(notificationRepo, userRepo) {
    this.notificationRepo = notificationRepo;
    this.userRepo = userRepo;
  }

  _dispatch({ vulnerabilityId, recipientId, channel, messageType, summary }) {
    if (!recipientId || !vulnerabilityId) return null;
    const now = new Date().toISOString();
    const payload = { vulnerabilityId, recipientId, channel, messageType, summary, sentAt: now };
    return this.notificationRepo.create({
      notification_id: crypto.randomUUID(),
      vulnerability_id: vulnerabilityId,
      recipient_id: recipientId,
      channel,
      message_type: messageType,
      delivery_status: 'SENT',
      payload_summary: summary,
      hmac_signature: signWebhookPayload(payload),
      sent_at: now
    });
  }

  onTicketEvent(event) {
    const { type, ticket } = event;
    if (!ticket) return;

    // REQ-SYS-401: Immediate assignment notification on Critical or High vulnerability
    if (type === 'TICKET_CREATED' && ['CRITICAL', 'HIGH'].includes(ticket.severity) && ticket.assigned_to_id) {
      this._dispatch({
        vulnerabilityId: ticket.vulnerability_id,
        recipientId: ticket.assigned_to_id,
        channel: 'SMTP',
        messageType: 'ASSIGNMENT_ALERT',
        summary: `${ticket.severity} vulnerability ${ticket.cve_id} ("${ticket.title}") assigned on ${ticket.asset_name} (CVSS ${ticket.cvss_score}, SLA due ${ticket.target_remediation_date.slice(0, 10)}).`
      });
    }

    // UC-03: Notify Security Analyst when developer submits Pending Verification
    if (type === 'STATUS_CHANGED' && ticket.status === 'PENDING_VERIFICATION') {
      const recipientId = ticket.logged_by_id || (this.userRepo.findByRoleName('Security Analyst')[0]?.user_id);
      this._dispatch({
        vulnerabilityId: ticket.vulnerability_id,
        recipientId,
        channel: 'SLACK_WEBHOOK',
        messageType: 'VERIFICATION_REQUESTED',
        summary: `Ticket ${ticket.cve_id} on ${ticket.asset_name} moved to PENDING_VERIFICATION by ${event.actorUsername}. Patch comment: "${event.comment || ''}".`
      });
    }

    // REQ-SYS-303 / TC-10: Notify Developer when analyst rejects verification & reopens ticket
    if (type === 'TICKET_REOPENED' && ticket.assigned_to_id) {
      this._dispatch({
        vulnerabilityId: ticket.vulnerability_id,
        recipientId: ticket.assigned_to_id,
        channel: 'SLACK_WEBHOOK',
        messageType: 'VERIFICATION_REJECTED_REOPEN',
        summary: `Ticket ${ticket.cve_id} on ${ticket.asset_name} was reopened by ${event.actorUsername}. Reason: "${event.comment || ''}".`
      });
    }

    // Ticket verified & closed
    if (type === 'TICKET_CLOSED' && ticket.assigned_to_id) {
      this._dispatch({
        vulnerabilityId: ticket.vulnerability_id,
        recipientId: ticket.assigned_to_id,
        channel: 'IN_APP',
        messageType: 'TICKET_VERIFIED_CLOSED',
        summary: `Ticket ${ticket.cve_id} on ${ticket.asset_name} verified and CLOSED by ${event.actorUsername}.`
      });
    }

    // BR-02: Risk accepted by CISO
    if (type === 'RISK_ACCEPTED' && ticket.assigned_to_id) {
      this._dispatch({
        vulnerabilityId: ticket.vulnerability_id,
        recipientId: ticket.assigned_to_id,
        channel: 'TEAMS_WEBHOOK',
        messageType: 'RISK_ACCEPTED_90D',
        summary: `Ticket ${ticket.cve_id} placed in RISK_ACCEPTED by ${event.actorUsername} until ${ticket.risk_accepted_until?.slice(0, 10)}.`
      });
    }
  }
}

module.exports = {
  TicketEventPublisher,
  AuditLogObserver,
  NotificationObserver,
  signWebhookPayload
};
