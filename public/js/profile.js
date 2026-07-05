const ACTION_LABELS = {
  creation: 'a créé la note',
  modification: 'a modifié la note',
  suppression: 'a déplacé vers la corbeille',
  restauration: 'a restauré la note',
  suppression_definitive: 'a supprimé définitivement la note',
  ajout_favori: 'a ajouté aux favoris',
  retrait_favori: 'a retiré des favoris',
  ajout_epingle: 'a épinglé la note',
  retrait_epingle: 'a désépinglé la note',
};

function timeAgoProfile(dateStr) {
  const d = new Date(dateStr.replace(' ', 'T'));
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

let currentUser = null;

function resizeImageToDataUrl(file, maxSize = 320, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Image invalide.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function showMsg(el, message, isError = true) {
  el.textContent = message;
  el.style.display = 'block';
  if (isError) el.classList.add('visible');
}
function hideMsg(el) {
  el.style.display = 'none';
  el.classList.remove('visible');
}

function updatePhotoButtons(user) {
  const uploadBtn = document.getElementById('btn-upload-photo');
  const removeBtn = document.getElementById('btn-remove-photo');
  if (user.avatar_photo) {
    uploadBtn.textContent = 'Changer la photo';
    removeBtn.classList.remove('hidden');
  } else {
    uploadBtn.textContent = 'Charger une photo';
    removeBtn.classList.add('hidden');
  }
}

async function initProfile() {
  try {
    currentUser = await AuthAPI.me();
    if (!currentUser) { window.location.href = '/login'; return; }

    renderUserChromeShared(currentUser);
    updatePhotoButtons(currentUser);
    document.getElementById('profile-nom').value = currentUser.nom;
    document.getElementById('profile-email').value = currentUser.email;

    const statsResult = await NotesAPI.stats();
    if (statsResult.success) {
      document.getElementById('p-stat-total').textContent = statsResult.stats.total;
      document.getElementById('p-stat-favoris').textContent = statsResult.stats.favoris;
      document.getElementById('p-stat-corbeille').textContent = statsResult.stats.corbeille;
    }

    const histResult = await HistoriqueAPI.list(30);
    const listEl = document.getElementById('history-list');
    if (!histResult.success || histResult.historique.length === 0) {
      listEl.innerHTML = '<p style="color:var(--muted);">Aucune activité pour le moment.</p>';
      return;
    }

    listEl.innerHTML = histResult.historique.map(h => `
      <div class="history-item">
        <span class="dot"></span>
        <span class="detail"><strong>${(ACTION_LABELS[h.action] || h.action)}</strong> — ${h.note_titre ? h.note_titre : ''}</span>
        <span class="time">${timeAgoProfile(h.date)}</span>
      </div>
    `).join('');
  } catch (err) {
    const banner = document.getElementById('global-error');
    banner.textContent = 'Erreur au chargement du profil : ' + err.message + ' (ouvrez la console du navigateur avec F12 pour plus de détails)';
    banner.classList.add('visible');
    console.error('initProfile error:', err);
  }
}

const profileForm = document.getElementById('profile-form');
const profileMsg = document.getElementById('profile-msg');
const profileSuccess = document.getElementById('profile-success');

profileForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMsg(profileMsg);
  hideMsg(profileSuccess);

  const nom = document.getElementById('profile-nom').value.trim();
  const email = document.getElementById('profile-email').value.trim();

  const result = await AuthAPI.updateProfile({ nom, email });
  if (result.success) {
    currentUser = result.user;
    renderUserChromeShared(currentUser);
    showMsg(profileSuccess, 'Profil mis à jour avec succès.', false);
  } else {
    showMsg(profileMsg, result.message || 'Une erreur est survenue.');
  }
});

const photoInput = document.getElementById('photo-input');
document.getElementById('btn-upload-photo').addEventListener('click', () => photoInput.click());

photoInput.addEventListener('change', async () => {
  const file = photoInput.files[0];
  if (!file) return;
  hideMsg(profileMsg);
  hideMsg(profileSuccess);

  try {
    const dataUrl = await resizeImageToDataUrl(file);
    const result = await AuthAPI.updateProfile({ avatar_photo: dataUrl });
    if (result.success) {
      currentUser = result.user;
      renderUserChromeShared(currentUser);
      updatePhotoButtons(currentUser);
      showMsg(profileSuccess, 'Photo de profil mise à jour.', false);
    } else {
      showMsg(profileMsg, result.message || 'Impossible de mettre à jour la photo.');
    }
  } catch (err) {
    showMsg(profileMsg, err.message || 'Erreur lors du traitement de l\u2019image.');
  }
  photoInput.value = '';
});

document.getElementById('btn-remove-photo').addEventListener('click', async () => {
  hideMsg(profileMsg);
  hideMsg(profileSuccess);
  const result = await AuthAPI.removePhoto();
  if (result.success) {
    currentUser = result.user;
    renderUserChromeShared(currentUser);
    updatePhotoButtons(currentUser);
    showMsg(profileSuccess, 'Photo de profil retirée.', false);
  }
});

const passwordForm = document.getElementById('password-form');
const passwordMsg = document.getElementById('password-msg');
const passwordSuccess = document.getElementById('password-success');

passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideMsg(passwordMsg);
  hideMsg(passwordSuccess);

  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;

  const result = await AuthAPI.changePassword(currentPassword, newPassword);
  if (result.success) {
    showMsg(passwordSuccess, 'Mot de passe mis à jour avec succès.', false);
    passwordForm.reset();
  } else {
    showMsg(passwordMsg, result.message || 'Une erreur est survenue.');
  }
});

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="toggle-sidebar"]')) {
    document.querySelector('.sidebar').classList.toggle('open');
  }
});

document.addEventListener('DOMContentLoaded', initProfile);
