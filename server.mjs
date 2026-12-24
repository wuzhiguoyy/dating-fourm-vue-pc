import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const appRoot = root;
const productRoot = path.resolve(process.env.PRODUCT_ASSET_ROOT || root);
const audioRoot = path.resolve(process.env.AUDIO_ROOT || 'D:/MP3');
const port = Number(process.env.PORT || 5174);
const backend = new URL(process.env.BACKEND_URL || 'http://127.0.0.1:8383');
const uploadBackend = new URL(process.env.UPLOAD_PROXY_TARGET || 'http://127.0.0.1:8787');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.vue': 'text/plain; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const runtimeCandidates = [
  path.join(appRoot, 'vendor', 'vue.global.prod.js'),
  path.join(os.tmpdir(), 'shengyu-vendor', 'vue.global.prod.js')
];

function sendFile(res, base, relative, contentType) {
  const target = path.resolve(base, '.' + relative);
  if (!target.startsWith(path.resolve(base) + path.sep) && target !== path.resolve(base)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  fs.stat(target, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404).end('Not Found'); return; }
    res.writeHead(200, { 'Content-Type': contentType || mime[path.extname(target).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(target).pipe(res);
  });
}
function proxy(req, res) {
  // PC 本地开发走同源代理；不能把浏览器的 5174 Origin 透传给 Spring CORS。
  const headers = { ...req.headers, host: backend.host };
  delete headers.origin;
  delete headers.referer;
  const upstream = http.request({ hostname: backend.hostname, port: backend.port, path: req.url, method: req.method, headers }, upstreamRes => {
    res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
    upstreamRes.pipe(res);
  });
  upstream.on('error', () => {
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ code: 'BACKEND_UNAVAILABLE', message: '后端服务暂不可用', data: null, traceId: null }));
  });
  req.pipe(upstream);
}
function proxyUploadApi(req, res) {
  // 同源转发到同机 Python 上传服务，token 只留在 Node 服务端。
  const headers = { ...req.headers, host: uploadBackend.host };
  delete headers.origin;
  delete headers.referer;
  if (process.env.UPLOAD_API_TOKEN) {
    headers.authorization = 'Bearer ' + process.env.UPLOAD_API_TOKEN;
  } else {
    delete headers.authorization;
  }
  const transport = uploadBackend.protocol === 'https:' ? https : http;
  const targetPath = (req.url || '/').replace(/^\/upload-api/, '') || '/';
  const upstream = transport.request({
    protocol: uploadBackend.protocol,
    hostname: uploadBackend.hostname,
    port: uploadBackend.port || (uploadBackend.protocol === 'https:' ? 443 : 80),
    path: targetPath,
    method: req.method,
    headers
  }, upstreamRes => {
    res.writeHead(upstreamRes.statusCode || 502, upstreamRes.headers);
    upstreamRes.pipe(res);
  });
  upstream.on('error', error => {
    console.error('[upload-api] upstream failed', { code: error?.code || '', message: error?.message || String(error) });
    if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ code: 'UPLOAD_SERVICE_UNAVAILABLE', message: '上传服务暂不可用，请稍后再试' }));
  });
  req.on('error', error => upstream.destroy(error));
  req.pipe(upstream);
}
function putUpload(req, target) {
  return new Promise((resolve, reject) => {
    const transport = target.protocol === 'https:' ? https : http;
    const headers = { 'Content-Type': req.headers['content-type'] || 'application/octet-stream' };
    if (req.headers['content-length']) headers['Content-Length'] = req.headers['content-length'];
    const request = transport.request({
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: target.pathname + target.search,
      method: 'PUT',
      headers
    }, response => {
      const chunks = [];
      response.on('data', chunk => chunks.push(chunk));
      response.on('end', () => resolve({
        status: response.statusCode || 502,
        contentType: response.headers['content-type'] || 'text/plain',
        body: Buffer.concat(chunks)
      }));
      response.on('error', reject);
    });
    request.on('error', reject);
    request.setTimeout(600000, () => request.destroy(Object.assign(new Error('upstream upload timeout'), { code: 'ETIMEDOUT' })));
    req.on('error', error => request.destroy(error));
    req.on('aborted', () => request.destroy(new Error('client aborted upload')));
    req.pipe(request);
  });
}
async function uploadProxy(req, res) {
  let target;
  try {
    target = new URL(new URL(req.url, 'http://local').searchParams.get('url'));
    const allowed = new URL(process.env.MINIO_ENDPOINT || 'http://192.168.0.101:9000');
    if (target.host !== allowed.host) { res.writeHead(400).end('upload host not allowed'); return; }
    if (!['http:', 'https:'].includes(target.protocol)) { res.writeHead(400).end('unsupported upload protocol'); return; }
    const result = await putUpload(req, target);
    res.writeHead(result.status, { 'Content-Type': result.contentType, 'Content-Length': String(result.body.length) });
    res.end(result.body);
  } catch (err) {
    console.error('[upload-proxy] upstream failed', { host: target?.host || '', code: err?.code || '', message: err?.message || String(err) });
    if (!res.headersSent) {
      res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('上传服务暂不可用，请稍后再试');
    } else if (!res.writableEnded) {
      res.destroy(err);
    }
  }
}
function resolveRuntime() {
  return runtimeCandidates.find(file => fs.existsSync(file)) || null;
}
const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://local').pathname);
  if (pathname.startsWith('/api/')) return proxy(req, res);
  if (pathname.startsWith('/upload-api/')) return proxyUploadApi(req, res);
  if (req.method === 'PUT' && pathname === '/upload') return uploadProxy(req, res);
  if (pathname === '/' || pathname === '/index.html') return sendFile(res, root, '/index.html');
  if (pathname === '/pc.css') return sendFile(res, root, '/pc.css');
  if (pathname === '/vendor/vue.global.prod.js') {
    const runtime = resolveRuntime();
    if (!runtime) { res.writeHead(404).end('Vue runtime missing'); return; }
    return sendFile(res, path.dirname(runtime), '/' + path.basename(runtime), 'text/javascript; charset=utf-8');
  }
  if (pathname.startsWith('/assets/')) return sendFile(res, path.join(productRoot, 'assets'), pathname.slice('/assets'.length));
  if (pathname.startsWith('/audio/')) return sendFile(res, audioRoot, pathname.slice('/audio'.length));
  // PC 页面、router、API、store 都在本目录的 src 下，直接由这里提供。
  return sendFile(res, appRoot, pathname);
});
// 慢速手机上传单个 5MiB 分片可能超过 Node 默认的 5 分钟整个请求超时，持续有进度的上传不应被杀。
server.requestTimeout = 0;
server.listen(port, '127.0.0.1', () => console.log(
  `soulmdo.com PC (Vue 3): http://127.0.0.1:${port} | upload api -> ${uploadBackend.origin} (token ${process.env.UPLOAD_API_TOKEN ? 'on' : 'off'})`
));
