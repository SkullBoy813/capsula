async function request(path, options = {}) {
  const response = await fetch(`/api/admin${path}`, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Não foi possível falar com o servidor.');
  return data;
}

export const adminApi = {
  me: () => request('/me'),
  login: (email, password) => request('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  }),
  logout: () => request('/logout', { method: 'POST' }),
  orders: (params = {}) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== '' && value != null) search.set(key, value);
    });
    const query = search.toString();
    return request(`/orders${query ? `?${query}` : ''}`);
  },
  order: (id) => request(`/orders/${id}`),
  updateStatus: (id, status) => request(`/orders/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  }),
  stats: () => request('/stats'),
  settings: () => request('/settings'),
  saveSettings: (settings) => request('/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }),
};
