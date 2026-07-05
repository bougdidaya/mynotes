const express = require('express');
const router = express.Router();

const Note = require('../models/Note');
const Historique = require('../models/Historique');
const { requireAuth } = require('../middlewares/authMiddleware');

router.use(requireAuth);

router.get('/corbeille', (req, res) => {
  const notes = Note.findTrash(req.user.id, { search: req.query.search });
  res.json({ success: true, notes });
});

router.get('/stats', (req, res) => {
  res.json({ success: true, stats: Note.stats(req.user.id) });
});

router.get('/', (req, res) => {
  const { search, favori, tags, sort } = req.query;
  const tagsArray = tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [];
  const notes = Note.findAll(req.user.id, { search, favori, tags: tagsArray, sort });
  res.json({ success: true, notes });
});

router.get('/:id', (req, res) => {
  const note = Note.findById(req.params.id, req.user.id);
  if (!note) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  res.json({ success: true, note });
});

router.post('/', (req, res) => {
  const { titre, contenu, tags } = req.body;
  if (!titre || !titre.trim()) {
    return res.status(400).json({ success: false, message: 'Le titre est requis.' });
  }

  const note = Note.create({ titre: titre.trim(), contenu: contenu || '', user_id: req.user.id });

  if (Array.isArray(tags)) {
    tags.forEach(tagNom => {
      if (tagNom && tagNom.trim()) Note.addTag(note.id, req.user.id, tagNom.trim());
    });
  }

  Historique.log(note.id, req.user.id, 'creation', `Note "${note.titre}" créée`);
  const noteAvecTags = Note.findById(note.id, req.user.id);
  res.status(201).json({ success: true, note: noteAvecTags });
});

router.put('/:id', (req, res) => {
  const { titre, contenu, tags } = req.body;
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }

  const note = Note.update(req.params.id, req.user.id, { titre, contenu });

  if (Array.isArray(tags)) {
    existing.tags.forEach(t => Note.removeTag(note.id, t.id));
    tags.forEach(tagNom => {
      if (tagNom && tagNom.trim()) Note.addTag(note.id, req.user.id, tagNom.trim());
    });
  }

  Historique.log(note.id, req.user.id, 'modification', `Note "${note.titre}" modifiée`);
  const noteAvecTags = Note.findById(note.id, req.user.id);
  res.json({ success: true, note: noteAvecTags });
});

router.patch('/:id/favori', (req, res) => {
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  const note = Note.toggleFavori(req.params.id, req.user.id);
  Historique.log(note.id, req.user.id, note.favori ? 'ajout_favori' : 'retrait_favori', `Note "${note.titre}"`);
  res.json({ success: true, note });
});

router.patch('/:id/epingle', (req, res) => {
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  const note = Note.togglePin(req.params.id, req.user.id);
  Historique.log(note.id, req.user.id, note.epingle ? 'ajout_epingle' : 'retrait_epingle', `Note "${note.titre}"`);
  res.json({ success: true, note });
});

router.patch('/:id/restaurer', (req, res) => {
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  const note = Note.restore(req.params.id, req.user.id);
  Historique.log(note.id, req.user.id, 'restauration', `Note "${note.titre}" restaurée`);
  res.json({ success: true, note });
});

router.delete('/:id/definitif', (req, res) => {
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  Historique.log(existing.id, req.user.id, 'suppression_definitive', `Note "${existing.titre}" supprimée définitivement`);
  const deleted = Note.deleteForever(req.params.id, req.user.id);
  res.json({ success: deleted, message: deleted ? 'Note supprimée définitivement.' : 'Suppression impossible.' });
});

router.delete('/:id', (req, res) => {
  const existing = Note.findById(req.params.id, req.user.id);
  if (!existing) {
    return res.status(404).json({ success: false, message: 'Note introuvable.' });
  }
  const note = Note.moveToTrash(req.params.id, req.user.id);
  Historique.log(note.id, req.user.id, 'suppression', `Note "${note.titre}" déplacée vers la corbeille`);
  res.json({ success: true, note });
});

module.exports = router;
