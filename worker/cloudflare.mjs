const DEFAULT_PATHS = {
  apiPrefix: '/dating-api/',
  ws: '/dating-ws',
  upload: '/upload'
};

function upstreamOrigin(env) {
  const raw = typeof env.UPSTREAM_ORIGIN === 'string' ? env.UPSTREAM_ORIGIN.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch (_) {
    return null;
  }
}

function uploadOrigin(env) {
  const raw = typeof env.UPLOAD_ORIGIN === 'string' ? env.UPLOAD_ORIGIN.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch (_) {
    return null;
  }
}

function pythonUploadOrigin(env) {
  const raw = typeof env.PYTHON_UPLOAD_ORIGIN === 'string' ? env.PYTHON_UPLOAD_ORIGIN.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch (_) {
    return null;
  }
}

function websocketOriginOverride(env) {
  const raw = typeof env.WS_ORIGIN_OVERRIDE === 'string' ? env.WS_ORIGIN_OVERRIDE.trim() : '';
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.origin : null;
  } catch (_) {
    return null;
  }
}

function addForwardedHeaders(target, incoming) {
  const ip = incoming.headers.get('cf-connecting-ip');
  target.headers.delete('host');
  target.headers.set('x-forwarded-proto', 'https');
  if (ip) {
    target.headers.set('x-real-ip', ip);
    target.headers.set('x-forwarded-for', ip);
  }
}

async function proxy(request, env, target) {
  const upstreamRequest = new Request(target, request);
  addForwardedHeaders(upstreamRequest, request);
  return fetch(upstreamRequest);
}

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);
    const pathname = incoming.pathname;
    let kind = '';

    if (pathname.startsWith('/api/')) kind = 'api';
    else if (pathname === '/ws') kind = 'ws';
    else if (pathname === '/upload') kind = 'upload';
    else if (pathname.startsWith('/upload-api/')) kind = 'pythonUpload';

    if (!kind) {
      const response = await env.ASSETS.fetch(request);
      if (pathname.startsWith('/src/') || pathname === '/' || pathname === '/index.html'
          || pathname === '/pc.css') {
        const copy = new Response(response.body, response);
        copy.headers.set('Cache-Control', 'no-store');
        return copy;
      }
      return response;
    }

    if (kind === 'upload' && request.method !== 'PUT') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'PUT' } });
    }

    const origin = kind === 'upload' ? uploadOrigin(env) : upstreamOrigin(env);
    if (kind === 'pythonUpload') {
      const pythonOrigin = pythonUploadOrigin(env);
      const token = typeof env.UPLOAD_API_TOKEN === 'string' ? env.UPLOAD_API_TOKEN.trim() : '';
      if (!pythonOrigin) {
        return new Response('Python upload origin is not configured', {
          status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
      if (!token) {
        return new Response('Python upload token is not configured', {
          status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
      const target = new URL(pythonOrigin + pathname.slice('/upload-api'.length) + incoming.search);
      const upstreamRequest = new Request(target, request);
      upstreamRequest.headers.delete('origin');
      upstreamRequest.headers.delete('referer');
      upstreamRequest.headers.delete('connection');
      upstreamRequest.headers.set('authorization', 'Bearer ' + token);
      addForwardedHeaders(upstreamRequest, request);
      try {
        return await fetch(upstreamRequest);
      } catch (error) {
        console.error('Worker Python upload request failed', { path: pathname, message: String(error) });
        return new Response('Upstream unavailable', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
    }
    if (!origin) {
      return new Response(kind === 'upload' ? 'Upload origin is not configured' : 'Upstream origin is not configured', {
        status: 500,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    try {
      if (kind === 'api') {
        const target = new URL(origin + DEFAULT_PATHS.apiPrefix + pathname.slice('/api/'.length) + incoming.search);
        const upstreamRequest = new Request(target, request);
        upstreamRequest.headers.delete('origin');
        upstreamRequest.headers.delete('referer');
        upstreamRequest.headers.delete('connection');
        addForwardedHeaders(upstreamRequest, request);
        return await fetch(upstreamRequest);
      }

      if (kind === 'ws') {
        // Preserve Upgrade and Connection. The signaling server has an Origin allowlist that only
        // includes production hostnames, so the test Worker can present one of those for its handshake.
        const upstreamRequest = new Request(new URL(origin + DEFAULT_PATHS.ws + incoming.search), request);
        addForwardedHeaders(upstreamRequest, request);
        const originOverride = websocketOriginOverride(env);
        if (originOverride) upstreamRequest.headers.set('origin', originOverride);
        return await fetch(upstreamRequest);
      }

      // PUT /upload?url=... goes to its dedicated upload origin and is streamed unchanged.
      // Do not read the body in the Worker.
      return await proxy(request, env, new URL(origin + DEFAULT_PATHS.upload + incoming.search));
    } catch (error) {
      console.error('Worker upstream request failed', { kind, path: pathname, message: String(error) });
      return new Response('Upstream unavailable', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  }
};
