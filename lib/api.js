// Simple API client
async function req(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || 'Request failed');
  return data;
}

export const api = {
  seed: () => req('/api/seed', { method: 'POST' }),
  login: (email, password) => req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (data) => req('/api/auth/signup', { method: 'POST', body: JSON.stringify(data) }),
  dashboardStats: () => req('/api/dashboard/stats'),
  clients: {
    list: () => req('/api/clients'),
    create: (data) => req('/api/clients', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => req('/api/clients/' + id, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id) => req('/api/clients/' + id, { method: 'DELETE' }),
  },
  projects: {
    list: () => req('/api/projects'),
    get: (id) => req('/api/projects/' + id),
    create: (data) => req('/api/projects', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => req('/api/projects/' + id, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id) => req('/api/projects/' + id, { method: 'DELETE' }),
    versions: (id) => req('/api/projects/' + id + '/versions'),
    restore: (id, vid) => req('/api/projects/' + id + '/versions/' + vid + '/restore', { method: 'POST' }),
    renameVersion: (id, vid, label) => req('/api/projects/' + id + '/versions/' + vid, { method: 'PATCH', body: JSON.stringify({ label }) }),
  },
  materials: {
    list: () => req('/api/materials'),
    create: (data) => req('/api/materials', { method: 'POST', body: JSON.stringify(data) }),
    update: (id, data) => req('/api/materials/' + id, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id) => req('/api/materials/' + id, { method: 'DELETE' }),
  },
  ai: (message, context, imageBase64) => req('/api/ai/chat', { method: 'POST', body: JSON.stringify({ message, context, imageBase64 }) }),
  search: (q) => req('/api/search?q=' + encodeURIComponent(q)),
  photos: {
    list: () => req('/api/ai/photos'),
    save: (data) => req('/api/ai/photos', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => req('/api/ai/photos/' + id, { method: 'DELETE' }),
  },
  portal: {
    get: (id) => req('/api/portal/' + id),
    approve: (id, data) => req('/api/portal/' + id + '/approve', { method: 'POST', body: JSON.stringify(data || {}) }),
  },
};
