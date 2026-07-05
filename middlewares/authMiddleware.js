const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function requireAuth(req, res, next) {
  try {
    const token = req.cookies?.mynotes_token;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Non authentifié. Veuillez vous connecter.' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Session invalide ou expirée.' });
  }
}

function optionalAuth(req, res, next) {
  try {
    const token = req.cookies?.mynotes_token;
    if (token) {
      req.user = jwt.verify(token, JWT_SECRET);
    }
  } catch (err) {
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
