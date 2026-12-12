'use strict';

const { createApp } = require('./app');

const PORT = Number(process.env.PORT || 3080);
const { app } = createApp();

app.listen(PORT, '127.0.0.1', () => {
  console.log(`SecOps Hub v2.0 running at http://127.0.0.1:${PORT}`);
  console.log(`  Executive Dashboard : http://127.0.0.1:${PORT}/dashboard.html`);
  console.log(`  Ticket Workspace    : http://127.0.0.1:${PORT}/index.html`);
  console.log(`  Scanner Ingestion   : http://127.0.0.1:${PORT}/ingestion.html`);
  console.log(`  Alerts & SLA Engine : http://127.0.0.1:${PORT}/alerts.html`);
  console.log(`  Immutable Audit Log : http://127.0.0.1:${PORT}/audit-logs.html`);
  console.log(`  Admin & RBAC        : http://127.0.0.1:${PORT}/admin.html`);
});
