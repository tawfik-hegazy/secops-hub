'use strict';

class NotificationRepository {
  constructor(db) {
    this.db = db;
  }

  create(notification) {
    this.db.prepare(`
      INSERT INTO notifications (
        notification_id, vulnerability_id, recipient_id, channel,
        message_type, delivery_status, payload_summary, hmac_signature, sent_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      notification.notification_id,
      notification.vulnerability_id,
      notification.recipient_id,
      notification.channel,
      notification.message_type,
      notification.delivery_status || 'SENT',
      notification.payload_summary || '',
      notification.hmac_signature || null,
      notification.sent_at
    );
    return this.findById(notification.notification_id);
  }

  findById(notificationId) {
    return this.db.prepare(`
      SELECT
        n.*,
        u.username AS recipient_username, u.full_name AS recipient_name, r.role_name AS recipient_role,
        v.cve_id, v.title AS vulnerability_title, v.severity
      FROM notifications n
      JOIN users u ON n.recipient_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      JOIN vulnerabilities v ON n.vulnerability_id = v.vulnerability_id
      WHERE n.notification_id = ?
    `).get(notificationId) || null;
  }

  findAll(filters = {}) {
    const conditions = [];
    const params = [];
    if (filters.messageType) {
      conditions.push('n.message_type = ?');
      params.push(filters.messageType);
    }
    if (filters.recipientId) {
      conditions.push('n.recipient_id = ?');
      params.push(filters.recipientId);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return this.db.prepare(`
      SELECT
        n.*,
        u.username AS recipient_username, u.full_name AS recipient_name, r.role_name AS recipient_role,
        v.cve_id, v.title AS vulnerability_title, v.severity
      FROM notifications n
      JOIN users u ON n.recipient_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      JOIN vulnerabilities v ON n.vulnerability_id = v.vulnerability_id
      ${whereClause}
      ORDER BY n.sent_at DESC
      LIMIT 250
    `).all(...params);
  }

  existsRecentOfType(vulnerabilityId, recipientId, messageType, withinHours = 12) {
    const cutoff = new Date(Date.now() - withinHours * 3600 * 1000).toISOString();
    const row = this.db.prepare(`
      SELECT COUNT(*) AS cnt
      FROM notifications
      WHERE vulnerability_id = ?
        AND recipient_id = ?
        AND message_type = ?
        AND sent_at >= ?
    `).get(vulnerabilityId, recipientId, messageType, cutoff);
    return row.cnt > 0;
  }
}

module.exports = NotificationRepository;
