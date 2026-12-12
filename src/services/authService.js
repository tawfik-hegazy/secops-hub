'use strict';

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { AppError } = require('../patterns/slaStrategy');

const JWT_SECRET = process.env.SECOPS_JWT_SECRET || 'secops-hub-enterprise-jwt-secret-2026';
const JWT_EXPIRES_IN = '8h';
const BCRYPT_ROUNDS = 12;

class AuthService {
  constructor({ userRepo, eventPublisher }) {
    this.userRepo = userRepo;
    this.eventPublisher = eventPublisher;
  }

  login({ username, password }, ipAddress) {
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');
    if (!cleanUser || !cleanPass) {
      throw new AppError(400, 'Username and password are required', 'MISSING_CREDENTIALS');
    }

    const user = this.userRepo.findByUsername(cleanUser);
    if (!user) {
      throw new AppError(401, 'Invalid username or password', 'INVALID_CREDENTIALS');
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, `Account is ${user.status}. Contact System Administrator.`, 'ACCOUNT_INACTIVE');
    }

    const ok = bcrypt.compareSync(cleanPass, user.password_hash);
    if (!ok) {
      throw new AppError(401, 'Invalid username or password', 'INVALID_CREDENTIALS');
    }

    return this._issueSession(user, 'AUTH_LOGIN', ipAddress);
  }

  /**
   * Persona switcher for demo & QA verification (UC-01..UC-08 / TC-01..TC-14).
   * Issues a genuine signed JWT for the chosen seeded actor and logs an audit event.
   */
  switchDemoPersona(username, ipAddress) {
    const user = this.userRepo.findByUsername(username);
    if (!user) {
      throw new AppError(404, `User "${username}" not found`, 'USER_NOT_FOUND');
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, `User "${username}" is ${user.status}`, 'ACCOUNT_INACTIVE');
    }
    return this._issueSession(user, 'AUTH_SESSION_SWITCH', ipAddress);
  }

  _issueSession(user, action, ipAddress) {
    const payload = {
      sub: user.user_id,
      username: user.username,
      role: user.role_name
    };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const nowIso = new Date().toISOString();

    this.eventPublisher.notify({
      type: action,
      vulnerabilityId: null,
      actorId: user.user_id,
      actorUsername: user.username,
      ipAddress,
      timestamp: nowIso,
      audit: {
        action,
        attributeModified: 'session',
        oldValue: null,
        newValue: `${user.username} (${user.role_name})`
      }
    });

    return {
      token,
      user: {
        user_id: user.user_id,
        username: user.username,
        full_name: user.full_name,
        email: user.email,
        role_id: user.role_id,
        role_name: user.role_name,
        status: user.status,
        permissions: typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions
      }
    };
  }

  verifyToken(token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = this.userRepo.findById(decoded.sub);
      if (!user || user.status !== 'ACTIVE') return null;
      return {
        ...user,
        permissions: typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions
      };
    } catch {
      return null;
    }
  }

  // UC-07: Manage Users & RBAC (System Administrator)
  createUser(dto, actor, ipAddress) {
    const username = String(dto.username || '').trim();
    const fullName = String(dto.full_name || dto.fullName || username).trim();
    const email = String(dto.email || '').trim().toLowerCase();
    const password = String(dto.password || '');
    const roleId = dto.role_id || dto.roleId;

    if (!username || !email || !password || !roleId) {
      throw new AppError(400, 'Username, email, password, and role are required', 'MISSING_FIELDS');
    }
    if (password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters long', 'WEAK_PASSWORD');
    }
    if (this.userRepo.findByUsername(username)) {
      throw new AppError(409, `Username "${username}" already exists`, 'DUPLICATE_USERNAME');
    }
    if (this.userRepo.findByEmail(email)) {
      throw new AppError(409, `Email "${email}" already exists`, 'DUPLICATE_EMAIL');
    }
    const role = this.userRepo.findRoleById(roleId);
    if (!role) {
      throw new AppError(400, 'Selected role does not exist', 'INVALID_ROLE');
    }

    const nowIso = new Date().toISOString();
    const created = this.userRepo.createUser({
      user_id: crypto.randomUUID(),
      role_id: roleId,
      username,
      full_name: fullName,
      email,
      password_hash: bcrypt.hashSync(password, BCRYPT_ROUNDS),
      status: 'ACTIVE',
      created_at: nowIso
    });

    this.eventPublisher.notify({
      type: 'RBAC_USER_CREATED',
      vulnerabilityId: null,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      audit: {
        action: 'RBAC_USER_CREATED',
        attributeModified: 'users',
        oldValue: null,
        newValue: `${created.username} (${role.role_name})`
      }
    });

    return created;
  }

  updateUserRoleOrStatus(targetUserId, { roleId, status }, actor, ipAddress) {
    const existing = this.userRepo.findById(targetUserId);
    if (!existing) throw new AppError(404, 'User not found', 'USER_NOT_FOUND');

    let newRoleName = existing.role_name;
    if (roleId) {
      const role = this.userRepo.findRoleById(roleId);
      if (!role) throw new AppError(400, 'Invalid role ID', 'INVALID_ROLE');
      newRoleName = role.role_name;
    }

    if (status && !['ACTIVE', 'INACTIVE', 'LOCKED'].includes(status)) {
      throw new AppError(400, 'Invalid user status', 'INVALID_STATUS');
    }

    const updated = this.userRepo.updateUserRoleAndStatus(targetUserId, { roleId, status });
    const nowIso = new Date().toISOString();

    this.eventPublisher.notify({
      type: 'RBAC_UPDATED',
      vulnerabilityId: null,
      actorId: actor.user_id,
      actorUsername: actor.username,
      ipAddress,
      timestamp: nowIso,
      audit: {
        action: 'RBAC_UPDATED',
        attributeModified: 'role_status',
        oldValue: `${existing.username}: ${existing.role_name} / ${existing.status}`,
        newValue: `${updated.username}: ${newRoleName} / ${updated.status}`
      }
    });

    return updated;
  }
}

module.exports = AuthService;
