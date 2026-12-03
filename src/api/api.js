const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const tokenStore = {
  get access() {
    return localStorage.getItem('ecolanka_token');
  },
  get refresh() {
    return localStorage.getItem('ecolanka_refresh');
  },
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

async function rawRequest(path, { method = 'GET', body, auth = true, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const bearer = token || (auth ? tokenStore.access : null);
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await res.json();
  } catch {
    // empty or non-JSON body
  }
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

  if (res.status === 401 && options.auth !== false && !options.token && (await tryRefresh())) {
    ({ res, data } = await rawRequest(path, options));
  }

  if (!res.ok) {
    const err = new Error(data.error || data.message || 'Something went wrong');
    err.status = res.status;
    throw err;
  }
  return data;
}
/**
 * Current weather for a destination.
 * Public endpoint, so no token is sent. Returns null when the feature is not
 * configured or the provider is unavailable, so callers can simply hide the
 * weather panel instead of surfacing an error to a tourist.
 */
export async function fetchDestinationWeather(destinationId) {
  try {
    const { data } = await apiRequest(`/destinations/${destinationId}/weather`, { auth: false });
    return data;
  } catch (err) {
    if (err.status === 503 || err.status === 502 || err.status === 422) return null;
    throw err;
  }
}

/**
 * Sends one chat message to the live AI assistant.
 *
 * Public endpoint, so no token is sent. Returns null when the assistant is not
 * configured or the provider is down, which lets the caller fall back to the
 * built-in keyword replies without showing the tourist an error.
 *
 * @param {string} message
 * @param {Array<{ role: 'user'|'assistant', content: string }>} history
 */
export async function sendChatMessage(message, history = []) {
  try {
    const { data } = await apiRequest('/chat', {
      method: 'POST',
      auth: false,
      body: { message, history },
    });
    return data;
  } catch (err) {
    if (err.status === 503 || err.status === 502) return null;
    throw err;
  }
}
