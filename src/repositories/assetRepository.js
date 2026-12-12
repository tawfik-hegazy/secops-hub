'use strict';

class AssetRepository {
  constructor(db) {
    this.db = db;
  }

  findAll() {
    return this.db.prepare(`
      SELECT a.*, u.username AS owner_username, u.full_name AS owner_name, u.email AS owner_email
      FROM assets a
      JOIN users u ON a.owner_id = u.user_id
      ORDER BY
        CASE a.criticality
          WHEN 'TIER_1_CRITICAL' THEN 1
          WHEN 'TIER_2_HIGH' THEN 2
          WHEN 'TIER_3_MEDIUM' THEN 3
          ELSE 4
        END,
        a.asset_name ASC
    `).all();
  }

  findById(assetId) {
    return this.db.prepare(`
      SELECT a.*, u.username AS owner_username, u.full_name AS owner_name, u.email AS owner_email
      FROM assets a
      JOIN users u ON a.owner_id = u.user_id
      WHERE a.asset_id = ?
    `).get(assetId) || null;
  }

  findByReference(ref) {
    if (!ref) return null;
    const trimmed = String(ref).trim();
    return this.db.prepare(`
      SELECT a.*, u.username AS owner_username, u.full_name AS owner_name, u.email AS owner_email
      FROM assets a
      JOIN users u ON a.owner_id = u.user_id
      WHERE a.asset_id = ? OR LOWER(a.asset_name) = LOWER(?) OR a.ip_address = ? OR LOWER(a.fqdn) = LOWER(?)
      LIMIT 1
    `).get(trimmed, trimmed, trimmed, trimmed) || null;
  }
}

module.exports = AssetRepository;
