'use strict';

class AuditLogRepository {
  constructor(db) {
    this.db = db;
  }

  append(log) {
    this.db.prepare(`
      INSERT INTO audit_logs (
        log_id, vulnerability_id, actor_id, action,
        attribute_modified, old_value, new_value, timestamp, ip_address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      log.log_id,
      log.vulnerability_id || null,
      log.actor_id,
      log.action,
      log.attribute_modified,
      log.old_value !== undefined && log.old_value !== null ? String(log.old_value) : null,
      log.new_value !== undefined && log.new_value !== null ? String(log.new_value) : null,
      log.timestamp,
      log.ip_address || '127.0.0.1'
    );
    return this.findById(log.log_id);
  }

  findById(logId) {
    return this.db.prepare(`
      SELECT
        al.*,
        u.username AS actor_username, u.full_name AS actor_name,
        r.role_name AS actor_role,
        v.cve_id
      FROM audit_logs al
      JOIN users u ON al.actor_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN vulnerabilities v ON al.vulnerability_id = v.vulnerability_id
      WHERE al.log_id = ?
    `).get(logId) || null;
  }

  findFiltered(filters = {}) {
    const conditions = [];
    const params = [];

    if (filters.action) {
      conditions.push('al.action = ?');
      params.push(filters.action.toUpperCase());
    }
    if (filters.actorId) {
      conditions.push('al.actor_id = ?');
      params.push(filters.actorId);
    }
    if (filters.vulnerabilityId) {
      conditions.push('al.vulnerability_id = ?');
      params.push(filters.vulnerabilityId);
    }
    if (filters.search) {
      const q = `%${filters.search.trim()}%`;
      conditions.push('(al.action LIKE ? OR al.attribute_modified LIKE ? OR COALESCE(al.new_value, \'\') LIKE ? OR u.username LIKE ? OR COALESCE(v.cve_id, \'\') LIKE ?)');
      params.push(q, q, q, q, q);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return this.db.prepare(`
      SELECT
        al.*,
        u.username AS actor_username, u.full_name AS actor_name,
        r.role_name AS actor_role,
        v.cve_id
      FROM audit_logs al
      JOIN users u ON al.actor_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN vulnerabilities v ON al.vulnerability_id = v.vulnerability_id
      ${whereClause}
      ORDER BY al.timestamp DESC
      LIMIT 500
    `).all(...params);
  }

  // Strictly append-only: no update() or delete() methods exist.
  // Database triggers trg_audit_logs_no_update and trg_audit_logs_no_delete
  // also abort any raw SQL mutation attempt (REQ-SYS-602).
}

module.exports = AuditLogRepository;
