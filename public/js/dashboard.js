'use strict';

(function () {
  function buildQueryParams() {
    const params = new URLSearchParams();
    const severity = document.getElementById('filterSeverity').value;
    const criticality = document.getElementById('filterCriticality').value;
    const status = document.getElementById('filterStatus').value;
    const ownerId = document.getElementById('filterOwner').value;
    const search = document.getElementById('filterSearch').value.trim();

    if (severity) params.set('severity', severity);
    if (criticality) params.set('criticality', criticality);
    if (status) params.set('status', status);
    if (ownerId) params.set('ownerId', ownerId);
    if (search) params.set('search', search);
    return params;
  }

  function renderSeverityChart(counts) {
    const canvas = document.getElementById('severityChartCanvas');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.floor(rect.width));
    const height = 190;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const series = [
      { key: 'CRITICAL', label: 'Critical (9.0–10.0)', color: '#b91c1c', value: counts.CRITICAL || 0 },
      { key: 'HIGH', label: 'High (7.0–8.9)', color: '#c2410c', value: counts.HIGH || 0 },
      { key: 'MEDIUM', label: 'Medium (4.0–6.9)', color: '#ca8a04', value: counts.MEDIUM || 0 },
      { key: 'LOW', label: 'Low (0.0–3.9)', color: '#047857', value: counts.LOW || 0 }
    ];

    const maxVal = Math.max(1, ...series.map((s) => s.value));
    const labelW = 138;
    const rightPad = 42;
    const barMaxW = Math.max(60, width - labelW - rightPad);
    const rowH = 38;
    const startY = 18;

    ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
    series.forEach((s, i) => {
      const y = startY + i * rowH;
      ctx.fillStyle = '#334155';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, 4, y + 12);

      // Track
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(labelW, y + 3, barMaxW, 18);

      // Bar
      const barW = Math.round((s.value / maxVal) * barMaxW);
      ctx.fillStyle = s.color;
      ctx.fillRect(labelW, y + 3, Math.max(s.value > 0 ? 6 : 0, barW), 18);

      // Value
      ctx.fillStyle = '#0f172a';
      ctx.fillText(String(s.value), labelW + barMaxW + 10, y + 12);
    });
  }

  function renderLifecycleBreakdown(statusCounts, total) {
    const container = document.getElementById('lifecycleBreakdownBody');
    const items = [
      { key: 'OPEN', label: 'Open', cls: 'bg-primary' },
      { key: 'IN_PROGRESS', label: 'In Progress', cls: 'bg-warning' },
      { key: 'PENDING_VERIFICATION', label: 'Pending Verification', cls: 'bg-info' },
      { key: 'RISK_ACCEPTED', label: 'Risk Accepted (90d)', cls: 'bg-secondary' },
      { key: 'CLOSED', label: 'Verified & Closed', cls: 'bg-success' }
    ];

    const denom = Math.max(1, total);
    container.innerHTML = items
      .map((item) => {
        const count = statusCounts[item.key] || 0;
        const pct = Math.round((count / denom) * 100);
        return `
          <div class="mb-2">
            <div class="d-flex justify-content-between small mb-1">
              <span class="fw-medium">${SecOps.esc(item.label)}</span>
              <span class="tabular-nums text-secondary">${count} (${pct}%)</span>
            </div>
            <div class="progress" style="height: 7px;">
              <div class="progress-bar ${item.cls}" role="progressbar" style="width: ${pct}%" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  async function loadDashboard() {
    const params = buildQueryParams();
    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await SecOps.api(`/api/v1/dashboard/summary${qs}`);
    const k = data.kpis;

    document.getElementById('kpiOpenCount').textContent = String(k.openVulnerabilities);
    document.getElementById('kpiOpenMeta').textContent = `${k.overdueCount} overdue · ${k.warning48hCount} due within 48h`;

    document.getElementById('kpiMttr').textContent = k.closedVulnerabilities > 0 ? `${k.mttrHours}h` : '0h';
    document.getElementById('kpiMttrMeta').textContent = `${k.mttrDays} days avg across ${k.closedVulnerabilities} closed ticket(s)`;

    document.getElementById('kpiExposure').textContent = `${k.exposureScore}/100`;
    document.getElementById('kpiExposureMeta').textContent = k.exposureScore >= 70 ? 'Elevated risk posture' : k.exposureScore >= 35 ? 'Moderate active exposure' : 'Controlled exposure';

    document.getElementById('kpiSlaRate').textContent = `${k.slaComplianceRate}%`;
    document.getElementById('kpiSlaMeta').textContent = `${k.totalTickets} matching vulnerability record(s)`;

    document.getElementById('queryLatencyBadge').textContent = `Query: ${data.queryTimeMs} ms (< 2000 ms SLA)`;
    document.getElementById('registerCount').textContent = String(data.tickets.length);

    renderSeverityChart(data.severityCounts);
    renderLifecycleBreakdown(data.statusCounts, data.tickets.length);

    const tbody = document.getElementById('dashboardTableBody');
    if (data.tickets.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center text-secondary py-4">No vulnerabilities match the selected filters. Clear filters to view all tickets.</td></tr>';
      return;
    }

    tbody.innerHTML = data.tickets
      .map(
        (t) => `
      <tr class="cursor-pointer" data-ticket-id="${SecOps.esc(t.vulnerability_id)}">
        <td class="font-mono-data fw-semibold text-nowrap">
          <a href="/index.html?ticket=${encodeURIComponent(t.vulnerability_id)}" class="text-decoration-none text-dark">${SecOps.esc(t.cve_id)}</a>
        </td>
        <td>
          <div class="fw-medium">${SecOps.esc(t.title)}</div>
          <div class="small text-secondary font-mono-data">${SecOps.esc(t.asset_name)} · ${SecOps.esc(t.asset_criticality.replace(/_/g, ' '))}</div>
        </td>
        <td class="tabular-nums fw-semibold">${Number(t.cvss_score).toFixed(1)}</td>
        <td>${SecOps.severityBadge(t.severity)}</td>
        <td>${SecOps.statusBadge(t.status)}</td>
        <td class="tabular-nums"><span class="badge text-bg-light border">${t.occurrence_count}x</span></td>
        <td class="small">${SecOps.esc(t.assigned_to_username || 'Unassigned')}</td>
        <td>${SecOps.slaBadge(t)}</td>
      </tr>`
      )
      .join('');
  }

  async function populateOwners() {
    const select = document.getElementById('filterOwner');
    const devs = SecOps.personas.filter((p) => p.role_name === 'IT Developer');
    select.innerHTML = '<option value="">All Owners</option>' + devs
      .map((d) => `<option value="${SecOps.esc(d.user_id)}">${SecOps.esc(d.full_name)} (${SecOps.esc(d.username)})</option>`)
      .join('');
  }

  async function init() {
    await SecOps.ensureAuthenticated('youssef.ciso');
    SecOps.renderNavbar('dashboard');
    await populateOwners();
    await loadDashboard();

    ['filterSeverity', 'filterCriticality', 'filterStatus', 'filterOwner'].forEach((id) => {
      document.getElementById(id).addEventListener('change', () => loadDashboard().catch((e) => SecOps.toast(e.message, 'danger')));
    });

    let searchTimer = null;
    document.getElementById('filterSearch').addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => loadDashboard().catch((e) => SecOps.toast(e.message, 'danger')), 180);
    });

    document.getElementById('clearFiltersBtn').addEventListener('click', () => {
      document.getElementById('filterSeverity').value = '';
      document.getElementById('filterCriticality').value = '';
      document.getElementById('filterStatus').value = '';
      document.getElementById('filterOwner').value = '';
      document.getElementById('filterSearch').value = '';
      loadDashboard().catch((e) => SecOps.toast(e.message, 'danger'));
    });

    document.getElementById('exportCsvBtn').addEventListener('click', async () => {
      try {
        const qs = buildQueryParams().toString();
        await SecOps.downloadWithAuth(`/api/v1/reports/export.csv${qs ? '?' + qs : ''}`, 'secops-compliance-report.csv');
        SecOps.toast('Compliance CSV report exported.', 'success');
      } catch (err) {
        SecOps.toast(err.message, 'danger');
      }
    });

    document.getElementById('exportPdfBtn').addEventListener('click', () => window.print());

    window.addEventListener('resize', () => loadDashboard().catch(() => {}));
    window.addEventListener('secops:persona-changed', () => loadDashboard().catch(() => {}));
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
