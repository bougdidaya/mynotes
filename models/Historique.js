const { db } = require('../config/db');

const Historique = {
  log(note_id, user_id, action, detail = null) {
    db.prepare(`
      INSERT INTO historique (note_id, user_id, action, detail)
      VALUES (?, ?, ?, ?)
    `).run(note_id, user_id, action, detail);
  },

  findAllByUser(user_id, limit = 50) {
    return db.prepare(`
      SELECT historique.*, notes.titre AS note_titre
      FROM historique
      LEFT JOIN notes ON notes.id = historique.note_id
      WHERE historique.user_id = ?
      ORDER BY historique.date DESC
      LIMIT ?
    `).all(user_id, limit);
  },

  findByNote(note_id, user_id) {
    return db.prepare(`
      SELECT * FROM historique
      WHERE note_id = ? AND user_id = ?
      ORDER BY date DESC
    `).all(note_id, user_id);
  },
};

module.exports = Historique;
