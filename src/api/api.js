const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const tokenStore = {
  get access() { return localStorage.getItem('ecolanka_token'); },
  get refresh() { return localStorage.getItem('ecolanka_refresh'); },
  set(session) {
    localStorage.setItem('ecolanka_token', session.access_token);
    localStorage.setItem('ecolanka_refresh', session.refresh_token);
  },
  clear() {
    localStorage.removeItem('ecolanka_token');
    localStorage.removeItem('ecolanka_refresh');
    localStorage.removeItem('ecolanka_user');
  },
};

async function rawRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && tokenStore.access) headers.Authorization = `Bearer ${tokenStore.access}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch { /* empty body */ }
  return { res, data };
}

async function tryRefresh() {
  if (!tokenStore.refresh) return false;
  const { res, data } = await rawRequest('/auth/refresh', {
    method: 'POST',
    body: { refresh_token: tokenStore.refresh },
    auth: false,
  });
  if (!res.ok || !data.session) return false;
  tokenStore.set(data.session);
  return true;
}

export async function apiRequest(path, options = {}) {
  let { res, data } = await rawRequest(path, options);
  if (res.status === 401 && options.auth !== false && (await tryRefresh())) {
    ({ res, data } = await rawRequest(path, options));
  }
  if (!res.ok) {
    const err = new Error(data.error || data.message || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}