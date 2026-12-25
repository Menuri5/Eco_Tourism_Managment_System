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
/**
 * Sends a message to the AI assistant.
 * Logged-in users can save messages to persistent conversations.
 * Guests can continue using public chat without saving history.
 */
export async function sendChatMessage(message, history = [], conversationId = null) {
  try {
    const response = await apiRequest('/chat', {
      method: 'POST',
      body: {
        message,
        history,
        ...(conversationId ? { conversationId } : {}),
      },
    });

    return {
      ...response.data,
      conversationId: response.conversationId || null,
    };
  } catch (err) {
    if (err.status === 503 || err.status === 502) return null;
    throw err;
  }
}

/** Get the logged-in user's saved conversations. */
export async function fetchChatConversations() {
  const response = await apiRequest('/chat/conversations');
  return response.data || [];
}

/** Get one saved conversation and its messages. */
export async function fetchChatConversation(id) {
  const response = await apiRequest(`/chat/conversations/${id}`);
  return response.data;
}

/** Delete one saved conversation. */
export async function deleteChatConversation(id) {
  return apiRequest(`/chat/conversations/${id}`, {
    method: 'DELETE',
  });
}

// Notifications API
export async function fetchNotifications() {
  return apiRequest('/notifications');
}

export async function markNotificationRead(id) {
  return apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead() {
  return apiRequest('/notifications/read-all', { method: 'PATCH' });
}

export async function deleteNotification(id) {
  return apiRequest(`/notifications/${id}`, { method: 'DELETE' });
}

// Activity History API
export async function fetchActivity() {
  const response = await apiRequest('/activity');
  return response.data || [];
}

// System Settings API
export async function fetchSystemSettings() {
  const response = await apiRequest('/admin/settings');
  return response.settings;
}

export async function saveSystemSettings(settings) {
  return apiRequest('/admin/settings', {
    method: 'PATCH',
    body: settings,
  });
}


// System Integrations API
export async function fetchIntegrations() {
  return apiRequest('/admin/integrations');
}

export async function testIntegration(provider) {
  return apiRequest(`/admin/integrations/${provider}/test`, {
    method: 'POST',
  });
}


export async function fetchIntegrationHistory(limit = 30) {
  return apiRequest(`/admin/integrations/history?limit=${limit}`);
}
