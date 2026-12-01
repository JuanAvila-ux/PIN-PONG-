// Optional MongoDB API client. It stays inactive until a API base URL is configured.
const PingpongApi = (() => {
  const meta = document.querySelector('meta[name="api-base"]');
  const configuredBase = (meta?.content || '').trim().replace(/\/$/, '');
  let base = '';
  if (configuredBase) {
    try {
      const url = new URL(configuredBase, window.location.href);
      const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
      if (!url.username && !url.password && !url.search && !url.hash &&
        (url.protocol === 'https:' || (url.protocol === 'http:' && isLoopback))) {
        base = url.toString().replace(/\/$/, '');
      } else {
        console.error('API deshabilitada: configura HTTPS; HTTP solo se permite en localhost durante desarrollo.');
      }
    } catch (error) {
      console.error('API deshabilitada: la URL configurada no es válida.', error);
    }
  }
  const tokenKey = 'pingpong-manager-token';

  const request = async (path, options = {}) => {
    if (!base) throw new Error('API no configurada');
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = localStorage.getItem(tokenKey);
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${base}${path}`, { ...options, headers });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || `Error HTTP ${response.status}`);
    return body;
  };

  return {
    enabled: Boolean(base),
    async login(email, password) {
      const result = await request('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      localStorage.setItem(tokenKey, result.token);
      return result.user;
    },
    logout() {
      localStorage.removeItem(tokenKey);
    },
    me: () => request('/api/me'),
    snapshot: () => request('/api/club/snapshot'),
    save(collection, item, method = 'POST') {
      const id = item.id ? `/${encodeURIComponent(item.id)}` : '';
      return request(`/api/${collection}${id}`, {
        method,
        body: JSON.stringify(item)
      });
    },
    remove(collection, id) {
      return request(`/api/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE' });
    }
  };
})();
