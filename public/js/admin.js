'use strict';

(function () {
  let roles = [];

  async function loadUsersAndAssets() {
    const [{ users, roles: roleList }, { assets }] = await Promise.all([
      SecOps.api('/api/v1/admin/users'),
      SecOps.api('/api/v1/assets')
    ]);
    roles = roleList || [];

    const roleSelect = document.getElementById('newRoleSelect');
    roleSelect.innerHTML = roles
      .map((r) => `<option value="${SecOps.esc(r.role_id)}">${SecOps.esc(r.role_name)}</option>`)
      .join('');

    const isAdmin = SecOps.currentUser?.role_name === 'System Administrator';
    document.getElementById('adminUsersTableBody').innerHTML = users
      .map(
        (u) => `
      <tr>
        <td class="font-mono-data fw-semibold">${SecOps.esc(u.username)}</td>
        <td class="small">${SecOps.esc(u.full_name)}</td>
        <td class="small text-secondary">${SecOps.esc(u.email)}</td>
        <td class="small"><span class="badge text-bg-light border">${SecOps.esc(u.role_name)}</span></td>
        <td class="small">
          ${
            isAdmin
              ? `<select class="form-select form-select-sm status-toggle" data-user-id="${SecOps.esc(u.user_id)}" style="width:120px;">
                  <option value="ACTIVE" ${u.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
                  <option value="INACTIVE" ${u.status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option>
                  <option value="LOCKED" ${u.status === 'LOCKED' ? 'selected' : ''}>LOCKED</option>
                </select>`
              : `<span class="badge text-bg-success">${SecOps.esc(u.status)}</span>`
          }
        </td>
      </tr>`
      )
      .join('');

    document.querySelectorAll('.status-toggle').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        try {
          await SecOps.api(`/api/v1/admin/users/${encodeURIComponent(e.target.dataset.userId)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: e.target.value })
          });
          SecOps.toast('User status updated and recorded in audit log.', 'success');
        } catch (err) {
          SecOps.toast(err.message, 'danger');
          await loadUsersAndAssets();
        }
      });
    });

    document.getElementById('adminAssetsTableBody').innerHTML = assets
      .map(
        (a) => `
      <tr>
        <td class="font-mono-data fw-semibold">${SecOps.esc(a.asset_name)}</td>
        <td class="font-mono-data small">${SecOps.esc(a.ip_address)}</td>
        <td class="font-mono-data small text-secondary">${SecOps.esc(a.fqdn)}</td>
        <td class="small">${SecOps.esc(a.environment)}</td>
        <td class="small"><span class="badge text-bg-light border">${SecOps.esc(a.criticality)}</span></td>
        <td class="small">${SecOps.esc(a.owner_name)} (<code>${SecOps.esc(a.owner_username)}</code>)</td>
      </tr>`
      )
      .join('');
  }

  async function init() {
    await SecOps.ensureAuthenticated('omar.admin');
    SecOps.renderNavbar('admin');
    await loadUsersAndAssets();

    document.getElementById('createUserForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('createUserError');
      errBox.classList.add('d-none');
      try {
        await SecOps.api('/api/v1/admin/users', {
          method: 'POST',
          body: JSON.stringify({
            username: document.getElementById('newUsername').value.trim(),
            full_name: document.getElementById('newFullName').value.trim(),
            email: document.getElementById('newEmail').value.trim(),
            password: document.getElementById('newPassword').value,
            role_id: document.getElementById('newRoleSelect').value
          })
        });
        document.getElementById('createUserForm').reset();
        document.getElementById('newPassword').value = 'SecOps@2026!';
        SecOps.toast('User account created and logged to audit trail.', 'success');
        await loadUsersAndAssets();
      } catch (err) {
        errBox.textContent = `HTTP ${err.status || 400}: ${err.message}`;
        errBox.classList.remove('d-none');
      }
    });

    window.addEventListener('secops:persona-changed', () => loadUsersAndAssets().catch(() => {}));
  }

  document.addEventListener('DOMContentLoaded', () => init().catch((err) => console.error(err)));
})();
