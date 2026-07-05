const NotesAPI = {
  async list({ search = '', favori = '', tags = [], sort = '' } = {}) {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (favori) params.set('favori', favori);
    if (tags && tags.length) params.set('tags', tags.join(','));
    if (sort) params.set('sort', sort);

    const res = await fetch(`/api/notes?${params.toString()}`, { credentials: 'include' });
    return res.json();
  },

  async get(id) {
    const res = await fetch(`/api/notes/${id}`, { credentials: 'include' });
    return res.json();
  },

  async create({ titre, contenu, tags }) {
    const res = await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ titre, contenu, tags }),
    });
    return res.json();
  },

  async update(id, { titre, contenu, tags }) {
    const res = await fetch(`/api/notes/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ titre, contenu, tags }),
    });
    return res.json();
  },

  async toggleFavori(id) {
    const res = await fetch(`/api/notes/${id}/favori`, { method: 'PATCH', credentials: 'include' });
    return res.json();
  },

  async togglePin(id) {
    const res = await fetch(`/api/notes/${id}/epingle`, { method: 'PATCH', credentials: 'include' });
    return res.json();
  },

  async moveToTrash(id) {
    const res = await fetch(`/api/notes/${id}`, { method: 'DELETE', credentials: 'include' });
    return res.json();
  },

  async restore(id) {
    const res = await fetch(`/api/notes/${id}/restaurer`, { method: 'PATCH', credentials: 'include' });
    return res.json();
  },

  async deleteForever(id) {
    const res = await fetch(`/api/notes/${id}/definitif`, { method: 'DELETE', credentials: 'include' });
    return res.json();
  },

  async trash(search = '') {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await fetch(`/api/notes/corbeille${params}`, { credentials: 'include' });
    return res.json();
  },

  async stats() {
    const res = await fetch('/api/notes/stats', { credentials: 'include' });
    return res.json();
  },
};

const HistoriqueAPI = {
  async list(limit = 50) {
    const res = await fetch(`/api/historique?limit=${limit}`, { credentials: 'include' });
    return res.json();
  },
};

const TagsAPI = {
  async list() {
    const res = await fetch('/api/tags', { credentials: 'include' });
    return res.json();
  },

  async rename(id, nom) {
    const res = await fetch(`/api/tags/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ nom }),
    });
    return res.json();
  },

  async remove(id) {
    const res = await fetch(`/api/tags/${id}`, { method: 'DELETE', credentials: 'include' });
    return res.json();
  },
};
