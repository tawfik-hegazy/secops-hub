'use strict';

(function () {
  let assets = [];
  let tickets = [];
  let selectedTicketId = null;

  function renderAssetOwnerPreview() {
    const sel = document.getElementById('vulnAssetSelect');
    const preview = document.getElementById('assetOwnerPreview');
    const asset = assets.find((a) => a.asset_id === sel.value);
    if (!asset) {
      preview.textContent = '';
      return;
    }
    preview.innerHTML = `Designated IT Developer owner: <strong>${SecOps.esc(asset.owner_name)}</strong> (<code>${SecOps.esc(asset.owner_username)}</code>) · ${SecOps.esc(asset.ip_address)}`;
  }

  function renderCvssPreview() {
    const raw = document.getElementById('vulnCvssInput').value;
    const box = document.getElementById('cvssSlaPreview');
    if (raw === '') {
      box.className = 'p-2 rounded border bg-light small text-secondary';
      box.textContent = 'Enter a CVSS score between 0.0 and 10.0 to preview severity and remediation deadline.';
      return;
    }
    const res = SecOps.computeCvssPreview(raw);
    if (!res.valid) {
      box.className = 'p-2 rounded border border-danger bg-danger-subtle text-danger small fw-semibold';
      box.textContent = res.error;
      return;
    }
    const deadline = new Date(Date.now() + res.slaDays * 24 * 3600 * 1000).toISOString().slice(0, 10);
    box.className = 'p-2 rounded border bg-light small d-flex flex-wrap align-items-center gap-2';
    box.innerHTML = `${SecOps.severityBadge(res.severity)} <span>SLA Target: <strong>+${res.slaDays} days</strong> (Due ${SecOps.esc(deadline)})</span>`;
  }

  async function loadAssets() {
    const data = await SecOps.api('/api/v1/assets');
    assets = data.assets || [];
    const sel = document.getElementById('vulnAssetSelect');
    sel.innerHTML = assets
      .map((a) => `<option value="${SecOps.esc(a.asset_id)}">${SecOps.esc(a.asset_name)} (${SecOps.esc(a.ip_address)} — ${SecOps.esc(a.criticality)})</option>`)
      .join('');
    renderAssetOwnerPreview();
  }

  async function loadQueue() {
    const params = new URLSearchParams();
    const st = document.getElementById('wsStatusFilter').value;
    const sev = document.getElementById('wsSeverityFilter').value;
    const q = document.getElementById('wsSearchInput').value.trim();
    if (st) params.set('status', st);
    if (sev) params.set('severity', sev);
    if (q) params.set('search', q);

    const qs = params.toString() ? `?${params.toString()}` : '';
    const data = await SecOps.api(`/api/v1/vulnerabilities${qs}`);
    tickets = data.vulnerabilities || [];
    document.getElementById('queueCount').textContent = String(tickets.length);

    const listEl = document.getElementById('ticketQueueList');
    if (tickets.length === 0) {
      listEl.innerHTML = '<div class="p-4 text-center text-secondary small">No tickets match the current queue filters.</div>';
      return;
    }

    if (!selectedTicketId || !tickets.some((t) => t.vulnerability_id === selectedTicketId)) {
      selectedTicketId = tickets[0].vulnerability_id;
    }

    listEl.innerHTML = tickets
      .map((t) => {
        const active = t.vulnerability_id === selectedTicketId ? 'active' : '';
        return `
          <div class="ticket-item ${active}" data-id="${SecOps.esc(t.vulnerability_id)}" role="button" tabindex="0">
            <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
              <span class="font-mono-data fw-bold text-dark">${SecOps.esc(t.cve_id)}</span>
              <div class="d-flex gap-1 align-items-center">
                ${SecOps.severityBadge(t.severity)}
                <span class="badge text-bg-light border tabular-nums">${t.occurrence_count}x</span>
              </div>
            </div>
            <div class="small fw-medium mb-1 text-truncate">${SecOps.esc(t.title)}</div>
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-1 small text-secondary">
              <span class="font-mono-data">${SecOps.esc(t.asset_name)}</span>
              ${SecOps.statusBadge(t.status)}
            </div>
          </div>
        `;
      })
      .join('');

    listEl.querySelectorAll('.ticket-item').forEach((el) => {
      el.addEventListener('click', () => selectTicket(el.dataset.id));
      el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          selectTicket(el.dataset.id);
        }
      });
    });

    await renderSelectedDetail();
  }

  async function selectTicket(id) {
    selectedTicketId = id;
    document.querySelectorAll('.ticket-item').forEach((el) => {
      el.classList.toggle('active', el.dataset.id === id);
    });
    await renderSelectedDetail();
  }

  async function renderSelectedDetail() {
    const panel = document.getElementById('ticketDetailPanel');
    if (!selectedTicketId) return;

    const { vulnerability: t, comments } = await SecOps.api(`/api/v1/vulnerabilities/${encodeURIComponent(selectedTicketId)}`);
    const role = SecOps.currentUser?.role_name || '';
    const canCloseOrReopen = ['Security Analyst', 'System Administrator'].includes(role);
    const canRiskAccept = ['CISO', 'System Administrator'].includes(role);

    const statusOptions = ['OPEN', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RISK_ACCEPTED', 'CLOSED']
      .map((s) => `<option value="${s}" ${t.status === s ? 'selected' : ''}>${s.replace(/_/g, ' ')}</option>`)
      .join('');

    panel.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 pb-3 border-bottom mb-3">
        <div>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="font-mono-data fw-bold fs-6">${SecOps.esc(t.cve_id)}</span>
            ${SecOps.severityBadge(t.severity)}
            ${SecOps.statusBadge(t.status)}
            <span class="badge text-bg-light border tabular-nums">CVSS ${Number(t.cvss_score).toFixed(1)}</span>
            <span class="badge text-bg-light border tabular-nums">Occurrences: ${t.occurrence_count}</span>
          </div>
          <h2 class="h5 fw-bold mb-0">${SecOps.esc(t.title)}</h2>
        </div>
        <div>${SecOps.slaBadge(t)}</div>
      </div>

      <p class="small text-secondary mb-3">${SecOps.esc(t.description)}</p>

      <div class="row g-2 mb-3 small">
        <div class="col-12 col-sm-6">
          <div class="p-2 rounded bg-light border">
            <div class="text-secondary">Target Asset</div>
            <div class="fw-semibold font-mono-data">${SecOps.esc(t.asset_name)} (${SecOps.esc(t.ip_address)})</div>
            <div class="text-secondary">${SecOps.esc(t.environment)} · ${SecOps.esc(t.asset_criticality.replace(/_/g, ' '))}</div>
          </div>
        </div>
        <div class="col-12 col-sm-6">
          <div class="p-2 rounded bg-light border">
            <div class="text-secondary">Ownership &amp; SLA</div>
            <div class="fw-semibold">Owner: ${SecOps.esc(t.assigned_to_name || 'Unassigned')} (<code>${SecOps.esc(t.assigned_to_username || 'none')}</code>)</div>
            <div class="text-secondary tabular-nums">SLA Due: ${SecOps.esc(SecOps.formatDate(t.target_remediation_date))}</div>
          </div>
        </div>
      </div>

      <!-- Module 3: Lifecycle Transition Controls -->
      <div class="p-3 rounded border bg-light mb-3">
        <div class="d-flex flex-wrap justify-content-between align-items-center mb-2">
          <h3 class="h6 fw-bold mb-0">Lifecycle &amp; Verification Controls</h3>
          <span class="small text-secondary">Acting as: <strong>${SecOps.esc(role)}</strong></span>
        </div>

        <div id="lifecycleErrorAlert" class="alert alert-danger d-none py-2 small mb-2" role="alert"></div>
        <div id="lifecycleSuccessAlert" class="alert alert-success d-none py-2 small mb-2" role="status"></div>

        <form id="lifecycleTransitionForm" novalidate>
          <div class="row g-2 mb-2">
            <div class="col-12 col-md-5">
              <label for="targetStatusSelect" class="form-label small fw-semibold mb-1">Target Status</label>
              <select id="targetStatusSelect" class="form-select form-select-sm">${statusOptions}</select>
            </div>
            <div class="col-12 col-md-7">
              <label for="transitionCommentInput" class="form-label small fw-semibold mb-1">
                Remediation / Verification Comment <span class="text-danger">(mandatory for Pending Verification &amp; Reopen)</span>
              </label>
              <input id="transitionCommentInput" type="text" class="form-control form-control-sm" placeholder="e.g., Patched OpenSSL to 3.3.2 in staging">
            </div>
          </div>
          <div class="d-flex flex-wrap gap-2 mt-2">
            <button id="saveStatusBtn" type="submit" class="btn btn-primary btn-sm">
              <i class="bi bi-check2-circle me-1"></i>Save Transition
            </button>
            ${t.status === 'PENDING_VERIFICATION' && canCloseOrReopen ? `
              <button id="quickVerifyCloseBtn" type="button" class="btn btn-success btn-sm">
                <i class="bi bi-patch-check me-1"></i>Verify &amp; Close
              </button>
              <button id="quickReopenBtn" type="button" class="btn btn-outline-danger btn-sm">
                <i class="bi bi-arrow-counterclockwise me-1"></i>Reopen
              </button>
            ` : ''}
            ${t.status !== 'RISK_ACCEPTED' && t.status !== 'CLOSED' && canRiskAccept ? `
              <button id="quickRiskAcceptBtn" type="button" class="btn btn-outline-secondary btn-sm">
                <i class="bi bi-shield-slash me-1"></i>Accept Risk (90d)
              </button>
            ` : ''}
          </div>
        </form>
      </div>

      <!-- Remediation Comment Thread -->
      <div>
        <h3 class="h6 fw-bold mb-2">Remediation &amp; Verification Thread (${comments.length})</h3>
        <div id="commentThreadList">
          ${
            comments.length === 0
              ? '<div class="small text-secondary fst-italic">No remediation notes logged yet.</div>'
              : comments
                  .map(
                    (c) => `
                  <div class="comment-entry">
                    <div class="d-flex justify-content-between small mb-1">
                      <strong>${SecOps.esc(c.author_name)} <span class="text-secondary fw-normal">(${SecOps.esc(c.author_role)})</span></strong>
                      <span class="text-secondary tabular-nums">${SecOps.esc(SecOps.formatDate(c.created_at))}</span>
                    </div>
                    <div class="small">${SecOps.esc(c.comment_text)}</div>
                  </div>`
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    const errBox = document.getElementById('lifecycleErrorAlert');
    const okBox = document.getElementById('lifecycleSuccessAlert');

    async function performTransition(newStatus, commentOverride = null) {
      errBox.classList.add('d-none');
      okBox.classList.add('d-none');
      const comment = commentOverride !== null ? commentOverride : document.getElementById('transitionCommentInput').value.trim();

      try {
        const res = await SecOps.api(`/api/v1/vulnerabilities/${encodeURIComponent(t.vulnerability_id)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: newStatus, comment })
        });
        okBox.textContent = `Ticket ${res.ticket.cve_id} transitioned to ${res.ticket.status}. Audit log updated.`;
        okBox.classList.remove('d-none');
        SecOps.toast(`Status updated to ${res.ticket.status}`, 'success');
        await loadQueue();
      } catch (err) {
        errBox.textContent = `HTTP ${err.status || 400}: ${err.message}`;
        errBox.classList.remove('d-none');
        SecOps.toast(err.message, 'danger');
      }
    }

    document.getElementById('lifecycleTransitionForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const targetStatus = document.getElementById('targetStatusSelect').value;
      performTransition(targetStatus);
    });

    const verifyCloseBtn = document.getElementById('quickVerifyCloseBtn');
    if (verifyCloseBtn) {
      verifyCloseBtn.addEventListener('click', () => {
        const note = document.getElementById('transitionCommentInput').value.trim() || 'Fix verified against target asset; vulnerability remediated.';
        performTransition('CLOSED', note);
      });
    }

    const reopenBtn = document.getElementById('quickReopenBtn');
    if (reopenBtn) {
      reopenBtn.addEventListener('click', () => {
        performTransition('OPEN');
      });
    }

    const riskBtn = document.getElementById('quickRiskAcceptBtn');
    if (riskBtn) {
      riskBtn.addEventListener('click', () => {
        const note = document.getElementById('transitionCommentInput').value.trim() || 'CISO 90-day risk acceptance approved with compensating WAF rule.';
        performTransition('RISK_ACCEPTED', note);
      });
    }
  }

  function updateRoleButtons() {
    const role = SecOps.currentUser?.role_name || '';
    const logBtn = document.getElementById('openLogModalBtn');
    if (logBtn) {
      const canCreate = ['Security Analyst', 'System Administrator'].includes(role);
      logBtn.disabled = !canCreate;
      logBtn.title = canCreate ? 'Log a manual vulnerability' : 'Only Security Analyst or System Administrator can create manual tickets';
    }
  }

  async function init() {
    await SecOps.ensureAuthenticated('sarah.analyst');
    SecOps.renderNavbar('workspace');
    updateRoleButtons();
    await loadAssets();

    const urlTicket = new URLSearchParams(window.location.search).get('ticket');
    if (urlTicket) selectedTicketId = urlTicket;

    await loadQueue();

    document.getElementById('vulnAssetSelect').addEventListener('change', renderAssetOwnerPreview);
    document.getElementById('vulnCvssInput').addEventListener('input', renderCvssPreview);

    document.getElementById('logVulnForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('logVulnError');
      errBox.classList.add('d-none');

      const cveId = document.getElementById('vulnCveInput').value.trim();
      const assetId = document.getElementById('vulnAssetSelect').value;
      const title = document.getElementById('vulnTitleInput').value.trim();
      const cvssScore = document.getElementById('vulnCvssInput').value;
      const description = document.getElementById('vulnDescInput').value.trim();

      // Client-side CVSS guard matching TC-02
      const preview = SecOps.computeCvssPreview(cvssScore);
      if (!preview.valid) {
        errBox.textContent = preview.error;
        errBox.classList.remove('d-none');
        return;
      }

      try {
        const res = await SecOps.api('/api/v1/vulnerabilities', {
          method: 'POST',
          body: JSON.stringify({
            cve_id: cveId,
            asset_id: assetId,
            title,
            cvss_score: Number(cvssScore),
            description
          })
        });
        bootstrap.Modal.getInstance(document.getElementById('logVulnModal'))?.hide();
        document.getElementById('logVulnForm').reset();
        renderAssetOwnerPreview();
        renderCvssPreview();
        selectedTicketId = res.vulnerability.vulnerability_id;
        SecOps.toast(`Created ${res.vulnerability.cve_id} (${res.vulnerability.severity}) assigned to ${res.vulnerability.assigned_to_username}`, 'success');
        await loadQueue();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('d-none');
      }
    });

    ['wsStatusFilter', 'wsSeverityFilter'].forEach((id) => {
      document.getElementById(id).addEventListener('change', () => loadQueue().catch((e) => SecOps.toast(e.message, 'danger')));
    });

    let qTimer = null;
    document.getElementById('wsSearchInput').addEventListener('input', () => {
      clearTimeout(qTimer);
      qTimer = setTimeout(() => loadQueue().catch((e) => SecOps.toast(e.message, 'danger')), 180);
    });

    window.addEventListener('secops:persona-changed', () => {
      updateRoleButtons();
      renderSelectedDetail().catch(() => {});
    });
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
