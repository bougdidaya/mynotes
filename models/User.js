const { db } = require('../config/db');

const User = {
  create({ nom, email, password_hash, avatar_couleur }) {
    const stmt = db.prepare(`
      INSERT INTO users (nom, email, password_hash, avatar_couleur)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(nom, email, password_hash, avatar_couleur || '#7c5cff');
    return User.findById(info.lastInsertRowid);
  },

  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findById(id) {
    return db.prepare(`
      SELECT id, nom, email, avatar_couleur, avatar_photo, date_creation
      FROM users WHERE id = ?
    `).get(id);
  },

  emailExists(email, excludeUserId = null) {
    const row = excludeUserId
      ? db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, excludeUserId)
      : db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    return !!row;
  },

  updateProfile(id, { nom, email, avatar_photo }) {
    db.prepare(`
      UPDATE users
      SET nom = COALESCE(?, nom),
          email = COALESCE(?, email),
          avatar_photo = COALESCE(?, avatar_photo)
      WHERE id = ?
    `).run(nom ?? null, email ?? null, avatar_photo ?? null, id);
    return User.findById(id);
  },

  removePhoto(id) {
    db.prepare('UPDATE users SET avatar_photo = NULL WHERE id = ?').run(id);
    return User.findById(id);
  },

  findByIdWithPassword(id) {
    return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  },

  updatePassword(id, password_hash) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(password_hash, id);
  },
};

module.exports = User;
