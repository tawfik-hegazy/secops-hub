'use strict';

(function () {
  function typeBadge(type) {
    const map = {
      SLA_BREACH_ESCALATION: 'text-bg-danger',
      UNASSIGNED_CRITICAL_24H: 'text-bg-danger',
      SLA_WARNING_48H: 'text-bg-warning',
      VERIFICATION_REJECTED_REOPEN: 'text-bg-warning',
      ASSIGNMENT_ALERT: 'text-bg-primary',
      VERIFICATION_REQUESTED: 'text-bg-info',
      TICKET_VERIFIED_CLOSED: 'text-bg-success'
    };
    return `<span class="badge ${map[type] || 'text-bg-secondary'}">${SecOps.esc(type.replace(/_/g, ' '))}</span>`;
  }

  async function loadNotifications() {
    const type = document.getElementById('notifTypeFilter').value;
    const qs = type ? `?messageType=${encodeURIComponent(type)}` : '';
    const data = await SecOps.api(`/api/v1/notifications${qs}`);
    const list = data.notifications || [];
    document.getElementById('notifCount').textContent = String(list.length);

    const tbody = document.getElementById('notificationsTableBody');
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-secondary py-4">No notifications match the selected filter.</td></tr>';
      return;
    }

    tbody.innerHTML = list
      .map(
        (n) => `
      <tr>
        <td class="small text-secondary tabular-nums text-nowrap">${SecOps.esc(SecOps.formatDate(n.sent_at))}</td>
        <td>${typeBadge(n.message_type)}</td>
        <td class="font-mono-data small">${SecOps.esc(n.channel)}</td>
        <td class="text-nowrap">
          <span class="font-mono-data fw-semibold me-1">${SecOps.esc(n.cve_id)}</span>
          ${SecOps.severityBadge(n.severity)}
        </td>
        <td class="small">
          <div class="fw-medium">${SecOps.esc(n.recipient_name)}</div>
          <div class="text-secondary">${SecOps.esc(n.recipient_role)}</div>
        </td>
        <td class="small">${SecOps.esc(n.payload_summary)}</td>
        <td><span class="badge text-bg-success">${SecOps.esc(n.delivery_status)}</span></td>
      </tr>`
      )
      .join('');
  }

  async function runSlaCheck() {
    const summaryBox = document.getElementById('slaCheckSummary');
    summaryBox.classList.add('d-none');
    try {
      const res = await SecOps.api('/api/v1/alerts/run-sla-check', {
        method: 'POST',
        body: JSON.stringify({ forceDispatch: true })
      });
      const warnings = (res.alerts || []).filter((a) => a.message_type === 'SLA_WARNING_48H').length;
      const breaches = (res.alerts || []).filter((a) => a.message_type === 'SLA_BREACH_ESCALATION').length;
      summaryBox.className = 'alert alert-success small mb-3';
      summaryBox.innerHTML = `<strong>SLA Check Complete:</strong> Evaluated ${res.evaluatedTickets} active tickets · Generated <strong>${warnings}</strong> 48-hour warning alert(s) and <strong>${breaches}</strong> CISO breach escalation alert(s).`;
      summaryBox.classList.remove('d-none');
      SecOps.toast(`Generated ${res.generatedCount} SLA alert(s).`, 'success');
      await loadNotifications();
    } catch (err) {
      summaryBox.className = 'alert alert-danger small mb-3';
      summaryBox.textContent = `HTTP ${err.status || 403}: ${err.message}`;
      summaryBox.classList.remove('d-none');
      SecOps.toast(err.message, 'danger');
    }
  }

  async function init() {
    await SecOps.ensureAuthenticated('sarah.analyst');
    SecOps.renderNavbar('alerts');
    await loadNotifications();

    document.getElementById('notifTypeFilter').addEventListener('change', () => loadNotifications().catch((e) => SecOps.toast(e.message, 'danger')));
    document.getElementById('runSlaCheckBtn').addEventListener('click', runSlaCheck);
    window.addEventListener('secops:persona-changed', () => loadNotifications().catch(() => {}));
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
