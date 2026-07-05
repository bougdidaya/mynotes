const state = {
  user: null,
  view: 'accueil',
  notes: [],
  search: '',
  sort: 'recent',
  activeTags: [],
  allTags: [],
  editingNoteId: null,
  editingTags: [],
};

const els = {};

const ICONS = {
  restore: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 4 3 9 8 9"/></svg>',
  close: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  star: (filled) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
  pin: (filled) => `<svg width="15" height="15" viewBox="0 0 24 24" fill="${filled ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="17" x2="12" y2="22"/><path d="M5 17h14l-1.4-1.4c-.4-.4-.6-.9-.6-1.4V9a5 5 0 0 0-10 0v5.2c0 .5-.2 1-.6 1.4L5 17Z"/></svg>`,
};

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr.replace(' ', 'T'));
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

function timeAgo(dateStr) {
  const d = new Date(dateStr.replace(' ', 'T'));
  const diffMs = Date.now() - d.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return formatDate(dateStr);
}

function excerptFrom(html) {
  return (html || '').slice(0, 240);
}

function stripMarkdownSyntax(text) {
  return (text || '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-*]\s+/gm, '');
}

function highlightMatch(escapedText, rawSearchTerm) {
  if (!rawSearchTerm || !rawSearchTerm.trim()) return escapedText;
  const escapedTerm = escapeHtml(rawSearchTerm.trim()).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escapedTerm) return escapedText;
  const regex = new RegExp(`(${escapedTerm})`, 'gi');
  return escapedText.replace(regex, '<mark>$1</mark>');
}

function showToast(message, type = 'default') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

async function initApp() {
  const user = await AuthAPI.me();
  if (!user) {
    window.location.href = '/login';
    return;
  }
  state.user = user;

  cacheEls();
  renderUserChrome();
  bindGlobalEvents();

  window.addEventListener('hashchange', handleRoute);
  loadTags();
  handleRoute();
}

function cacheEls() {
  els.notesGrid = document.getElementById('notes-grid');
  els.searchInput = document.getElementById('search-input');
  els.searchClear = document.getElementById('search-clear');
  els.sortSelect = document.getElementById('sort-select');
  els.sectionTitle = document.getElementById('section-title');
  els.sectionSubtitle = document.getElementById('section-subtitle');
  els.tagList = document.getElementById('sidebar-tags');
  els.sidebar = document.querySelector('.sidebar');
  els.filtersBar = document.getElementById('filters-bar');
  els.resultsCount = document.getElementById('results-count');
  els.activeTagPills = document.getElementById('active-tag-pills');
  els.clearFiltersBtn = document.getElementById('clear-filters');
  els.statNumbers = {
    total: document.getElementById('stat-total'),
    favoris: document.getElementById('stat-favoris'),
    corbeille: document.getElementById('stat-corbeille'),
  };
  els.navLinks = document.querySelectorAll('.sidebar__link[data-view]');
  els.emptyTemplate = document.getElementById('empty-state-template');

  els.modalOverlay = document.getElementById('note-modal');
  els.modalTitleInput = document.getElementById('note-title-input');
  els.modalContentInput = document.getElementById('note-content-input');
  els.modalContentPreview = document.getElementById('note-content-preview');
  els.togglePreviewBtn = document.getElementById('toggle-preview-btn');
  els.modalPinBtn = document.getElementById('modal-pin-btn');
  els.exportMdBtn = document.getElementById('export-md-btn');
  els.modalTagsWrap = document.getElementById('tags-input-wrap');
  els.modalTagInput = document.getElementById('tag-input');
  els.modalMeta = document.getElementById('modal-meta');
  els.modalHeading = document.getElementById('modal-heading');
}

function renderUserChrome() {
  renderUserChromeShared(state.user);
}

function handleRoute() {
  const hash = window.location.hash.replace('#/', '') || 'accueil';
  state.view = ['accueil', 'favoris', 'corbeille'].includes(hash) ? hash : 'accueil';

  els.navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.view === state.view);
  });

  updateSectionHeading();
  loadNotes();
  loadStats();
}

function updateSectionHeading() {
  const headings = {
    accueil: { title: 'Votre flux éditorial', subtitle: 'Toutes vos notes actives, organisées comme un magazine.' },
    favoris: { title: 'Vos favoris', subtitle: 'Les idées que vous voulez garder à portée de main.' },
    corbeille: { title: 'Corbeille', subtitle: 'Les notes supprimées restent ici jusqu\u2019à suppression définitive.' },
  };
  const h = headings[state.view];
  if (els.sectionTitle) els.sectionTitle.textContent = h.title;
  if (els.sectionSubtitle) els.sectionSubtitle.textContent = h.subtitle;
}

async function loadNotes() {
  let result;
  if (state.view === 'corbeille') {
    result = await NotesAPI.trash(state.search);
  } else {
    result = await NotesAPI.list({
      search: state.search,
      favori: state.view === 'favoris' ? 'true' : '',
      tags: state.activeTags,
      sort: state.sort,
    });
  }
  state.notes = result.notes || [];
  renderNotes();
  renderFiltersBar();
}

async function loadTags() {
  const result = await TagsAPI.list();
  if (result.success) {
    state.allTags = result.tags;
    renderSidebarTags();
  }
}

async function loadStats() {
  const result = await NotesAPI.stats();
  if (!result.success) return;
  const { total, favoris, corbeille } = result.stats;
  if (els.statNumbers.total) els.statNumbers.total.textContent = total;
  if (els.statNumbers.favoris) els.statNumbers.favoris.textContent = favoris;
  if (els.statNumbers.corbeille) els.statNumbers.corbeille.textContent = corbeille;

  const heroTotal = document.getElementById('hero-total');
  const heroFavoris = document.getElementById('hero-favoris');
  if (heroTotal) heroTotal.textContent = total;
  if (heroFavoris) heroFavoris.textContent = favoris;
}

function renderSidebarTags() {
  if (!els.tagList) return;

  if (state.allTags.length === 0) {
    els.tagList.innerHTML = `<p style="font-size:0.78rem;color:var(--muted);padding:6px 12px;">Aucun tag pour l'instant</p>`;
    return;
  }

  els.tagList.innerHTML = state.allTags.map(t => `
    <div class="sidebar__tag-row">
      <button class="sidebar__link ${state.activeTags.includes(t.nom) ? 'active' : ''}" data-tag="${escapeHtml(t.nom)}">
        <span># ${escapeHtml(t.nom)}</span>
        <span class="count">${t.nb_notes}</span>
      </button>
      <button class="sidebar__tag-delete" data-delete-tag="${t.id}" data-tag-nom="${escapeHtml(t.nom)}" title="Supprimer ce tag">${ICONS.close}</button>
    </div>
  `).join('');
}

function renderFiltersBar() {
  if (!els.filtersBar) return;

  const hasFilters = !!state.search || state.activeTags.length > 0;
  els.filtersBar.classList.toggle('hidden', !hasFilters);
  if (!hasFilters) return;

  const count = state.notes.length;
  const label = state.search
    ? `${count} note${count !== 1 ? 's' : ''} trouvée${count !== 1 ? 's' : ''} pour "${escapeHtml(state.search)}"`
    : `${count} note${count !== 1 ? 's' : ''} trouvée${count !== 1 ? 's' : ''}`;
  els.resultsCount.textContent = label;

  els.activeTagPills.innerHTML = state.activeTags.map(nom => `
    <span class="tag-pill" data-remove-active-tag="${escapeHtml(nom)}" title="Retirer ce filtre">
      # ${escapeHtml(nom)} ${ICONS.close}
    </span>
  `).join('');
}

function renderNotes() {
  if (!els.notesGrid) return;

  if (state.notes.length === 0) {
    els.notesGrid.innerHTML = renderEmptyState();
    return;
  }

  els.notesGrid.innerHTML = state.notes.map((note, index) => renderNoteCard(note, index === 0 && state.view === 'accueil')).join('');
}

function renderEmptyState() {
  const hasFilters = !!state.search || state.activeTags.length > 0;

  if (hasFilters) {
    return `
      <div class="empty-state">
        <h3>Aucun résultat</h3>
        <p>Aucune note ne correspond à ${state.search ? `"${escapeHtml(state.search)}"` : 'ces tags'}. Essayez un autre terme ou effacez les filtres.</p>
        <button class="btn btn-ghost" id="empty-clear-filters">Effacer les filtres</button>
      </div>
    `;
  }

  const messages = {
    accueil: { title: 'Votre magazine est vide', text: 'Créez votre première note pour commencer à organiser vos idées.', cta: true },
    favoris: { title: 'Aucun favori pour le moment', text: 'Marquez une note comme favorite pour la retrouver ici.', cta: false },
    corbeille: { title: 'La corbeille est vide', text: 'Les notes supprimées apparaîtront ici.', cta: false },
  };
  const m = messages[state.view];
  return `
    <div class="empty-state">
      <h3>${m.title}</h3>
      <p>${m.text}</p>
      ${m.cta ? `<button class="btn btn-primary" data-action="new-note">+ Nouvelle note</button>` : ''}
    </div>
  `;
}

function renderNoteCard(note, featured) {
  const isTrash = state.view === 'corbeille';
  const tagsHtml = (note.tags || []).map(t => `<span class="tag-pill">${escapeHtml(t.nom)}</span>`).join('');
  const titleHtml = highlightMatch(escapeHtml(note.titre), state.search);
  const excerptHtml = highlightMatch(escapeHtml(excerptFrom(stripMarkdownSyntax(note.contenu))), state.search) || 'Aucun contenu pour le moment...';

  const actions = isTrash ? `
      <button class="icon-btn" data-action="restore" data-id="${note.id}" title="Restaurer">${ICONS.restore}</button>
      <button class="icon-btn danger" data-action="delete-forever" data-id="${note.id}" title="Supprimer définitivement">${ICONS.close}</button>
    ` : `
      <button class="icon-btn" data-action="edit" data-id="${note.id}" title="Modifier">${ICONS.edit}</button>
      <button class="icon-btn danger" data-action="trash" data-id="${note.id}" title="Mettre à la corbeille">${ICONS.trash}</button>
    `;

  return `
    <article class="note-card ${featured ? 'note-card--featured' : ''} ${note.epingle ? 'note-card--pinned' : ''}" data-id="${note.id}" ${isTrash ? '' : 'data-action="open"'}>
      <div class="note-card__top">
        <span class="note-card__date">${isTrash ? 'Supprimée ' + timeAgo(note.date_suppression) : timeAgo(note.date_modification)}</span>
        ${isTrash ? '' : `
          <div style="display:flex; gap:4px;">
            <button class="note-card__fav ${note.epingle ? 'is-active' : ''}" data-action="pin" data-id="${note.id}" title="${note.epingle ? 'Désépingler' : 'Épingler'}">${ICONS.pin(note.epingle)}</button>
            <button class="note-card__fav ${note.favori ? 'is-active' : ''}" data-action="favori" data-id="${note.id}" title="Favori">${ICONS.star(note.favori)}</button>
          </div>
        `}
      </div>
      <h3 class="note-card__title">${titleHtml}</h3>
      <p class="note-card__excerpt">${excerptHtml}</p>
      <div class="note-card__footer">
        <div class="note-card__tags">${tagsHtml}</div>
        <div class="note-card__actions">${actions}</div>
      </div>
    </article>
  `;
}

function openModal(note = null) {
  state.editingNoteId = note ? note.id : null;
  state.editingTags = note ? (note.tags || []).map(t => t.nom) : [];
  state.editingNotePinned = note ? !!note.epingle : false;

  els.modalHeading.textContent = note ? 'Modifier la note' : 'Nouvelle note';
  els.modalTitleInput.value = note ? note.titre : '';
  els.modalContentInput.value = note ? note.contenu : '';
  els.modalMeta.textContent = note ? `Modifiée ${timeAgo(note.date_modification)}` : 'Nouvelle note';

  els.modalPinBtn.classList.toggle('hidden', !note);
  els.modalPinBtn.classList.toggle('is-active', state.editingNotePinned);

  els.modalContentInput.classList.remove('hidden');
  els.modalContentPreview.classList.add('hidden');
  els.togglePreviewBtn.textContent = 'Aperçu';
  els.togglePreviewBtn.classList.remove('btn-toggle-active');

  renderTagChips();
  els.modalOverlay.classList.remove('hidden');
  setTimeout(() => els.modalTitleInput.focus(), 50);
}

function closeModal() {
  els.modalOverlay.classList.add('hidden');
  state.editingNoteId = null;
  state.editingTags = [];
}

function renderTagChips() {
  const chips = state.editingTags.map(tag => `
    <span class="tag-chip">
      # ${escapeHtml(tag)}
      <button type="button" data-remove-tag="${escapeHtml(tag)}">${ICONS.close}</button>
    </span>
  `).join('');
  els.modalTagsWrap.querySelectorAll('.tag-chip').forEach(c => c.remove());
  els.modalTagInput.insertAdjacentHTML('beforebegin', chips);
}

function commitPendingTag() {
  const val = els.modalTagInput.value.trim().replace(/,$/, '').trim();
  if (val && !state.editingTags.includes(val)) {
    state.editingTags.push(val);
    renderTagChips();
  }
  els.modalTagInput.value = '';
}

async function saveNote() {
  commitPendingTag();

  const titre = els.modalTitleInput.value.trim();
  const contenu = els.modalContentInput.value.trim();

  if (!titre) {
    showToast('Le titre est requis.', 'error');
    return;
  }

  const payload = { titre, contenu, tags: state.editingTags };
  const result = state.editingNoteId
    ? await NotesAPI.update(state.editingNoteId, payload)
    : await NotesAPI.create(payload);

  if (result.success) {
    showToast(state.editingNoteId ? 'Note mise à jour.' : 'Note créée.', 'success');
    closeModal();
    loadNotes();
    loadStats();
    loadTags();
  } else {
    showToast(result.message || 'Erreur lors de l\u2019enregistrement.', 'error');
  }
}

function bindGlobalEvents() {
  if (els.searchInput) {
    let debounceTimer;
    els.searchInput.addEventListener('input', () => {
      els.searchClear.classList.toggle('hidden', !els.searchInput.value);
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        state.search = els.searchInput.value.trim();
        loadNotes();
      }, 280);
    });
  }

  if (els.searchClear) {
    els.searchClear.addEventListener('click', () => {
      els.searchInput.value = '';
      els.searchClear.classList.add('hidden');
      state.search = '';
      loadNotes();
      els.searchInput.focus();
    });
  }

  if (els.sortSelect) {
    els.sortSelect.addEventListener('change', () => {
      state.sort = els.sortSelect.value;
      loadNotes();
    });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="toggle-sidebar"]')) {
      els.sidebar.classList.toggle('open');
    }
  });

  document.addEventListener('click', (e) => {
    const tagBtn = e.target.closest('[data-tag]');
    if (tagBtn) {
      const tag = tagBtn.dataset.tag;
      if (state.activeTags.includes(tag)) {
        state.activeTags = state.activeTags.filter(t => t !== tag);
      } else {
        state.activeTags.push(tag);
      }
      renderSidebarTags();
      loadNotes();
      return;
    }

    const removePill = e.target.closest('[data-remove-active-tag]');
    if (removePill) {
      const tag = removePill.dataset.removeActiveTag;
      state.activeTags = state.activeTags.filter(t => t !== tag);
      renderSidebarTags();
      loadNotes();
      return;
    }

    const deleteTagBtn = e.target.closest('[data-delete-tag]');
    if (deleteTagBtn) {
      e.stopPropagation();
      const tagId = deleteTagBtn.dataset.deleteTag;
      const tagNom = deleteTagBtn.dataset.tagNom;
      if (confirm(`Supprimer le tag "${tagNom}" ? Il sera retiré de toutes les notes concernées.`)) {
        TagsAPI.remove(tagId).then(() => {
          state.activeTags = state.activeTags.filter(t => t !== tagNom);
          loadTags();
          loadNotes();
        });
      }
      return;
    }

    if (e.target.closest('#clear-filters') || e.target.closest('#empty-clear-filters')) {
      state.search = '';
      state.activeTags = [];
      if (els.searchInput) els.searchInput.value = '';
      if (els.searchClear) els.searchClear.classList.add('hidden');
      renderSidebarTags();
      loadNotes();
      return;
    }
  });

  if (els.modalTagInput) {
    els.modalTagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ',') {
        e.preventDefault();
        commitPendingTag();
      }
    });
    els.modalTagInput.addEventListener('blur', () => {
      commitPendingTag();
    });
  }

  document.addEventListener('click', async (e) => {
    const removeTagBtn = e.target.closest('[data-remove-tag]');
    if (removeTagBtn) {
      state.editingTags = state.editingTags.filter(t => t !== removeTagBtn.dataset.removeTag);
      renderTagChips();
      return;
    }

    const newNoteBtn = e.target.closest('[data-action="new-note"]');
    if (newNoteBtn) { openModal(); return; }

    const closeModalBtn = e.target.closest('[data-action="close-modal"]');
    if (closeModalBtn) { closeModal(); return; }

    const saveBtn = e.target.closest('[data-action="save-note"]');
    if (saveBtn) { saveNote(); return; }

    const favBtn = e.target.closest('[data-action="favori"]');
    if (favBtn) {
      e.stopPropagation();
      await NotesAPI.toggleFavori(favBtn.dataset.id);
      loadNotes();
      loadStats();
      return;
    }

    const pinBtn = e.target.closest('[data-action="pin"]');
    if (pinBtn) {
      e.stopPropagation();
      await NotesAPI.togglePin(pinBtn.dataset.id);
      loadNotes();
      return;
    }

    const modalPinBtn = e.target.closest('[data-action="toggle-pin-modal"]');
    if (modalPinBtn && state.editingNoteId) {
      const result = await NotesAPI.togglePin(state.editingNoteId);
      if (result.success) {
        state.editingNotePinned = !!result.note.epingle;
        modalPinBtn.classList.toggle('is-active', state.editingNotePinned);
        loadNotes();
      }
      return;
    }

    const previewBtn = e.target.closest('#toggle-preview-btn');
    if (previewBtn) {
      const showingPreview = !els.modalContentPreview.classList.contains('hidden');
      if (showingPreview) {
        els.modalContentPreview.classList.add('hidden');
        els.modalContentInput.classList.remove('hidden');
        previewBtn.textContent = 'Aperçu';
        previewBtn.classList.remove('btn-toggle-active');
      } else {
        els.modalContentPreview.innerHTML = renderMarkdown(els.modalContentInput.value);
        els.modalContentPreview.classList.remove('hidden');
        els.modalContentInput.classList.add('hidden');
        previewBtn.textContent = 'Éditer';
        previewBtn.classList.add('btn-toggle-active');
      }
      return;
    }

    const exportBtn = e.target.closest('#export-md-btn');
    if (exportBtn) {
      const titre = els.modalTitleInput.value.trim() || 'note-sans-titre';
      const contenu = els.modalContentInput.value;
      const markdown = `# ${titre}\n\n${contenu}\n`;
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const slug = titre.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'note';
      const a = document.createElement('a');
      a.href = url;
      a.download = `${slug}.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return;
    }

    const trashBtn = e.target.closest('[data-action="trash"]');
    if (trashBtn) {
      e.stopPropagation();
      await NotesAPI.moveToTrash(trashBtn.dataset.id);
      showToast('Note déplacée vers la corbeille.', 'success');
      loadNotes();
      loadStats();
      loadTags();
      return;
    }

    const restoreBtn = e.target.closest('[data-action="restore"]');
    if (restoreBtn) {
      e.stopPropagation();
      await NotesAPI.restore(restoreBtn.dataset.id);
      showToast('Note restaurée.', 'success');
      loadNotes();
      loadStats();
      loadTags();
      return;
    }

    const deleteForeverBtn = e.target.closest('[data-action="delete-forever"]');
    if (deleteForeverBtn) {
      e.stopPropagation();
      if (confirm('Supprimer définitivement cette note ? Cette action est irréversible.')) {
        await NotesAPI.deleteForever(deleteForeverBtn.dataset.id);
        showToast('Note supprimée définitivement.', 'success');
        loadNotes();
        loadStats();
        loadTags();
      }
      return;
    }

    const editBtn = e.target.closest('[data-action="edit"]');
    if (editBtn) {
      e.stopPropagation();
      const result = await NotesAPI.get(editBtn.dataset.id);
      if (result.success) openModal(result.note);
      return;
    }

    const openCard = e.target.closest('[data-action="open"]');
    if (openCard && !e.target.closest('.note-card__actions') && !e.target.closest('.note-card__fav')) {
      const result = await NotesAPI.get(openCard.dataset.id);
      if (result.success) openModal(result.note);
      return;
    }

    if (e.target === els.modalOverlay) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    const modalOpen = els.modalOverlay && !els.modalOverlay.classList.contains('hidden');

    if (e.key === 'Escape') {
      if (modalOpen) {
        closeModal();
      } else if (document.activeElement === els.searchInput && els.searchInput.value) {
        els.searchInput.value = '';
        els.searchClear.classList.add('hidden');
        state.search = '';
        loadNotes();
        els.searchInput.blur();
      }
      return;
    }

    if (e.key === '/' && !modalOpen) {
      const tag = document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable;
      if (!isTyping && els.searchInput) {
        e.preventDefault();
        els.searchInput.focus();
      }
      return;
    }

    if (e.key === 'n' && !modalOpen) {
      const tag = document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement.isContentEditable;
      if (!isTyping && state.view !== 'corbeille') {
        e.preventDefault();
        openModal();
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', initApp);
