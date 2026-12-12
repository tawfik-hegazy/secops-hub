'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { getDb } = require('./db/database');
const { seedDatabase } = require('./db/seed');

const VulnerabilityRepository = require('./repositories/vulnerabilityRepository');
const AuditLogRepository = require('./repositories/auditLogRepository');
const CommentRepository = require('./repositories/commentRepository');
const NotificationRepository = require('./repositories/notificationRepository');
const AssetRepository = require('./repositories/assetRepository');
const UserRepository = require('./repositories/userRepository');

const { StandardCvssSlaStrategy, AppError } = require('./patterns/slaStrategy');
const { TicketEventPublisher, AuditLogObserver, NotificationObserver } = require('./patterns/ticketObserver');

const VulnerabilityService = require('./services/vulnerabilityService');
const LifecycleService = require('./services/lifecycleService');
const AlertingService = require('./services/alertingService');
const ReportingService = require('./services/reportingService');
const AuthService = require('./services/authService');

const { createAuthMiddleware } = require('./middleware/authMiddleware');

const VulnerabilityController = require('./controllers/vulnerabilityController');
const DashboardAuditController = require('./controllers/dashboardAuditController');
const AdminAuthController = require('./controllers/adminAuthController');

function createApp({ dbPath } = {}) {
  const db = getDb(dbPath);
  seedDatabase(db);

  // Repositories
  const vulnRepo = new VulnerabilityRepository(db);
  const auditRepo = new AuditLogRepository(db);
  const commentRepo = new CommentRepository(db);
  const notificationRepo = new NotificationRepository(db);
  const assetRepo = new AssetRepository(db);
  const userRepo = new UserRepository(db);

  // Strategy + Observer Pattern Wiring
  const slaStrategy = new StandardCvssSlaStrategy();
  const eventPublisher = new TicketEventPublisher();
  eventPublisher.subscribe(new AuditLogObserver(auditRepo));
  eventPublisher.subscribe(new NotificationObserver(notificationRepo, userRepo));

  // Domain Services (5 Core Modules + Auth/RBAC)
  const vulnService = new VulnerabilityService({ vulnRepo, assetRepo, slaStrategy, eventPublisher });
  const lifecycleService = new LifecycleService({ vulnRepo, commentRepo, userRepo, eventPublisher });
  const alertingService = new AlertingService({ vulnRepo, notificationRepo, userRepo, eventPublisher });
  const reportingService = new ReportingService({ vulnRepo, auditRepo, assetRepo });
  const authService = new AuthService({ userRepo, eventPublisher });

  // Middleware & Controllers
  const { requireAuth, requireScannerOrAdminAuth, requireRoles } = createAuthMiddleware({ authService, userRepo });
  const vulnController = new VulnerabilityController({ vulnService, lifecycleService, vulnRepo, commentRepo, assetRepo });
  const dashAuditController = new DashboardAuditController({ reportingService, alertingService, auditRepo, notificationRepo, db });
  const adminAuthController = new AdminAuthController({ authService, userRepo });

  const app = express();
  app.set('trust proxy', 1);

  // Security middleware (Helmet + CSP tuned for local Bootstrap 5)
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        fontSrc: ["'self'", 'data:'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        upgradeInsecureRequests: null
      }
    },
    hsts: false
  }));

  app.use(express.json({ limit: '4mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false
  });
  app.use('/api/', apiLimiter);

  // Serve local Bootstrap 5 & Bootstrap Icons (100% offline-ready)
  const nodeModulesDir = path.join(__dirname, '..', 'node_modules');
  app.use('/vendor/bootstrap', express.static(path.join(nodeModulesDir, 'bootstrap', 'dist')));
  app.use('/vendor/bootstrap-icons', express.static(path.join(nodeModulesDir, 'bootstrap-icons', 'font')));

  // Serve Responsive HTML5 + Bootstrap 5 Views
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  // Health Check
  app.get('/api/v1/health', (req, res) => {
    res.json({ status: 'ok', platform: 'SecOps Hub v2.0', timestamp: new Date().toISOString() });
  });

  // Auth & Demo Persona Routes
  app.post('/api/v1/auth/login', adminAuthController.login);
  app.post('/api/v1/auth/switch-persona', adminAuthController.switchPersona);
  app.get('/api/v1/auth/personas', adminAuthController.listPersonas);
  app.get('/api/v1/auth/me', requireAuth, adminAuthController.me);

  // Asset Ownership Catalog
  app.get('/api/v1/assets', requireAuth, vulnController.listAssets);

  // Module 1 & 2: Vulnerability Logging, SLA & Scanner Ingestion / Deduplication
  app.get('/api/v1/vulnerabilities', requireAuth, vulnController.listVulnerabilities);
  app.post(
    '/api/v1/vulnerabilities',
    requireAuth,
    requireRoles('Security Analyst', 'System Administrator'),
    vulnController.createVulnerability
  );
  app.post(
    '/api/v1/vulnerabilities/ingest',
    requireScannerOrAdminAuth,
    vulnController.ingestScannerBatch
  );
  app.get('/api/v1/vulnerabilities/:id', requireAuth, vulnController.getVulnerabilityDetail);

  // Module 3: Ticket Lifecycle & Verification
  app.patch('/api/v1/vulnerabilities/:id/status', requireAuth, vulnController.transitionTicketStatus);
  app.post('/api/v1/vulnerabilities/:id/comments', requireAuth, vulnController.addComment);
  app.patch('/api/v1/vulnerabilities/:id/owner', requireAuth, vulnController.reassignOwner);

  // Module 4: Alerting & SLA Escalation Engine
  app.get('/api/v1/notifications', requireAuth, dashAuditController.listNotifications);
  app.post(
    '/api/v1/alerts/run-sla-check',
    requireAuth,
    requireRoles('Security Analyst', 'CISO', 'System Administrator'),
    dashAuditController.runSlaEscalationCheck
  );

  // Module 5: Executive Risk Dashboard, Reports & Immutable Audit Logs
  app.get('/api/v1/dashboard/summary', requireAuth, dashAuditController.getExecutiveSummary);
  app.get(
    '/api/v1/reports/export.csv',
    requireAuth,
    requireRoles('Security Analyst', 'CISO', 'System Administrator', 'Compliance Auditor'),
    dashAuditController.exportComplianceReport
  );
  app.get(
    '/api/v1/audit-logs',
    requireAuth,
    requireRoles('Security Analyst', 'CISO', 'System Administrator', 'Compliance Auditor'),
    dashAuditController.getAuditLogs
  );
  app.get(
    '/api/v1/audit-logs/export.csv',
    requireAuth,
    requireRoles('CISO', 'System Administrator', 'Compliance Auditor'),
    dashAuditController.exportAuditLogsCsv
  );
  // REQ-SYS-602 / TC-13: Explicitly reject PUT, PATCH, DELETE on audit logs for ALL roles
  app.put('/api/v1/audit-logs/:id', requireAuth, dashAuditController.rejectAuditLogMutation);
  app.patch('/api/v1/audit-logs/:id', requireAuth, dashAuditController.rejectAuditLogMutation);
  app.delete('/api/v1/audit-logs/:id', requireAuth, dashAuditController.rejectAuditLogMutation);

  // UC-07: Admin Users & RBAC Management
  app.get('/api/v1/admin/users', requireAuth, adminAuthController.listUsersAndRoles);
  app.post(
    '/api/v1/admin/users',
    requireAuth,
    requireRoles('System Administrator'),
    adminAuthController.createUser
  );
  app.patch(
    '/api/v1/admin/users/:id',
    requireAuth,
    requireRoles('System Administrator'),
    adminAuthController.updateUser
  );

  // Default route -> Executive Dashboard
  app.get('/', (req, res) => {
    res.redirect(302, '/dashboard.html');
  });

  // Centralized Error Handler
  app.use((err, req, res, next) => {
    if (err instanceof AppError) {
      return res.status(err.statusCode).json({ error: err.message, code: err.code });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON request body.', code: 'INVALID_JSON' });
    }
    console.error('[SecOps Hub API Error]', err);
    return res.status(500).json({ error: 'Internal server error', code: 'INTERNAL_ERROR' });
  });

  return { app, db };
}

module.exports = { createApp };
