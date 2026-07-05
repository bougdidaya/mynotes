const express = require('express');
const router = express.Router();

const Historique = require('../models/Historique');
const { requireAuth } = require('../middlewares/authMiddleware');

router.use(requireAuth);

router.get('/', (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 50;
  const historique = Historique.findAllByUser(req.user.id, limit);
  res.json({ success: true, historique });
});

router.get('/:noteId', (req, res) => {
  const historique = Historique.findByNote(req.params.noteId, req.user.id);
  res.json({ success: true, historique });
});

module.exports = router;
