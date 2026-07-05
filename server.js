require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');

const { initDatabase } = require('./config/db');

initDatabase();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
      },
    },
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/css', express.static(path.join(__dirname, 'public/css')));
app.use('/js', express.static(path.join(__dirname, 'public/js')));
app.use('/assets', express.static(path.join(__dirname, 'public/assets')));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/notes', require('./routes/notes'));
app.use('/api/historique', require('./routes/historique'));
app.use('/api/tags', require('./routes/tags'));

const VIEWS_DIR = path.join(__dirname, 'views');

app.get('/', (req, res) => res.sendFile(path.join(VIEWS_DIR, 'index.html')));
app.get('/login', (req, res) => res.sendFile(path.join(VIEWS_DIR, 'login.html')));
app.get('/register', (req, res) => res.sendFile(path.join(VIEWS_DIR, 'register.html')));
app.get('/profile', (req, res) => res.sendFile(path.join(VIEWS_DIR, 'profile.html')));

app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'Route API introuvable.' });
});

app.use((req, res) => {
  res.sendFile(path.join(VIEWS_DIR, 'index.html'));
});

app.use((err, req, res, next) => {
  console.error('Erreur non gérée:', err);
  res.status(500).json({ success: false, message: 'Erreur interne du serveur.' });
});

app.listen(PORT, () => {
  console.log(`                       
   http://localhost:${PORT}                         
  `);
});
