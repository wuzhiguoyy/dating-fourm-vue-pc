import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './cloudflare.mjs';

const origin = 'https://nebu.example';
const uploadOrigin = 'https://pc.soulmdo.com';
const asset = (request) => new Response('asset:' + new URL(request.url).pathname, { status: 200 });
const env = () => ({ UPSTREAM_ORIGIN: origin, UPLOAD_ORIGIN: uploadOrigin, ASSETS: { fetch: asset } });

async function captureFetch(run) {
  const original = globalThis.fetch;
  let captured;
  globalThis.fetch = async (request) => {
    captured = request;
    return new Response('upstream-ok', { status: 200 });
  };
  try {
    const response = await run();
    assert.equal(await response.text(), 'upstream-ok');
    return captured;
  } finally {
    globalThis.fetch = original;
  }
}

test('proxies /api with the /dating-api rewrite and strips origin/referer', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/api/v1/me?x=1', {
    headers: {
      Origin: 'https://cf-pc.soulmdo.com',
      Referer: 'https://cf-pc.soulmdo.com/',
      Authorization: 'Bearer test-token',
      'CF-Connecting-IP': '203.0.113.7'
    }
  });
  const captured = await captureFetch(() => worker.fetch(request, env()));
  assert.equal(captured.url, 'https://nebu.example/dating-api/v1/me?x=1');
  assert.equal(captured.method, 'GET');
  assert.equal(captured.headers.get('authorization'), 'Bearer test-token');
  assert.equal(captured.headers.get('origin'), null);
  assert.equal(captured.headers.get('referer'), null);
  assert.equal(captured.headers.get('host'), null);
  assert.equal(captured.headers.get('x-real-ip'), '203.0.113.7');
  assert.equal(captured.headers.get('x-forwarded-proto'), 'https');
});

test('forwards an API request body and method unchanged', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/api/v1/echo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"hello":"world"}'
  });
  const captured = await captureFetch(() => worker.fetch(request, env()));
  assert.equal(captured.method, 'POST');
  assert.equal(captured.headers.get('content-type'), 'application/json');
  assert.equal(await captured.text(), '{"hello":"world"}');
});

test('proxies /upload-api to the Python service with the server-side bearer token', async () => {
  const pythonOrigin = 'https://python.example';
  const body = new Uint8Array([5, 6, 7, 8]);
  const request = new Request('https://pc.soulmdo.com/upload-api/api/v1/uploads/abc/parts/1?x=1', {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer browser-token',
      Origin: 'https://pc.soulmdo.com',
      Referer: 'https://pc.soulmdo.com/',
      'Content-Type': 'application/octet-stream'
    },
    body
  });
  const captured = await captureFetch(() => worker.fetch(request, {
    ...env(), PYTHON_UPLOAD_ORIGIN: pythonOrigin + '/', UPLOAD_API_TOKEN: 'python-secret'
  }));
  assert.equal(captured.url, 'https://python.example/api/v1/uploads/abc/parts/1?x=1');
  assert.equal(captured.method, 'PUT');
  assert.equal(captured.headers.get('authorization'), 'Bearer python-secret');
  assert.equal(captured.headers.get('origin'), null);
  assert.equal(captured.headers.get('referer'), null);
  assert.equal(captured.headers.get('content-type'), 'application/octet-stream');
  assert.deepEqual(Array.from(new Uint8Array(await captured.arrayBuffer())), Array.from(body));
});

test('does not call Python upload when the Worker upload token is missing', async () => {
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; return new Response('unexpected'); };
  try {
    const response = await worker.fetch(new Request('https://pc.soulmdo.com/upload-api/api/v1/uploads', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    }), { ...env(), PYTHON_UPLOAD_ORIGIN: 'https://python.example' });
    assert.equal(response.status, 500);
    assert.match(await response.text(), /token is not configured/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});

test('marks source modules and HTML as no-store so fixes are served immediately', async () => {
  const response = await worker.fetch(new Request('https://pc.soulmdo.com/src/api/upload.js'), env());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const css = await worker.fetch(new Request('https://pc.soulmdo.com/pc.css'), env());
  assert.equal(css.headers.get('cache-control'), 'no-store');
});

test('proxies /ws to /dating-ws and preserves the WebSocket upgrade', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/ws', {
    headers: {
      Upgrade: 'websocket',
      Connection: 'Upgrade',
      Origin: 'https://cf-pc.soulmdo.com',
      'Sec-WebSocket-Version': '13',
      'Sec-WebSocket-Key': 'test-key'
    }
  });
  const captured = await captureFetch(() => worker.fetch(request, env()));
  assert.equal(captured.url, 'https://nebu.example/dating-ws');
  assert.equal(captured.headers.get('upgrade'), 'websocket');
  assert.equal(captured.headers.get('connection'), 'Upgrade');
  assert.equal(captured.headers.get('origin'), 'https://cf-pc.soulmdo.com');
});

test('can present an allowed WebSocket Origin for the staging hostname', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/ws?token=test-token', {
    headers: {
      Upgrade: 'websocket',
      Connection: 'Upgrade',
      Origin: 'https://cf-pc.soulmdo.com',
      'Sec-WebSocket-Version': '13',
      'Sec-WebSocket-Key': 'test-key'
    }
  });
  const stagingEnv = { ...env(), WS_ORIGIN_OVERRIDE: 'https://pc.soulmdo.com/' };
  const captured = await captureFetch(() => worker.fetch(request, stagingEnv));
  assert.equal(captured.url, 'https://nebu.example/dating-ws?token=test-token');
  assert.equal(captured.headers.get('origin'), 'https://pc.soulmdo.com');
  assert.equal(captured.headers.get('upgrade'), 'websocket');
  assert.equal(captured.headers.get('connection'), 'Upgrade');
  assert.equal(captured.headers.get('x-forwarded-proto'), 'https');
});

test('does not apply the WebSocket Origin override to upload', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/upload?url=https%3A%2F%2Fminio.example%2Ffile', {
    method: 'PUT',
    headers: { Origin: 'https://cf-pc.soulmdo.com', 'Content-Type': 'image/jpeg' },
    body: new Uint8Array([1, 2, 3, 4])
  });
  const stagingEnv = { ...env(), WS_ORIGIN_OVERRIDE: 'https://pc.soulmdo.com' };
  const captured = await captureFetch(() => worker.fetch(request, stagingEnv));
  assert.equal(captured.headers.get('origin'), 'https://cf-pc.soulmdo.com');
});

test('streams PUT /upload to the upload origin with its query and content type unchanged', async () => {
  const body = new Uint8Array([1, 2, 3, 4]);
  const request = new Request('https://cf-pc.soulmdo.com/upload?url=' + encodeURIComponent('https://minio.example/file?token=abc'), {
    method: 'PUT',
    headers: { 'Content-Type': 'image/jpeg' },
    body
  });
  const captured = await captureFetch(() => worker.fetch(request, env()));
  assert.equal(captured.url, 'https://pc.soulmdo.com/upload?url=https%3A%2F%2Fminio.example%2Ffile%3Ftoken%3Dabc');
  assert.equal(captured.method, 'PUT');
  assert.equal(captured.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Array.from(new Uint8Array(await captured.arrayBuffer())), Array.from(body));
});

test('rejects non-PUT /upload before contacting the upstream', async () => {
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; return new Response('unexpected'); };
  try {
    const response = await worker.fetch(new Request('https://cf-pc.soulmdo.com/upload'), env());
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'PUT');
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});

test('serves all other paths through the static asset binding', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/pc.css');
  const response = await worker.fetch(request, env());
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'asset:/pc.css');
});

test('returns a clear error when UPSTREAM_ORIGIN is missing', async () => {
  const response = await worker.fetch(new Request('https://cf-pc.soulmdo.com/api/v1/me'), { ASSETS: { fetch: asset } });
  assert.equal(response.status, 500);
  assert.match(await response.text(), /Upstream origin is not configured/);
});

test('does not send uploads to the API origin when UPLOAD_ORIGIN is missing', async () => {
  const request = new Request('https://cf-pc.soulmdo.com/upload?url=https%3A%2F%2Fminio.example%2Ffile', {
    method: 'PUT',
    body: new Uint8Array([1, 2, 3])
  });
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; return new Response('unexpected'); };
  try {
    const response = await worker.fetch(request, { ...env(), UPLOAD_ORIGIN: '' });
    assert.equal(response.status, 500);
    assert.match(await response.text(), /Upload origin is not configured/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});
