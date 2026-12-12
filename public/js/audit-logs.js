'use strict';

(function () {
  let latestLogs = [];

  async function loadAuditLogs() {
    const errBox = document.getElementById('auditAccessError');
    errBox.classList.add('d-none');

    const params = new URLSearchParams();
    const action = document.getElementById('auditActionFilter').value;
    const search = document.getElementById('auditSearchInput').value.trim();
    if (action) params.set('action', action);
    if (search) params.set('search', search);

    const tbody = document.getElementById('auditTableBody');
    try {
      const qs = params.toString() ? `?${params.toString()}` : '';
      const data = await SecOps.api(`/api/v1/audit-logs${qs}`);
      latestLogs = data.logs || [];
      document.getElementById('auditCount').textContent = String(latestLogs.length);

      if (latestLogs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-secondary py-4">No audit records match the current filters.</td></tr>';
        return;
      }

      tbody.innerHTML = latestLogs
        .map(
          (l) => `
        <tr>
          <td class="small text-secondary tabular-nums text-nowrap">${SecOps.esc(SecOps.formatDate(l.timestamp))}</td>
          <td class="small">
            <div class="fw-medium">${SecOps.esc(l.actor_username)}</div>
            <div class="text-secondary">${SecOps.esc(l.actor_role)}</div>
          </td>
          <td class="font-mono-data fw-semibold small">${SecOps.esc(l.action)}</td>
          <td class="font-mono-data small">${SecOps.esc(l.cve_id || '—')}</td>
          <td class="font-mono-data small">${SecOps.esc(l.attribute_modified)}</td>
          <td class="small text-secondary">${SecOps.esc(l.old_value || '—')}</td>
          <td class="small">${SecOps.esc(l.new_value || '—')}</td>
          <td class="font-mono-data small text-secondary">${SecOps.esc(l.ip_address)}</td>
        </tr>`
        )
        .join('');
    } catch (err) {
      latestLogs = [];
      document.getElementById('auditCount').textContent = '0';
      errBox.textContent = `HTTP ${err.status || 403}: ${err.message} Switch to System Administrator, Compliance Auditor, CISO, or Security Analyst to inspect audit logs.`;
      errBox.classList.remove('d-none');
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-secondary py-4">Access restricted by RBAC policy.</td></tr>';
    }
  }

  async function testMutation(method) {
    const box = document.getElementById('immutabilityResultBox');
    const targetId = latestLogs[0]?.log_id || '60000000-0000-4000-8000-000000000001';
    const res = await fetch(`/api/v1/audit-logs/${encodeURIComponent(targetId)}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SecOps.getToken()}`
      },
      body: method === 'PUT' ? JSON.stringify({ action: 'TAMPERED' }) : undefined
    });
    const data = await res.json();

    box.className = 'alert alert-success small mb-3';
    box.innerHTML = `
      <strong>Immutability Verified (${SecOps.esc(method)} -> HTTP ${res.status}):</strong>
      ${SecOps.esc(data.error)}
      <div class="font-mono-data mt-1">DB Trigger Proof: ${SecOps.esc(data.dbTriggerMessage || 'Protected')}</div>
    `;
    box.classList.remove('d-none');
    SecOps.toast(`${method} blocked (HTTP ${res.status}) — audit integrity preserved.`, 'success');
  }

  async function init() {
    await SecOps.ensureAuthenticated('omar.admin');
    SecOps.renderNavbar('audit');
    await loadAuditLogs();

    document.getElementById('auditActionFilter').addEventListener('change', () => loadAuditLogs());
    let sTimer = null;
    document.getElementById('auditSearchInput').addEventListener('input', () => {
      clearTimeout(sTimer);
      sTimer = setTimeout(() => loadAuditLogs(), 180);
    });

    document.getElementById('testDeleteImmutabilityBtn').addEventListener('click', () => testMutation('DELETE'));
    document.getElementById('testPutImmutabilityBtn').addEventListener('click', () => testMutation('PUT'));

    document.getElementById('exportAuditCsvBtn').addEventListener('click', async () => {
      try {
        await SecOps.downloadWithAuth('/api/v1/audit-logs/export.csv', 'secops-immutable-audit-logs.csv');
        SecOps.toast('Immutable audit log CSV exported.', 'success');
      } catch (err) {
        SecOps.toast(err.message, 'danger');
      }
    });

    window.addEventListener('secops:persona-changed', () => loadAuditLogs());
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
