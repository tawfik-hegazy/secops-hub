'use strict';

class UserRepository {
  constructor(db) {
    this.db = db;
  }

  findByUsername(username) {
    return this.db.prepare(`
      SELECT u.*, r.role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE LOWER(u.username) = LOWER(?)
    `).get(username) || null;
  }

  findByEmail(email) {
    return this.db.prepare(`
      SELECT u.*, r.role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE LOWER(u.email) = LOWER(?)
    `).get(email) || null;
  }

  findById(userId) {
    return this.db.prepare(`
      SELECT u.user_id, u.role_id, u.username, u.full_name, u.email, u.status, u.created_at,
             r.role_name, r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = ?
    `).get(userId) || null;
  }

  findByRoleName(roleName) {
    return this.db.prepare(`
      SELECT u.user_id, u.role_id, u.username, u.full_name, u.email, u.status, u.created_at,
             r.role_name
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      WHERE r.role_name = ? AND u.status = 'ACTIVE'
    `).all(roleName);
  }

  findAll() {
    return this.db.prepare(`
      SELECT u.user_id, u.role_id, u.username, u.full_name, u.email, u.status, u.created_at,
             r.role_name
      FROM users u
      JOIN roles r ON u.role_id = r.role_id
      ORDER BY r.role_name ASC, u.username ASC
    `).all();
  }

  findAllRoles() {
    return this.db.prepare('SELECT role_id, role_name, permissions FROM roles ORDER BY role_name ASC').all();
  }

  findRoleById(roleId) {
    return this.db.prepare('SELECT role_id, role_name, permissions FROM roles WHERE role_id = ?').get(roleId) || null;
  }

  createUser(user) {
    this.db.prepare(`
      INSERT INTO users (user_id, role_id, username, full_name, email, password_hash, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      user.user_id,
      user.role_id,
      user.username,
      user.full_name,
      user.email,
      user.password_hash,
      user.status || 'ACTIVE',
      user.created_at
    );
    return this.findById(user.user_id);
  }

  updateUserRoleAndStatus(userId, { roleId, status }) {
    const sets = [];
    const params = [];
    if (roleId) {
      sets.push('role_id = ?');
      params.push(roleId);
    }
    if (status) {
      sets.push('status = ?');
      params.push(status);
    }
    if (sets.length === 0) return this.findById(userId);
    params.push(userId);
    this.db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE user_id = ?`).run(...params);
    return this.findById(userId);
  }
}

module.exports = UserRepository;
