'use strict';

const crypto = require('node:crypto');
const { AppError } = require('../patterns/slaStrategy');

const VALID_STATES = new Set(['OPEN', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RISK_ACCEPTED', 'CLOSED']);

const ALLOWED_TRANSITIONS = {
  OPEN: ['IN_PROGRESS', 'PENDING_VERIFICATION', 'RISK_ACCEPTED'],
  IN_PROGRESS: ['OPEN', 'PENDING_VERIFICATION', 'RISK_ACCEPTED'],
  PENDING_VERIFICATION: ['OPEN', 'CLOSED', 'RISK_ACCEPTED'],
  RISK_ACCEPTED: ['OPEN', 'IN_PROGRESS', 'CLOSED'],
  CLOSED: ['OPEN']
};

/**
 * Module 3: Ticket Lifecycle & Verification Service (REQ-SYS-301..303, BR-02)
 */
class LifecycleService {
  constructor({ vulnRepo, commentRepo, userRepo, eventPublisher }) {
    this.vulnRepo = vulnRepo;
    this.commentRepo = commentRepo;
    this.userRepo = userRepo;
    this.eventPublisher = eventPublisher;
  }

  changeStatus(ticketId, { newStatus, comment = '' }, actor, ipAddress) {
    const targetStatus = String(newStatus || '').trim().toUpperCase();
    const cleanComment = String(comment || '').trim();

    if (!VALID_STATES.has(targetStatus)) {
      throw new AppError(400, `Invalid lifecycle status "${newStatus}"`, 'INVALID_STATUS');
    }

    const ticket = this.vulnRepo.findById(ticketId);
    if (!ticket) {
      throw new AppError(404, 'Vulnerability ticket not found', 'TICKET_NOT_FOUND');
    }

    const oldStatus = ticket.status;
    if (oldStatus === targetStatus) {
      throw new AppError(400, `Ticket is already in ${targetStatus} state`, 'NO_OP_TRANSITION');
    }

    // RBAC Check (REQ-SYS-303 & NFR-SEC-01):
    // Only Security Analyst and System Administrator may close tickets (TC-08 negative test)
    if (targetStatus === 'CLOSED' && !['Security Analyst', 'System Administrator'].includes(actor.role_name)) {
      throw new AppError(
        403,
        'Forbidden: Only Security Analyst or System Administrator can verify and close tickets.',
        'UNAUTHORIZED_CLOSURE'
      );
    }

    // RBAC Check (BR-02): Risk Accepted requires CISO (or System Admin) sign-off
    if (targetStatus === 'RISK_ACCEPTED' && !['CISO', 'System Administrator'].includes(actor.role_name)) {
      throw new AppError(
        403,
        'Forbidden: Placing a ticket in RISK_ACCEPTED requires CISO sign-off (BR-02).',
        'UNAUTHORIZED_RISK_ACCEPT'
      );
    }

    // Compliance Auditor & Scanner API cannot mutate ticket lifecycle
    if (['Compliance Auditor', 'Scanner Engine API'].includes(actor.role_name)) {
      throw new AppError(403, `Forbidden: Role "${actor.role_name}" has read-only access to ticket lifecycle.`, 'FORBIDDEN_ROLE');
    }

    // CISO can only sign off RISK_ACCEPTED, not perform dev/analyst transitions
    if (actor.role_name === 'CISO' && targetStatus !== 'RISK_ACCEPTED') {
      throw new AppError(403, 'Forbidden: CISO role can only approve RISK_ACCEPTED transitions.', 'FORBIDDEN_ROLE');
    }

    // Allowed transition check
    if (!ALLOWED_TRANSITIONS[oldStatus]?.includes(targetStatus)) {
      throw new AppError(400, `Transition from ${oldStatus} to ${targetStatus} is not permitted.`, 'INVALID_TRANSITION');
    }

    // REQ-SYS-302 (TC-06): Mandatory remediation comment when moving to PENDING_VERIFICATION
    if (targetStatus === 'PENDING_VERIFICATION' && cleanComment.length === 0) {
      throw new AppError(400, 'Remediation comment is mandatory when moving a ticket to PENDING_VERIFICATION.', 'COMMENT_REQUIRED');
    }

    // REQ-SYS-303 (TC-10): Rejecting verification back to OPEN requires a rejection comment
    const isReopenRejection = oldStatus === 'PENDING_VERIFICATION' && targetStatus === 'OPEN';
    if (isReopenRejection) {
      if (!['Security Analyst', 'System Administrator'].includes(actor.role_name)) {
        throw new AppError(403, 'Forbidden: Only Security Analyst or System Administrator can reject verification and reopen tickets.', 'UNAUTHORIZED_REOPEN');
      }
      if (cleanComment.length === 0) {
        throw new AppError(400, 'Rejection reason comment is mandatory when reopening a ticket from PENDING_VERIFICATION.', 'REJECTION_COMMENT_REQUIRED');
      }
    }

    const now = new Date();
    const nowIso = now.toISOString();

    let savedComment = null;
    if (cleanComment.length > 0) {
      savedComment = this.commentRepo.insertComment({
        comment_id: crypto.randomUUID(),
        vulnerability_id: ticketId,
        author_id: actor.user_id,
        comment_text: cleanComment,
        created_at: nowIso
      });
    }

    const statusUpdateOpts = { updatedAt: nowIso };
    if (targetStatus === 'CLOSED') {
      statusUpdateOpts.closedAt = nowIso;
    } else if (oldStatus === 'CLOSED') {
      statusUpdateOpts.closedAt = null;
    }

    if (targetStatus === 'RISK_ACCEPTED') {
      // BR-02: Automatically revert to OPEN after 90 days
      statusUpdateOpts.riskAcceptedUntil = new Date(now.getTime() + 90 * 24 * 3600 * 1000).toISOString();
    } else if (oldStatus === 'RISK_ACCEPTED') {
      statusUpdateOpts.riskAcceptedUntil = null;
    }

    const updated = this.vulnRepo.updateStatus(ticketId, targetStatus, statusUpdateOpts);

    let eventType = 'STATUS_CHANGED';
    let auditAction = 'STATUS_CHANGE';
    if (targetStatus === 'CLOSED') {
      eventType = 'TICKET_CLOSED';
      auditAction = 'TICKET_VERIFIED_CLOSED';
    } else if (isReopenRejection) {
      eventType = 'TICKET_REOPENED';
      auditAction = 'TICKET_REOPENED';
    } else if (targetStatus === 'RISK_ACCEPTED') {
      eventType = 'RISK_ACCEPTED';
      auditAction = 'RISK_ACCEPTED';
    }

    this.eventPublisher.notify({
      type: eventType,
      vulnerabilityId: ticketId,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      comment: cleanComment,
      ticket: updated,
      audit: {
        action: auditAction,
        attributeModified: 'status',
        oldValue: oldStatus,
        newValue: targetStatus
      }
    });

    return {
      ticket: updated,
      comment: savedComment
    };
  }

  addComment(ticketId, commentText, actor, ipAddress) {
    const clean = String(commentText || '').trim();
    if (!clean) {
      throw new AppError(400, 'Comment text cannot be empty', 'EMPTY_COMMENT');
    }
    const ticket = this.vulnRepo.findById(ticketId);
    if (!ticket) {
      throw new AppError(404, 'Vulnerability ticket not found', 'TICKET_NOT_FOUND');
    }

    const nowIso = new Date().toISOString();
    const saved = this.commentRepo.insertComment({
      comment_id: crypto.randomUUID(),
      vulnerability_id: ticketId,
      author_id: actor.user_id,
      comment_text: clean,
      created_at: nowIso
    });

    this.eventPublisher.notify({
      type: 'COMMENT_ADDED',
      vulnerabilityId: ticketId,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      ticket,
      audit: {
        action: 'COMMENT_ADDED',
        attributeModified: 'comments',
        oldValue: null,
        newValue: clean.slice(0, 140)
      }
    });

    return saved;
  }

  reassignOwner(ticketId, newOwnerId, actor, ipAddress) {
    if (!['Security Analyst', 'System Administrator'].includes(actor.role_name)) {
      throw new AppError(403, 'Forbidden: Only Security Analyst or System Administrator can reassign ticket owners.', 'FORBIDDEN_ROLE');
    }
    const ticket = this.vulnRepo.findById(ticketId);
    if (!ticket) throw new AppError(404, 'Vulnerability ticket not found', 'TICKET_NOT_FOUND');
    const newOwner = this.userRepo.findById(newOwnerId);
    if (!newOwner) throw new AppError(400, 'Target owner user does not exist', 'USER_NOT_FOUND');

    const nowIso = new Date().toISOString();
    const oldOwner = ticket.assigned_to_username || 'UNASSIGNED';
    const updated = this.vulnRepo.updateAssignee(ticketId, newOwnerId, nowIso);

    this.eventPublisher.notify({
      type: 'OWNER_UPDATED',
      vulnerabilityId: ticketId,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      ticket: updated,
      audit: {
        action: 'OWNER_UPDATED',
        attributeModified: 'assigned_to_id',
        oldValue: oldOwner,
        newValue: newOwner.username
      }
    });

    return updated;
  }
}

module.exports = LifecycleService;
