'use strict';

const SCANNER_API_TOKEN = process.env.SECOPS_SCANNER_TOKEN || 'secops-scanner-token-2026';

function extractClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

function createAuthMiddleware({ authService, userRepo }) {
  function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({
        error: 'Authentication required. Provide a valid Bearer JWT token.',
        code: 'AUTH_REQUIRED'
      });
    }
    const user = authService.verifyToken(token);
    if (!user) {
      return res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code: 'INVALID_TOKEN'
      });
    }
    req.user = user;
    req.clientIp = extractClientIp(req);
    return next();
  }

  // REQ-SYS-201 / UC-02: Token-authenticated scanner API endpoint
  function requireScannerOrAdminAuth(req, res, next) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({
        error: 'Scanner API Bearer token is required.',
        code: 'SCANNER_AUTH_REQUIRED'
      });
    }

    req.clientIp = extractClientIp(req);

    if (token === SCANNER_API_TOKEN) {
      const scannerUser = userRepo.findByUsername('scanner.api');
      if (!scannerUser) {
        return res.status(500).json({ error: 'Scanner service account not provisioned.' });
      }
      req.user = scannerUser;
      return next();
    }

    // Also allow authenticated Security Analyst or System Administrator with valid JWT
    const jwtUser = authService.verifyToken(token);
    if (jwtUser && ['Security Analyst', 'System Administrator', 'Scanner Engine API'].includes(jwtUser.role_name)) {
      req.user = jwtUser;
      return next();
    }

    return res.status(401).json({
      error: 'Unauthorized: Invalid Scanner API Bearer token.',
      code: 'INVALID_SCANNER_TOKEN'
    });
  }

  function requireRoles(...allowedRoles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.', code: 'AUTH_REQUIRED' });
      }
      if (!allowedRoles.includes(req.user.role_name)) {
        return res.status(403).json({
          error: `Forbidden: Role "${req.user.role_name}" is not authorized for this action.`,
          code: 'FORBIDDEN_ROLE',
          allowedRoles
        });
      }
      return next();
    };
  }

  return {
    requireAuth,
    requireScannerOrAdminAuth,
    requireRoles,
    extractClientIp,
    SCANNER_API_TOKEN
  };
}

module.exports = {
  createAuthMiddleware,
  SCANNER_API_TOKEN
};
