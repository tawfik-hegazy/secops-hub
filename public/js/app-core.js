'use strict';

(function (global) {
  const TOKEN_KEY = 'secops_jwt_token';
  const USER_KEY = 'secops_current_user';

  const SecOps = {
    currentUser: null,
    personas: [],

    esc(value) {
      if (value === null || value === undefined) return '';
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    getToken() {
      return localStorage.getItem(TOKEN_KEY) || '';
    },

    setSession(token, user) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      this.currentUser = user;
    },

    async api(url, options = {}) {
      const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
      if (!headers.Authorization && this.getToken()) {
        headers.Authorization = `Bearer ${this.getToken()}`;
      }
      const res = await fetch(url, { ...options, headers });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : await res.text();
      if (!res.ok) {
        const err = new Error(data?.error || `Request failed with HTTP ${res.status}`);
        err.status = res.status;
        err.code = data?.code || 'HTTP_ERROR';
        err.data = data;
        throw err;
      }
      return data;
    },

    async ensureAuthenticated(defaultPersona = 'sarah.analyst') {
      // Load personas list
      const pRes = await fetch('/api/v1/auth/personas');
      if (pRes.ok) {
        const pData = await pRes.json();
        this.personas = pData.personas || [];
      }

      if (this.getToken()) {
        try {
          const me = await this.api('/api/v1/auth/me');
          this.currentUser = me.user;
          return this.currentUser;
        } catch {
          localStorage.removeItem(TOKEN_KEY);
        }
      }

      const session = await this.api('/api/v1/auth/switch-persona', {
        method: 'POST',
        body: JSON.stringify({ username: defaultPersona })
      });
      this.setSession(session.token, session.user);
      return session.user;
    },

    async switchPersona(username) {
      const session = await this.api('/api/v1/auth/switch-persona', {
        method: 'POST',
        body: JSON.stringify({ username })
      });
      this.setSession(session.token, session.user);
      this.toast(`Active session switched to ${session.user.full_name} (${session.user.role_name})`, 'info');
      window.dispatchEvent(new CustomEvent('secops:persona-changed', { detail: session.user }));
      return session.user;
    },

    renderNavbar(activePage) {
      const navItems = [
        { key: 'dashboard', href: '/dashboard.html', icon: 'bi-speedometer2', label: 'Executive Dashboard' },
        { key: 'workspace', href: '/index.html', icon: 'bi-shield-exclamation', label: 'Ticket Workspace' },
        { key: 'ingestion', href: '/ingestion.html', icon: 'bi-cloud-upload', label: 'Scanner Ingestion' },
        { key: 'alerts', href: '/alerts.html', icon: 'bi-bell', label: 'SLA & Alerts' },
        { key: 'audit', href: '/audit-logs.html', icon: 'bi-journal-text', label: 'Audit Logs' },
        { key: 'admin', href: '/admin.html', icon: 'bi-people', label: 'Users & RBAC' }
      ];

      const personaOptions = this.personas
        .filter((p) => p.role_name !== 'Scanner Engine API')
        .map((p) => {
          const selected = this.currentUser && this.currentUser.username === p.username ? 'selected' : '';
          return `<option value="${this.esc(p.username)}" ${selected}>${this.esc(p.role_name)} — ${this.esc(p.username)}</option>`;
        })
        .join('');

      const navHtml = `
        <nav class="navbar navbar-expand-lg navbar-dark secops-navbar sticky-top">
          <div class="container-fluid px-3 px-lg-4">
            <a class="navbar-brand d-flex align-items-center" href="/dashboard.html">
              <span class="secops-brand-mark"><i class="bi bi-shield-check"></i></span>
              <span>SecOps Hub</span>
            </a>
            <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#secopsMainNav" aria-controls="secopsMainNav" aria-expanded="false" aria-label="Toggle navigation">
              <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="secopsMainNav">
              <ul class="navbar-nav me-auto mb-2 mb-lg-0 gap-1 mt-2 mt-lg-0">
                ${navItems
                  .map(
                    (item) => `
                  <li class="nav-item">
                    <a class="nav-link ${activePage === item.key ? 'active' : ''}" href="${item.href}">
                      <i class="bi ${item.icon} me-1"></i>${item.label}
                    </a>
                  </li>`
                  )
                  .join('')}
              </ul>
              <div class="d-flex flex-column flex-lg-row align-items-stretch align-items-lg-center gap-2 py-2 py-lg-0">
                <div class="d-flex align-items-center gap-2">
                  <label for="globalPersonaSelect" class="text-white-50 small text-nowrap mb-0">Active Role:</label>
                  <select id="globalPersonaSelect" class="form-select form-select-sm persona-select" aria-label="Switch active user role">
                    ${personaOptions}
                  </select>
                </div>
                <button type="button" class="btn btn-outline-light btn-sm text-nowrap" data-bs-toggle="modal" data-bs-target="#loginModal">
                  <i class="bi bi-key me-1"></i>Sign In
                </button>
              </div>
            </div>
          </div>
        </nav>

        <!-- Real Credential Login Modal (bcrypt + JWT) -->
        <div class="modal fade" id="loginModal" tabindex="-1" aria-labelledby="loginModalLabel" aria-hidden="true">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title" id="loginModalLabel">Sign in to SecOps Hub</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
              </div>
              <form id="realLoginForm" novalidate>
                <div class="modal-body">
                  <div id="loginErrorAlert" class="alert alert-danger d-none py-2 small"></div>
                  <div class="mb-3">
                    <label for="loginUsername" class="form-label">Username</label>
                    <input type="text" class="form-control" id="loginUsername" value="sarah.analyst" required>
                  </div>
                  <div class="mb-3">
                    <label for="loginPassword" class="form-label">Password</label>
                    <input type="password" class="form-control" id="loginPassword" value="SecOps@2026!" required>
                    <div class="form-text">Demo seeded accounts use password <code>SecOps@2026!</code> (bcrypt cost 12).</div>
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                  <button type="submit" class="btn btn-primary">Authenticate</button>
                </div>
              </form>
            </div>
          </div>
        </div>
        <div id="secopsToastContainer" class="toast-container"></div>
      `;

      const host = document.getElementById('secopsNavHost');
      if (host) {
        host.innerHTML = navHtml;
      }

      const select = document.getElementById('globalPersonaSelect');
      if (select) {
        select.addEventListener('change', async (e) => {
          try {
            await this.switchPersona(e.target.value);
          } catch (err) {
            this.toast(err.message, 'danger');
          }
        });
      }

      const loginForm = document.getElementById('realLoginForm');
      if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const errBox = document.getElementById('loginErrorAlert');
          errBox.classList.add('d-none');
          try {
            const username = document.getElementById('loginUsername').value.trim();
            const password = document.getElementById('loginPassword').value;
            const session = await this.api('/api/v1/auth/login', {
              method: 'POST',
              body: JSON.stringify({ username, password })
            });
            this.setSession(session.token, session.user);
            if (select) select.value = session.user.username;
            const modalEl = document.getElementById('loginModal');
            bootstrap.Modal.getInstance(modalEl)?.hide();
            this.toast(`Authenticated as ${session.user.full_name} (${session.user.role_name})`, 'success');
            window.dispatchEvent(new CustomEvent('secops:persona-changed', { detail: session.user }));
          } catch (err) {
            errBox.textContent = err.message;
            errBox.classList.remove('d-none');
          }
        });
      }
    },

    toast(message, variant = 'primary') {
      const container = document.getElementById('secopsToastContainer');
      if (!container) return;
      const bgMap = {
        success: 'text-bg-success',
        danger: 'text-bg-danger',
        warning: 'text-bg-warning',
        info: 'text-bg-dark',
        primary: 'text-bg-primary'
      };
      const el = document.createElement('div');
      el.className = `toast align-items-center border-0 ${bgMap[variant] || 'text-bg-dark'} mb-2`;
      el.setAttribute('role', 'status');
      el.innerHTML = `
        <div class="d-flex">
          <div class="toast-body small">${this.esc(message)}</div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
      `;
      container.appendChild(el);
      const t = new bootstrap.Toast(el, { delay: 4000 });
      el.addEventListener('hidden.bs.toast', () => el.remove());
      t.show();
    },

    severityBadge(severity) {
      const s = String(severity || 'LOW').toUpperCase();
      return `<span class="badge-sev badge-sev-${this.esc(s)}">${this.esc(s)}</span>`;
    },

    statusBadge(status) {
      const s = String(status || 'OPEN').toUpperCase();
      const label = s.replace(/_/g, ' ');
      return `<span class="badge-status badge-status-${this.esc(s)}">${this.esc(label)}</span>`;
    },

    slaBadge(ticket) {
      if (ticket.status === 'CLOSED') {
        return `<span class="sla-pill sla-ok">Closed ${this.formatDate(ticket.closed_at || ticket.updated_at)}</span>`;
      }
      const hours = (new Date(ticket.target_remediation_date).getTime() - Date.now()) / (3600 * 1000);
      if (hours < 0) {
        return `<span class="sla-pill sla-overdue">Overdue ${Math.ceil(Math.abs(hours))}h</span>`;
      }
      if (hours <= 48) {
        return `<span class="sla-pill sla-warn">Due in ${Math.max(1, Math.round(hours))}h</span>`;
      }
      const days = Math.ceil(hours / 24);
      return `<span class="sla-pill sla-ok">${days}d remaining</span>`;
    },

    formatDate(iso) {
      if (!iso) return '—';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '—';
      return d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
    },

    computeCvssPreview(scoreStr) {
      const score = Number(scoreStr);
      if (scoreStr === '' || scoreStr === null || scoreStr === undefined || Number.isNaN(score) || score < 0.0 || score > 10.0) {
        return { valid: false, error: 'CVSS must be between 0.0 and 10.0' };
      }
      if (score >= 9.0) return { valid: true, severity: 'CRITICAL', slaDays: 7 };
      if (score >= 7.0) return { valid: true, severity: 'HIGH', slaDays: 14 };
      if (score >= 4.0) return { valid: true, severity: 'MEDIUM', slaDays: 30 };
      return { valid: true, severity: 'LOW', slaDays: 90 };
    },

    async downloadWithAuth(url, filename) {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${this.getToken()}` }
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Export failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    }
  };

  global.SecOps = SecOps;
})(window);
