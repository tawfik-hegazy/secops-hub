'use strict';

class CommentRepository {
  constructor(db) {
    this.db = db;
  }

  insertComment(comment) {
    this.db.prepare(`
      INSERT INTO comments (comment_id, vulnerability_id, author_id, comment_text, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      comment.comment_id,
      comment.vulnerability_id,
      comment.author_id,
      comment.comment_text,
      comment.created_at
    );
    return this.findById(comment.comment_id);
  }

  findById(commentId) {
    return this.db.prepare(`
      SELECT c.*, u.username AS author_username, u.full_name AS author_name, r.role_name AS author_role
      FROM comments c
      JOIN users u ON c.author_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      WHERE c.comment_id = ?
    `).get(commentId) || null;
  }

  findByVulnerabilityId(vulnerabilityId) {
    return this.db.prepare(`
      SELECT c.*, u.username AS author_username, u.full_name AS author_name, r.role_name AS author_role
      FROM comments c
      JOIN users u ON c.author_id = u.user_id
      JOIN roles r ON u.role_id = r.role_id
      WHERE c.vulnerability_id = ?
      ORDER BY c.created_at ASC
    `).all(vulnerabilityId);
  }
}

module.exports = CommentRepository;
