const { db } = require('../config/db');

const Tag = {
  findAllByUser(user_id) {
    return db.prepare(`
      SELECT tags.*, COUNT(notes.id) AS nb_notes
      FROM tags
      LEFT JOIN note_tags ON note_tags.tag_id = tags.id
      LEFT JOIN notes ON notes.id = note_tags.note_id AND notes.supprime = 0
      WHERE tags.user_id = ?
      GROUP BY tags.id
      ORDER BY tags.nom ASC
    `).all(user_id);
  },

  findOrCreate(nom, user_id, couleur = '#7c5cff') {
    let tag = db.prepare('SELECT * FROM tags WHERE nom = ? AND user_id = ?').get(nom, user_id);
    if (!tag) {
      const info = db.prepare('INSERT INTO tags (nom, couleur, user_id) VALUES (?, ?, ?)').run(nom, couleur, user_id);
      tag = Tag.findById(info.lastInsertRowid);
    }
    return tag;
  },

  findById(id) {
    return db.prepare('SELECT * FROM tags WHERE id = ?').get(id);
  },

  rename(id, user_id, nom) {
    const clash = db.prepare('SELECT id FROM tags WHERE nom = ? AND user_id = ? AND id != ?').get(nom, user_id, id);
    if (clash) return { success: false, message: 'Un tag porte déjà ce nom.' };
    db.prepare('UPDATE tags SET nom = ? WHERE id = ? AND user_id = ?').run(nom, id, user_id);
    return { success: true, tag: Tag.findById(id) };
  },

  delete(id, user_id) {
    const info = db.prepare('DELETE FROM tags WHERE id = ? AND user_id = ?').run(id, user_id);
    return info.changes > 0;
  },
};

module.exports = Tag;
