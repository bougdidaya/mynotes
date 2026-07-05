const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || './database/database.db';

const dbDir = path.dirname(path.resolve(DB_PATH));
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new DatabaseSync(path.resolve(DB_PATH));

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

function initDatabase() {
  db.exec(`
    -- ---------------------------------------------------------------
    -- Table des utilisateurs
    -- ---------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS users (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      nom            TEXT NOT NULL,
      email          TEXT NOT NULL UNIQUE,
      password_hash  TEXT NOT NULL,
      avatar_couleur TEXT DEFAULT '#7c5cff',
      avatar_photo   TEXT,
      date_creation  DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- ---------------------------------------------------------------
    -- Table des notes
    -- ---------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS notes (
      id                INTEGER PRIMARY KEY AUTOINCREMENT,
      titre             TEXT NOT NULL,
      contenu           TEXT DEFAULT '',
      favori            INTEGER NOT NULL DEFAULT 0,
      epingle           INTEGER NOT NULL DEFAULT 0,
      supprime          INTEGER NOT NULL DEFAULT 0,
      user_id           INTEGER NOT NULL,
      date_creation     DATETIME DEFAULT CURRENT_TIMESTAMP,
      date_modification DATETIME DEFAULT CURRENT_TIMESTAMP,
      date_suppression  DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- ---------------------------------------------------------------
    -- Table des tags
    -- ---------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS tags (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      nom     TEXT NOT NULL,
      couleur TEXT DEFAULT '#7c5cff',
      user_id INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(nom, user_id)
    );

    -- ---------------------------------------------------------------
    -- Table de liaison notes <-> tags (many-to-many)
    -- ---------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS note_tags (
      note_id INTEGER NOT NULL,
      tag_id  INTEGER NOT NULL,
      PRIMARY KEY (note_id, tag_id),
      FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id)  REFERENCES tags(id)  ON DELETE CASCADE
    );

    -- ---------------------------------------------------------------
    -- Table d'historique (journal des actions sur les notes)
    -- ---------------------------------------------------------------
    CREATE TABLE IF NOT EXISTS historique (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      note_id  INTEGER NOT NULL,
      user_id  INTEGER NOT NULL,
      action   TEXT NOT NULL,
      detail   TEXT,
      date     DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- ---------------------------------------------------------------
    -- Index pour accélérer les recherches fréquentes
    -- ---------------------------------------------------------------
    CREATE INDEX IF NOT EXISTS idx_notes_user     ON notes(user_id);
    CREATE INDEX IF NOT EXISTS idx_notes_supprime ON notes(supprime);
    CREATE INDEX IF NOT EXISTS idx_notes_favori    ON notes(favori);
    CREATE INDEX IF NOT EXISTS idx_tags_user       ON tags(user_id);
    CREATE INDEX IF NOT EXISTS idx_historique_note ON historique(note_id);
  `);

  runMigrations();

  console.log(' Base de données SQLite initialisée avec succès.');
}

function runMigrations() {
  const userColumns = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (!userColumns.includes('avatar_photo')) {
    db.exec('ALTER TABLE users ADD COLUMN avatar_photo TEXT;');
    console.log(' Migration appliquée : colonne "avatar_photo" ajoutée à la table users.');
  }

  const noteColumns = db.prepare('PRAGMA table_info(notes)').all().map(c => c.name);
  if (!noteColumns.includes('epingle')) {
    db.exec('ALTER TABLE notes ADD COLUMN epingle INTEGER NOT NULL DEFAULT 0;');
    console.log(' Migration appliquée : colonne "epingle" ajoutée à la table notes.');
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_notes_epingle ON notes(epingle);');
}

module.exports = { db, initDatabase };
