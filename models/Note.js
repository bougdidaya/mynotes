const { db } = require('../config/db');

function getTagsForNote(noteId) {
  return db.prepare(`
    SELECT t.id, t.nom, t.couleur
    FROM tags t
    INNER JOIN note_tags nt ON nt.tag_id = t.id
    WHERE nt.note_id = ?
  `).all(noteId);
}

const Note = {
  create({ titre, contenu, user_id }) {
    const stmt = db.prepare(`
      INSERT INTO notes (titre, contenu, user_id, date_creation, date_modification)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);
    const info = stmt.run(titre, contenu || '', user_id);
    return Note.findById(info.lastInsertRowid, user_id);
  },

  findById(id, user_id) {
    const note = db.prepare(`
      SELECT * FROM notes WHERE id = ? AND user_id = ?
    `).get(id, user_id);
    if (!note) return null;
    note.tags = getTagsForNote(note.id);
    return note;
  },

  findAll(user_id, options = {}) {
    const conditions = ['notes.user_id = ?', 'notes.supprime = 0'];
    const params = [user_id];

    if (options.tags && options.tags.length) {
      const placeholders = options.tags.map(() => '?').join(',');
      conditions.push(`EXISTS (
        SELECT 1 FROM note_tags nt
        INNER JOIN tags t ON t.id = nt.tag_id
        WHERE nt.note_id = notes.id AND t.nom IN (${placeholders})
      )`);
      params.push(...options.tags);
    }

    if (options.search) {
      const like = `%${options.search}%`;
      conditions.push(`(
        notes.titre LIKE ? OR notes.contenu LIKE ? OR EXISTS (
          SELECT 1 FROM note_tags nt2
          INNER JOIN tags t2 ON t2.id = nt2.tag_id
          WHERE nt2.note_id = notes.id AND t2.nom LIKE ?
        )
      )`);
      params.push(like, like, like);
    }

    if (options.favori === 'true' || options.favori === true) {
      conditions.push('notes.favori = 1');
    }

    let query = `SELECT notes.* FROM notes WHERE ` + conditions.join(' AND ');

    const sortMap = {
      ancien: 'notes.date_creation ASC',
      titre: 'notes.titre COLLATE NOCASE ASC',
      recent: 'notes.date_modification DESC',
    };
    query += ` ORDER BY notes.epingle DESC, ${sortMap[options.sort] || sortMap.recent}`;

    const notes = db.prepare(query).all(...params);
    notes.forEach(n => { n.tags = getTagsForNote(n.id); });
    return notes;
  },

  findTrash(user_id, options = {}) {
    const conditions = ['user_id = ?', 'supprime = 1'];
    const params = [user_id];

    if (options.search) {
      const like = `%${options.search}%`;
      conditions.push('(titre LIKE ? OR contenu LIKE ?)');
      params.push(like, like);
    }

    const query = `SELECT * FROM notes WHERE ${conditions.join(' AND ')} ORDER BY date_suppression DESC`;
    const notes = db.prepare(query).all(...params);
    notes.forEach(n => { n.tags = getTagsForNote(n.id); });
    return notes;
  },

  update(id, user_id, { titre, contenu }) {
    db.prepare(`
      UPDATE notes
      SET titre = COALESCE(?, titre),
          contenu = COALESCE(?, contenu),
          date_modification = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(titre ?? null, contenu ?? null, id, user_id);
    return Note.findById(id, user_id);
  },

  toggleFavori(id, user_id) {
    db.prepare(`
      UPDATE notes SET favori = NOT favori, date_modification = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, user_id);
    return Note.findById(id, user_id);
  },

  togglePin(id, user_id) {
    db.prepare(`
      UPDATE notes SET epingle = NOT epingle, date_modification = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, user_id);
    return Note.findById(id, user_id);
  },

  moveToTrash(id, user_id) {
    db.prepare(`
      UPDATE notes SET supprime = 1, date_suppression = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, user_id);
    return Note.findById(id, user_id);
  },

  restore(id, user_id) {
    db.prepare(`
      UPDATE notes SET supprime = 0, date_suppression = NULL, date_modification = CURRENT_TIMESTAMP
      WHERE id = ? AND user_id = ?
    `).run(id, user_id);
    return Note.findById(id, user_id);
  },

  deleteForever(id, user_id) {
    const info = db.prepare(`
      DELETE FROM notes WHERE id = ? AND user_id = ?
    `).run(id, user_id);
    return info.changes > 0;
  },

  addTag(noteId, user_id, tagNom) {
    let tag = db.prepare('SELECT * FROM tags WHERE nom = ? AND user_id = ?').get(tagNom, user_id);
    if (!tag) {
      const info = db.prepare('INSERT INTO tags (nom, user_id) VALUES (?, ?)').run(tagNom, user_id);
      tag = { id: info.lastInsertRowid, nom: tagNom };
    }
    db.prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)').run(noteId, tag.id);
    return tag;
  },

  removeTag(noteId, tagId) {
    db.prepare('DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?').run(noteId, tagId);
  },

  stats(user_id) {
    const total = db.prepare('SELECT COUNT(*) c FROM notes WHERE user_id = ? AND supprime = 0').get(user_id).c;
    const favoris = db.prepare('SELECT COUNT(*) c FROM notes WHERE user_id = ? AND supprime = 0 AND favori = 1').get(user_id).c;
    const corbeille = db.prepare('SELECT COUNT(*) c FROM notes WHERE user_id = ? AND supprime = 1').get(user_id).c;
    return { total, favoris, corbeille };
  },
};

module.exports = Note;
