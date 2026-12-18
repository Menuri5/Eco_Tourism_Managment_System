const BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

let sessionVersion = 0;
let refreshTask = null;

function saveTokens(session) {
  localStorage.setItem('ecolanka_token', session.access_token);
  localStorage.setItem('ecolanka_refresh', session.refresh_token);
}

export const tokenStore = {
  get access() {
    return localStorage.getItem('ecolanka_token');
  },

  get refresh() {
    return localStorage.getItem('ecolanka_refresh');
  },

  get version() {
    return sessionVersion;
  },

  set(session) {
    sessionVersion++;
    refreshTask = null;
    saveTokens(session);
  },

  clear() {
    sessionVersion++;
    refreshTask = null;

    localStorage.removeItem('ecolanka_token');
    localStorage.removeItem('ecolanka_refresh');
    localStorage.removeItem('ecolanka_user');
  },
};

function assertSession(version) {
  if (version !== sessionVersion) {
    const err = new Error('Authentication session changed');
    err.code = 'SESSION_CHANGED';
    throw err;
  }
}

async function rawRequest(
  path,
  { method = 'GET', body, auth = true, token } = {}
) {
  const headers = {
    'Content-Type': 'application/json',
  };

  const bearer = token || (auth ? tokenStore.access : null);

  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};

  try {
    data = await res.json();
  } catch {
    // Empty or non-JSON response
  }

  return { res, data };
}

async function tryRefresh(version) {
  assertSession(version);

  if (refreshTask?.version === version) {
    return refreshTask.promise;
  }

  const refreshToken = tokenStore.refresh;

  if (!refreshToken) return false;

  const task = {
    version,
    promise: null,
  };

  task.promise = (async () => {
    const { res, data } = await rawRequest('/auth/refresh', {
      method: 'POST',
      body: { refresh_token: refreshToken },
      auth: false,
    });

    assertSession(version);

    if (tokenStore.refresh !== refreshToken) {
      return false;
    }

    if (
      !res.ok ||
      !data.session?.access_token ||
      !data.session?.refresh_token
    ) {
      return false;
    }

    saveTokens(data.session);

    return true;
  })();

  refreshTask = task;

  try {
    return await task.promise;
  } finally {
    if (refreshTask === task) {
      refreshTask = null;
    }
  }
}

export async function apiRequest(path, options = {}) {
  const managedAuth =
    options.auth !== false && !options.token;

  const version = tokenStore.version;
  const originalAccess = tokenStore.access;

  let { res, data } = await rawRequest(path, options);

  if (managedAuth) {
    assertSession(version);
  }

  if (res.status === 401 && managedAuth) {
    const tokenAlreadyRefreshed =
      Boolean(tokenStore.access) &&
      tokenStore.access !== originalAccess;

    const refreshed =
      tokenAlreadyRefreshed || (await tryRefresh(version));

    assertSession(version);

    if (refreshed) {
      ({ res, data } = await rawRequest(path, options));

      assertSession(version);
    }
  }

  if (!res.ok) {
    const err = new Error(
      data.error || data.message || 'Something went wrong'
    );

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

/**
 * Sends a message for an authenticated user.
 * Conversation history is managed by the backend.
 */
export async function sendAuthenticatedChatMessage(message) {
  const { data } = await apiRequest('/chat/message', {
    method: 'POST',
    auth: true,
    body: { message },
  });

  return data;
}

/**
 * Retrieves the authenticated user's saved chat history.
 */
export async function fetchChatHistory() {
  const { data } = await apiRequest('/chat/history', {
    method: 'GET',
    auth: true,
  });

  return data;
}

/**
 * Deletes the authenticated user's saved chat history.
 */
export async function clearChatHistory() {
  return apiRequest('/chat/history', {
    method: 'DELETE',
    auth: true,
  });
}
