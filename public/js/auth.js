function initialsFromName(nom) {
  if (!nom) return '?';
  return nom.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}

function renderAvatar(el, user) {
  if (!el || !user) return;
  el.style.background = user.avatar_couleur || '#7c5cff';
  if (user.avatar_photo) {
    el.innerHTML = `<img src="${user.avatar_photo}" alt="Photo de profil" />`;
  } else {
    el.innerHTML = '';
    el.textContent = initialsFromName(user.nom);
  }
}

function renderUserChromeShared(user) {
  document.querySelectorAll('[data-user-name]').forEach(el => (el.textContent = user.nom));
  document.querySelectorAll('[data-user-email]').forEach(el => (el.textContent = user.email));
  document.querySelectorAll('[data-user-avatar]').forEach(el => renderAvatar(el, user));
}

const AuthAPI = {
  async register(nom, email, password) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ nom, email, password }),
    });
    return res.json();
  },

  async login(email, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });
    return res.json();
  },

  async logout() {
    const res = await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    return res.json();
  },

  async me() {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.user || null;
  },

  async updateProfile({ nom, email, avatar_photo } = {}) {
    const res = await fetch('/api/auth/me', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ nom, email, avatar_photo }),
    });
    return res.json();
  },

  async removePhoto() {
    const res = await fetch('/api/auth/me/photo', { method: 'DELETE', credentials: 'include' });
    return res.json();
  },

  async changePassword(currentPassword, newPassword) {
    const res = await fetch('/api/auth/me/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return res.json();
  },
};

function showFormError(formEl, message) {
  const errorBox = formEl.querySelector('.form-error');
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.add('visible');
}

function hideFormError(formEl) {
  const errorBox = formEl.querySelector('.form-error');
  if (!errorBox) return;
  errorBox.classList.remove('visible');
}

const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormError(loginForm);

    const email = loginForm.email.value.trim();
    const password = loginForm.password.value;
    const submitBtn = loginForm.querySelector('button[type="submit"]');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Connexion...';

    const result = await AuthAPI.login(email, password);

    if (result.success) {
      window.location.href = '/';
    } else {
      showFormError(loginForm, result.message || 'Une erreur est survenue.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Se connecter';
    }
  });
}

const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideFormError(registerForm);

    const nom = registerForm.nom.value.trim();
    const email = registerForm.email.value.trim();
    const password = registerForm.password.value;
    const passwordConfirm = registerForm.passwordConfirm.value;
    const submitBtn = registerForm.querySelector('button[type="submit"]');

    if (password !== passwordConfirm) {
      showFormError(registerForm, 'Les mots de passe ne correspondent pas.');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Création du compte...';

    const result = await AuthAPI.register(nom, email, password);

    if (result.success) {
      window.location.href = '/';
    } else {
      showFormError(registerForm, result.message || 'Une erreur est survenue.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Créer mon compte';
    }
  });
}

document.addEventListener('click', async (e) => {
  const logoutBtn = e.target.closest('[data-action="logout"]');
  if (!logoutBtn) return;
  await AuthAPI.logout();
  window.location.href = '/login';
});
