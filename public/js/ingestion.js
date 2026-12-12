'use strict';

(function () {
  const PRESET_NEW_BATCH = {
    scanner: 'Tenable.io',
    findings: [
      {
        cve_id: 'CVE-2026-44102',
        title: 'Nginx HTTP/3 QUIC Request Smuggling on Staging Edge',
        description: 'Malformed HTTP/3 frame lengths bypass upstream path validation on staging-web-03.',
        asset_name: 'staging-web-03',
        cvss_score: 8.6
      },
      {
        cve_id: 'CVE-2026-44189',
        title: 'Node.js Undici Cookie Leak Across Redirects on HR Portal',
        description: 'Cross-origin redirect retains Cookie header in corporate HR export worker.',
        asset_name: 'corp-hr-portal-01',
        cvss_score: 6.2
      }
    ]
  };

  const PRESET_DEDUP_RESCAN = {
    scanner: 'Qualys VMDR',
    findings: [
      {
        cve_id: 'CVE-2026-31892',
        title: 'OpenSSL Remote Buffer Overflow on Core Auth Gateway',
        description: 'Recurring Qualys scan confirmed CVE-2026-31892 remains active on prod-auth-gw-01.',
        asset_name: 'prod-auth-gw-01',
        cvss_score: 9.8
      }
    ]
  };

  function setPayload(obj) {
    document.getElementById('scannerPayloadInput').value = JSON.stringify(obj, null, 2);
  }

  async function submitIngestion() {
    const badge = document.getElementById('ingestHttpBadge');
    const container = document.getElementById('ingestResultContainer');
    const token = document.getElementById('scannerTokenInput').value.trim();

    let parsed;
    try {
      parsed = JSON.parse(document.getElementById('scannerPayloadInput').value);
    } catch (err) {
      badge.className = 'badge text-bg-danger';
      badge.textContent = 'Invalid JSON';
      container.innerHTML = `<div class="alert alert-danger py-2 mb-0">Malformed JSON: ${SecOps.esc(err.message)}</div>`;
      return;
    }

    const res = await fetch('/api/v1/vulnerabilities/ingest', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : ''
      },
      body: JSON.stringify(parsed)
    });
    const data = await res.json();

    if (!res.ok) {
      badge.className = 'badge text-bg-danger';
      badge.textContent = `HTTP ${res.status}`;
      container.innerHTML = `<div class="alert alert-danger py-2 mb-0"><strong>HTTP ${res.status}:</strong> ${SecOps.esc(data.error || 'Ingestion rejected')}</div>`;
      SecOps.toast(data.error || `HTTP ${res.status}`, 'danger');
      return;
    }

    badge.className = 'badge text-bg-success';
    badge.textContent = `HTTP ${res.status} Created`;

    const createdHtml = (data.created || [])
      .map(
        (t) => `
        <div class="p-2 rounded border bg-light mb-2">
          <div class="d-flex justify-content-between align-items-center">
            <span class="font-mono-data fw-bold text-dark">${SecOps.esc(t.cve_id)}</span>
            <span class="badge text-bg-success">NEW TICKET</span>
          </div>
          <div class="fw-medium text-dark">${SecOps.esc(t.title)}</div>
          <div class="text-secondary mt-1">${SecOps.severityBadge(t.severity)} · Owner: <code>${SecOps.esc(t.assigned_to_username)}</code> · SLA: ${SecOps.esc(t.target_remediation_date.slice(0, 10))}</div>
        </div>`
      )
      .join('');

    const dedupHtml = (data.deduplicated || [])
      .map(
        (t) => `
        <div class="p-2 rounded border border-warning bg-warning-subtle mb-2">
          <div class="d-flex justify-content-between align-items-center">
            <span class="font-mono-data fw-bold text-dark">${SecOps.esc(t.cve_id)}</span>
            <span class="badge text-bg-warning">DEDUPLICATED (${t.occurrence_count}x)</span>
          </div>
          <div class="fw-medium text-dark">${SecOps.esc(t.title)}</div>
          <div class="text-secondary mt-1">Active ticket on <code>${SecOps.esc(t.asset_name)}</code> updated; occurrence_count incremented to <strong>${t.occurrence_count}</strong>.</div>
        </div>`
      )
      .join('');

    container.innerHTML = `
      <div class="row g-2 mb-3 text-center">
        <div class="col-4"><div class="p-2 rounded border bg-light"><div class="fw-bold fs-5 text-success tabular-nums">${data.createdCount}</div><div>Created</div></div></div>
        <div class="col-4"><div class="p-2 rounded border bg-light"><div class="fw-bold fs-5 text-warning tabular-nums">${data.deduplicatedCount}</div><div>Deduplicated</div></div></div>
        <div class="col-4"><div class="p-2 rounded border bg-light"><div class="fw-bold fs-5 text-dark tabular-nums">${data.durationMs}ms</div><div>Duration</div></div></div>
      </div>
      ${createdHtml}
      ${dedupHtml}
    `;
    SecOps.toast(`Ingested ${data.totalReceived} finding(s): ${data.createdCount} new, ${data.deduplicatedCount} deduplicated.`, 'success');
  }

  async function init() {
    await SecOps.ensureAuthenticated('sarah.analyst');
    SecOps.renderNavbar('ingestion');
    setPayload(PRESET_NEW_BATCH);

    document.getElementById('presetBatchNewBtn').addEventListener('click', () => setPayload(PRESET_NEW_BATCH));
    document.getElementById('presetDedupBtn').addEventListener('click', () => setPayload(PRESET_DEDUP_RESCAN));
    document.getElementById('setValidTokenBtn').addEventListener('click', () => {
      document.getElementById('scannerTokenInput').value = 'secops-scanner-token-2026';
    });
    document.getElementById('setInvalidTokenBtn').addEventListener('click', () => {
      document.getElementById('scannerTokenInput').value = 'invalid-expired-scanner-token';
    });
    document.getElementById('submitIngestBtn').addEventListener('click', () => {
      submitIngestion().catch((err) => SecOps.toast(err.message, 'danger'));
    });
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
