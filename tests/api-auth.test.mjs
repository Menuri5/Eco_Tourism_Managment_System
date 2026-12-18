
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const storage = new Map();

globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
  removeItem: (key) => storage.delete(key),
};

const source = await readFile(
  new URL('../src/api/api.js', import.meta.url),
  'utf8'
);

const testSource = source.replace(
  'import.meta.env.VITE_API_URL',
  'undefined'
);

const { apiRequest, tokenStore } = await import(
  `data:text/javascript;base64,${Buffer.from(testSource).toString('base64')}`
);

const response = (status, data = {}) =>
  new Response(JSON.stringify(data), { status });

function deferred() {
  let resolve;
  const promise = new Promise((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const sessionA = {
  access_token: 'access-A',
  refresh_token: 'refresh-A',
};

const sessionB = {
  access_token: 'access-B',
  refresh_token: 'refresh-B',
};

test('Concurrent requests share one token refresh', async () => {
  tokenStore.clear();
  tokenStore.set(sessionA);

  let refreshCount = 0;
  const refreshStarted = deferred();
  const releaseRefresh = deferred();

  globalThis.fetch = async (url, options) => {
    if (url.endsWith('/auth/refresh')) {
      refreshCount++;
      refreshStarted.resolve();

      await releaseRefresh.promise;

      return response(200, {
        session: {
          access_token: 'new-access-A',
          refresh_token: 'new-refresh-A',
        },
      });
    }

    if (
      options.headers.Authorization ===
      'Bearer new-access-A'
    ) {
      return response(200, { success: true });
    }

    return response(401);
  };

  const requests = Promise.all([
    apiRequest('/chat/history'),
    apiRequest('/chat/history'),
    apiRequest('/chat/history'),
  ]);

  await refreshStarted.promise;
  await new Promise((resolve) => setImmediate(resolve));
  releaseRefresh.resolve();

  const results = await requests;

  assert.equal(refreshCount, 1);
  assert.equal(results.length, 3);
  assert.ok(results.every((r) => r.success));
  assert.equal(tokenStore.access, 'new-access-A');
});

test('Old request cannot retry under another account', async () => {
  tokenStore.clear();
  tokenStore.set(sessionA);

  const pendingResponse = deferred();
  let requestCount = 0;

  globalThis.fetch = async () => {
    requestCount++;
    return pendingResponse.promise;
  };

  const request = apiRequest('/chat/history', {
    method: 'DELETE',
  });

  const rejected = assert.rejects(request, {
    code: 'SESSION_CHANGED',
  });

  tokenStore.clear();
  tokenStore.set(sessionB);

  pendingResponse.resolve(response(401));

  await rejected;

  assert.equal(requestCount, 1);
  assert.equal(tokenStore.access, 'access-B');
  assert.equal(tokenStore.refresh, 'refresh-B');
});

test('Old refresh cannot overwrite a new session', async () => {
  tokenStore.clear();
  tokenStore.set(sessionA);

  const refreshStarted = deferred();
  const pendingRefresh = deferred();

  globalThis.fetch = async (url) => {
    if (url.endsWith('/auth/refresh')) {
      refreshStarted.resolve();
      return pendingRefresh.promise;
    }

    return response(401);
  };

  const request = apiRequest('/chat/history');

  const rejected = assert.rejects(request, {
    code: 'SESSION_CHANGED',
  });

  await refreshStarted.promise;

  tokenStore.clear();
  tokenStore.set(sessionB);

  pendingRefresh.resolve(
    response(200, {
      session: {
        access_token: 'stale-access-A',
        refresh_token: 'stale-refresh-A',
      },
    })
  );

  await rejected;

  assert.equal(tokenStore.access, 'access-B');
  assert.equal(tokenStore.refresh, 'refresh-B');
});

test('Pending refresh cannot restore a logged-out session', async () => {
  tokenStore.clear();
  tokenStore.set(sessionA);

  const refreshStarted = deferred();
  const pendingRefresh = deferred();

  globalThis.fetch = async (url) => {
    if (url.endsWith('/auth/refresh')) {
      refreshStarted.resolve();
      return pendingRefresh.promise;
    }

    return response(401);
  };

  const request = apiRequest('/chat/history');

  const rejected = assert.rejects(request, {
    code: 'SESSION_CHANGED',
  });

  await refreshStarted.promise;

  tokenStore.clear();

  pendingRefresh.resolve(
    response(200, { session: sessionA })
  );

  await rejected;

  assert.equal(tokenStore.access, null);
  assert.equal(tokenStore.refresh, null);
});
