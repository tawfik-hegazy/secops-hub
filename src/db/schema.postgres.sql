-- =============================================================================
-- SecOps Hub — PostgreSQL 15+ Normalized Relational Schema (Appendix D, SRS v2.0)
-- 7 Tables (3NF) + Append-Only Audit Log Immutability Trigger
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS roles (
    role_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_name VARCHAR(50) UNIQUE NOT NULL,
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(role_id),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE', 'LOCKED')),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assets (
    asset_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES users(user_id),
    asset_name VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    fqdn VARCHAR(255) NOT NULL,
    environment VARCHAR(30) NOT NULL CHECK (environment IN ('PRODUCTION', 'STAGING', 'DEVELOPMENT', 'DR')),
    criticality VARCHAR(20) NOT NULL CHECK (criticality IN ('TIER_1_CRITICAL', 'TIER_2_HIGH', 'TIER_3_MEDIUM', 'TIER_4_LOW'))
);

CREATE TABLE IF NOT EXISTS vulnerabilities (
    vulnerability_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id UUID NOT NULL REFERENCES assets(asset_id),
    logged_by_id UUID NOT NULL REFERENCES users(user_id),
    assigned_to_id UUID REFERENCES users(user_id),
    cve_id VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    cvss_score NUMERIC(3,1) NOT NULL CHECK (cvss_score >= 0.0 AND cvss_score <= 10.0),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'RISK_ACCEPTED', 'CLOSED')),
    occurrence_count INT NOT NULL DEFAULT 1,
    target_remediation_date TIMESTAMP NOT NULL,
    risk_accepted_until TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    closed_at TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_vuln_active_dedup ON vulnerabilities (cve_id, asset_id) WHERE status <> 'CLOSED';
CREATE INDEX IF NOT EXISTS idx_vuln_severity_status ON vulnerabilities (severity, status);
CREATE INDEX IF NOT EXISTS idx_vuln_sla ON vulnerabilities (target_remediation_date);

CREATE TABLE IF NOT EXISTS comments (
    comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vulnerability_id UUID NOT NULL REFERENCES vulnerabilities(vulnerability_id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(user_id),
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vulnerability_id UUID NOT NULL REFERENCES vulnerabilities(vulnerability_id) ON DELETE CASCADE,
    recipient_id UUID NOT NULL REFERENCES users(user_id),
    channel VARCHAR(20) NOT NULL CHECK (channel IN ('SMTP', 'SLACK_WEBHOOK', 'TEAMS_WEBHOOK', 'IN_APP')),
    message_type VARCHAR(40) NOT NULL,
    delivery_status VARCHAR(20) NOT NULL DEFAULT 'SENT',
    payload_summary TEXT,
    sent_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vulnerability_id UUID REFERENCES vulnerabilities(vulnerability_id),
    actor_id UUID NOT NULL REFERENCES users(user_id),
    action VARCHAR(100) NOT NULL,
    attribute_modified VARCHAR(50) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    ip_address VARCHAR(45) NOT NULL
);

-- REQ-SYS-602 / NFR-AUD-01: Enforce append-only immutability at DB layer
CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'Audit logs are append-only and immutable (REQ-SYS-602)';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_audit_logs_no_update ON audit_logs;
CREATE TRIGGER trg_audit_logs_no_update
    BEFORE UPDATE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();

DROP TRIGGER IF EXISTS trg_audit_logs_no_delete ON audit_logs;
CREATE TRIGGER trg_audit_logs_no_delete
    BEFORE DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
