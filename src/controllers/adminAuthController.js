'use strict';

class AdminAuthController {
  constructor({ authService, userRepo }) {
    this.authService = authService;
    this.userRepo = userRepo;
  }

  login = (req, res, next) => {
    try {
      const session = this.authService.login(req.body, req.socket?.remoteAddress || '127.0.0.1');
      res.json(session);
    } catch (err) {
      next(err);
    }
  };

  switchPersona = (req, res, next) => {
    try {
      const session = this.authService.switchDemoPersona(req.body.username, req.socket?.remoteAddress || '127.0.0.1');
      res.json(session);
    } catch (err) {
      next(err);
    }
  };

  me = (req, res) => {
    res.json({ user: req.user });
  };

  listPersonas = (req, res) => {
    const users = this.userRepo.findAll();
    res.json({
      personas: users.map((u) => ({
        user_id: u.user_id,
        username: u.username,
        full_name: u.full_name,
        email: u.email,
        role_name: u.role_name,
        status: u.status
      }))
    });
  };

  listUsersAndRoles = (req, res, next) => {
    try {
      res.json({
        users: this.userRepo.findAll(),
        roles: this.userRepo.findAllRoles()
      });
    } catch (err) {
      next(err);
    }
  };

  createUser = (req, res, next) => {
    try {
      const created = this.authService.createUser(req.body, req.user, req.clientIp);
      res.status(201).json({ user: created });
    } catch (err) {
      next(err);
    }
  };

  updateUser = (req, res, next) => {
    try {
      const updated = this.authService.updateUserRoleOrStatus(
        req.params.id,
        {
          roleId: req.body.role_id || req.body.roleId,
          status: req.body.status
        },
        req.user,
        req.clientIp
      );
      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  };
}

module.exports = AdminAuthController;
