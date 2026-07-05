const express = require('express');
const router = express.Router();

const Tag = require('../models/Tag');
const { requireAuth } = require('../middlewares/authMiddleware');

router.use(requireAuth);

router.get('/', (req, res) => {
  const tags = Tag.findAllByUser(req.user.id);
  res.json({ success: true, tags });
});

router.put('/:id', (req, res) => {
  const { nom } = req.body;
  if (!nom || !nom.trim()) {
    return res.status(400).json({ success: false, message: 'Le nom du tag est requis.' });
  }
  const result = Tag.rename(req.params.id, req.user.id, nom.trim());
  if (!result.success) {
    return res.status(409).json(result);
  }
  res.json(result);
});

router.delete('/:id', (req, res) => {
  const deleted = Tag.delete(req.params.id, req.user.id);
  res.json({ success: deleted, message: deleted ? 'Tag supprimé.' : 'Tag introuvable.' });
});

module.exports = router;
