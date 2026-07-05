const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();

const User = require('../models/User');
const { requireAuth } = require('../middlewares/authMiddleware');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const SALT_ROUNDS = 10;

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, nom: user.nom },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

const AVATAR_COLORS = ['#7c5cff', '#ff6b6b', '#22c55e', '#f59e0b', '#06b6d4', '#ec4899'];

router.post('/register', async (req, res) => {
  try {
    const { nom, email, password } = req.body;

    if (!nom || !email || !password) {
      return res.status(400).json({ success: false, message: 'Nom, email et mot de passe sont requis.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
    }
    if (User.emailExists(email)) {
      return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé.' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const avatar_couleur = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
    const user = User.create({ nom, email, password_hash, avatar_couleur });

    const token = generateToken(user);
    res.cookie('mynotes_token', token, cookieOptions());

    res.status(201).json({ success: true, message: 'Compte créé avec succès.', user });
  } catch (err) {
    console.error('Erreur register:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de l\'inscription.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email et mot de passe requis.' });
    }

    const user = User.findByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects.' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects.' });
    }

    const token = generateToken(user);
    res.cookie('mynotes_token', token, cookieOptions());

    delete user.password_hash;
    res.json({ success: true, message: 'Connexion réussie.', user });
  } catch (err) {
    console.error('Erreur login:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la connexion.' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('mynotes_token', cookieOptions());
  res.json({ success: true, message: 'Déconnexion réussie.' });
});

router.get('/me', requireAuth, (req, res) => {
  const user = User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'Utilisateur introuvable.' });
  }
  res.json({ success: true, user });
});

router.put('/me', requireAuth, (req, res) => {
  try {
    const { nom, email, avatar_photo } = req.body;

    if (nom !== undefined && !nom.trim()) {
      return res.status(400).json({ success: false, message: 'Le nom ne peut pas être vide.' });
    }

    if (email !== undefined) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
      }
      if (User.emailExists(email, req.user.id)) {
        return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé par un autre compte.' });
      }
    }

    if (avatar_photo !== undefined && avatar_photo !== null) {
      if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(avatar_photo)) {
        return res.status(400).json({ success: false, message: 'Format de photo invalide.' });
      }
      if (avatar_photo.length > 1.5 * 1024 * 1024) {
        return res.status(413).json({ success: false, message: 'Photo trop volumineuse (1 Mo maximum).' });
      }
    }

    const user = User.updateProfile(req.user.id, {
      nom: nom !== undefined ? nom.trim() : undefined,
      email: email !== undefined ? email.trim() : undefined,
      avatar_photo: avatar_photo !== undefined ? avatar_photo : undefined,
    });

    const token = generateToken(user);
    res.cookie('mynotes_token', token, cookieOptions());

    res.json({ success: true, message: 'Profil mis à jour.', user });
  } catch (err) {
    console.error('Erreur update profile:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur lors de la mise à jour du profil.' });
  }
});

router.delete('/me/photo', requireAuth, (req, res) => {
  const user = User.removePhoto(req.user.id);
  res.json({ success: true, message: 'Photo de profil supprimée.', user });
});

router.put('/me/password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Mot de passe actuel et nouveau mot de passe requis.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.' });
    }

    const fullUser = User.findByIdWithPassword(req.user.id);
    const valid = await bcrypt.compare(currentPassword, fullUser.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect.' });
    }

    const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    User.updatePassword(req.user.id, password_hash);

    res.json({ success: true, message: 'Mot de passe mis à jour.' });
  } catch (err) {
    console.error('Erreur update password:', err);
    res.status(500).json({ success: false, message: 'Erreur serveur lors du changement de mot de passe.' });
  }
});

module.exports = router;
