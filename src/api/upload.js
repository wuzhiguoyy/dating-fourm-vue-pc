import { api } from './index.js?v=20261225-1';
import { friendlyErrorMessage } from '../utils/errors.js?v=20261225-1';
import { store } from '../store/index.js?v=20261225-1';

// 与服务端 MediaServiceImpl 的 30MB 阈值保持一致：小视频只做一次 PUT。
const VIDEO_MULTIPART_THRESHOLD_BYTES = 30 * 1024 * 1024;
const MULTIPART_CONCURRENCY = 3;
// 不限制整个分片的总上传时长，只有连续这么久完全没有字节进度才中止。
const UPLOAD_IDLE_TIMEOUT_MS = 5 * 60 * 1000;
const LOCAL_UPLOAD_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
const UPLOAD_API_BASE = (() => {
  const value = typeof window !== 'undefined' ? window.__SOULMDO_UPLOAD_API_BASE__ : undefined;
  if (value !== undefined) return String(value).replace(/\/+$/, '');
  const hostname = typeof location !== 'undefined' ? location.hostname : '';
  // 本地 PC 服务提供同源 /upload-api 代理；线上静态站直连 Python 上传服务。
  return LOCAL_UPLOAD_HOSTS.has(hostname) ? '/upload-api' : 'https://oss.soulmdo.com';
})();
let pythonTokenPromise = null;

function pythonAccessToken() {
  // 本地同源代理在服务端注入 token，浏览器不需要向 Java 取 token。
  if (UPLOAD_API_BASE.startsWith('/')) return Promise.resolve('');
  if (!pythonTokenPromise) {
    pythonTokenPromise = api.media.getPythonUploadToken()
      .then(result => (typeof result === 'string' ? result : result?.token) || '')
      .catch(error => {
        pythonTokenPromise = null;
        if (error?.code === 'PYTHON_UPLOAD_UNAVAILABLE') return '';
        throw error;
      });
  }
  return pythonTokenPromise;
}

function uploadResumeKey(file) {
  const owner = store.user?.userId == null ? '' : String(store.user.userId);
  return 'soulmdo:video-upload:' + owner + ':' + encodeURIComponent([file.name, file.size, file.lastModified].join('|'));
}

function readUploadResume(file) {
  try {
    const value = JSON.parse(localStorage.getItem(uploadResumeKey(file)) || 'null');
    return value && value.mediaId ? value : null;
  } catch (_) { return null; }
}

function writeUploadResume(file, mediaId) {
  try {
    localStorage.setItem(uploadResumeKey(file), JSON.stringify({ mediaId, size: file.size, lastModified: file.lastModified, createdAt: Date.now() }));
  } catch (_) { /* 本地空间不可用时仍可在当前页面内重试 */ }
}

export function clearVideoUploadResume(file) {
  if (!file) return;
  try { localStorage.removeItem(uploadResumeKey(file)); } catch (_) {}
}

export function hasPendingVideoUpload(file) {
  return Boolean(file && readUploadResume(file));
}

function putUpload(url, body, contentType, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    let idleTimer = null;
    const finish = error => {
      if (settled) return;
      settled = true;
      clearTimeout(idleTimer);
      if (error) reject(error); else resolve();
    };
    const armIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        finish(new Error('上传超时了，请点击发布继续上传'));
        try { xhr.abort(); } catch (_) {}
      }, UPLOAD_IDLE_TIMEOUT_MS);
    };
    xhr.open('PUT', '/upload?url=' + encodeURIComponent(url));
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(event.loaded, event.total);
        armIdle();
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) finish();
      else finish(new Error('视频上传没有成功，请重试'));
    };
    xhr.onerror = () => finish(new Error('网络开小差了，请稍后再试'));
    xhr.ontimeout = () => finish(new Error('网络开小差了，请稍后再试'));
    xhr.onabort = () => finish(new Error('网络开小差了，请稍后再试'));
    armIdle();
    xhr.send(body);
  });
}

function pythonTargetPath(purpose, file) {
  const rawUser = store.user?.userId == null ? '0' : String(store.user.userId);
  const user = rawUser.replace(/[^0-9A-Za-z_-]/g, '') || '0';
  let extension = 'bin';
  if (file.type === 'image/png') extension = 'png';
  else if (file.type === 'image/webp') extension = 'webp';
  else if (file.type === 'image/jpeg') extension = 'jpg';
  else if (file.type === 'video/webm') extension = 'webm';
  else if (file.type === 'video/mp4') extension = 'mp4';
  let suffix = '';
  try {
    if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      suffix = globalThis.crypto.randomUUID().replace(/-/g, '');
    }
  } catch (_) {}
  if (!suffix) suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  return 'media/' + String(purpose).toLowerCase() + '/' + user + '/' + suffix + '.' + extension;
}

async function pythonRequest(path, options = {}) {
  const token = await pythonAccessToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout || 30000);
  try {
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    let body;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.body);
    }
    const response = await fetch(UPLOAD_API_BASE + path, {
      method: options.method || 'GET', headers, body, signal: controller.signal
    });
    let payload = null;
    try { payload = await response.json(); } catch (_) {}
    if (!response.ok) {
      const error = new Error(friendlyErrorMessage(payload?.message, options.fallback || '操作没有成功，请稍后再试'));
      error.code = payload?.code;
      error.status = response.status;
      throw error;
    }
    return payload;
  } catch (error) {
    if (error?.status) throw error;
    if (error?.name === 'AbortError') throw new Error('操作超时了，请稍后重试');
    throw new Error(friendlyErrorMessage(error, '网络开小差了，请稍后再试'));
  } finally {
    clearTimeout(timeout);
  }
}

async function pythonPutPart(uploadId, partNumber, blob, onProgress) {
  const token = await pythonAccessToken();
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;
    let idleTimer = null;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(idleTimer);
      if (error) reject(error); else resolve(value);
    };
    const armIdle = () => {
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        finish(new Error('上传超时了，请点击发布继续上传'));
        try { xhr.abort(); } catch (_) {}
      }, UPLOAD_IDLE_TIMEOUT_MS);
    };
    xhr.open('PUT', UPLOAD_API_BASE + '/api/v1/uploads/' + encodeURIComponent(uploadId) + '/parts/' + partNumber);
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    if (token) xhr.setRequestHeader('Authorization', 'Bearer ' + token);
    xhr.upload.onprogress = event => {
      if (event.lengthComputable && event.total > 0) {
        if (onProgress) onProgress(event.loaded, event.total);
        armIdle();
      }
    };
    xhr.onload = () => {
      let payload = null;
      try { payload = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && payload?.etag) finish(null, payload);
      else {
        const error = new Error(friendlyErrorMessage(payload?.message, '上传没有成功，请重试'));
        error.code = payload?.code;
        error.status = xhr.status;
        finish(error);
      }
    };
    xhr.onerror = () => finish(new Error('网络开小差了，请稍后再试'));
    xhr.ontimeout = () => finish(new Error('网络开小差了，请稍后再试'));
    xhr.onabort = () => finish(new Error('网络开小差了，请稍后再试'));
    armIdle();
    xhr.send(blob);
  });
}

async function uploadPythonParts({ uploadId, partSizeBytes, totalParts, uploaded, etags, file, purpose, onProgress = () => {} }) {
  const partBytes = number => Math.min(partSizeBytes, file.size - (number - 1) * partSizeBytes);
  let uploadedBytes = 0;
  for (const number of uploaded) uploadedBytes += partBytes(number);
  const activeLoaded = new Map();
  const emitProgress = () => {
    let loaded = uploadedBytes;
    for (const value of activeLoaded.values()) loaded += value;
    onProgress(Math.min(99, Math.round(loaded / file.size * 100)));
  };
  emitProgress();

  const missing = [];
  for (let number = 1; number <= totalParts; number++) {
    if (!uploaded.has(number)) missing.push(number);
  }
  if (missing.length) {
    let next = 0;
    let failure = null;
    async function worker() {
      while (!failure) {
        const index = next++;
        if (index >= missing.length) return;
        const number = missing[index];
        const start = (number - 1) * partSizeBytes;
        const chunk = file.slice(start, Math.min(file.size, start + partSizeBytes));
        try {
          const part = await pythonPutPart(uploadId, number, chunk, loaded => {
            activeLoaded.set(number, Math.min(partBytes(number), loaded));
            emitProgress();
          });
          if (Number(part.partNumber) !== number || !part.etag) throw new Error('上传没有成功，请重试');
          uploaded.add(number);
          etags.set(number, part.etag);
          uploadedBytes += partBytes(number);
          activeLoaded.delete(number);
          emitProgress();
        } catch (error) {
          failure = error;
          return;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(MULTIPART_CONCURRENCY, missing.length) }, worker));
    if (failure) throw failure;
  }

  const parts = [];
  for (let number = 1; number <= totalParts; number++) {
    const etag = etags.get(number);
    if (!etag) throw new Error('上传缺少分片，请重试');
    parts.push({ partNumber: number, etag });
  }
  const completed = await pythonRequest('/api/v1/uploads/' + encodeURIComponent(uploadId) + '/complete', {
    method: 'POST', body: { parts }, timeout: 30 * 60 * 1000, fallback: '完成上传没有成功，请稍后重试'
  });
  const media = await api.media.confirmPythonUpload({ uploadId, purpose });
  if (!media?.mediaId) throw new Error('上传已合并，确认媒体没有成功，请稍后重试');
  onProgress(100);
  return media;
}

async function uploadImageWithPython(file, purpose) {
  const created = await pythonRequest('/api/v1/uploads', {
    method: 'POST',
    body: { targetPath: pythonTargetPath(purpose, file), sizeBytes: file.size, contentType: file.type, overwrite: false },
    fallback: '图片上传初始化失败，请重试'
  });
  const uploaded = new Set();
  const etags = new Map();
  return uploadPythonParts({
    uploadId: created.uploadId,
    partSizeBytes: Number(created.partSizeBytes),
    totalParts: Number(created.totalParts),
    uploaded, etags, file, purpose, onProgress: () => {}
  });
}

async function uploadVideoWithPython(file, purpose, onProgress) {
  let uploadId = '';
  let partSizeBytes = 0;
  let totalParts = 0;
  let uploaded = new Set();
  let etags = new Map();
  const saved = readUploadResume(file);
  if (saved) {
    try {
      const status = await pythonRequest('/api/v1/uploads/' + encodeURIComponent(saved.mediaId), {
        fallback: '读取上传进度失败，请稍后重试'
      });
      if (status?.status === 'UPLOADING') {
        uploadId = status.uploadId;
        partSizeBytes = Number(status.partSizeBytes);
        totalParts = Number(status.totalParts);
        uploaded = new Set();
        etags = new Map();
        for (const part of status.uploadedParts || []) {
          const number = Number(part.partNumber);
          if (number >= 1 && number <= totalParts && part.etag) {
            uploaded.add(number);
            etags.set(number, part.etag);
          }
        }
      } else if (['PENDING_SYNC', 'SYNCING', 'COMPLETED'].includes(status?.status)) {
        const media = await api.media.confirmPythonUpload({ uploadId: saved.mediaId, purpose });
        if (!media?.mediaId) throw new Error('视频上传已完成，但媒体确认没有成功，请稍后重试');
        onProgress(100);
        return media;
      } else if (status?.status === 'COMPLETING') {
        throw new Error('视频正在合并，请稍后重试');
      } else {
        clearVideoUploadResume(file);
      }
    } catch (error) {
      if (error.status === 404 || error.status === 400 || error.status === 410
          || error.code === 'UPLOAD_NOT_FOUND' || error.code === 'UPLOAD_CANCELLED'
          || error.code === 'UPLOAD_EXPIRED') {
        clearVideoUploadResume(file);
      } else {
        throw error;
      }
    }
  }
  if (!uploadId) {
    const created = await pythonRequest('/api/v1/uploads', {
      method: 'POST',
      body: { targetPath: pythonTargetPath(purpose, file), sizeBytes: file.size, contentType: file.type, overwrite: false },
      fallback: '视频上传初始化失败，请重试'
    });
    uploadId = created.uploadId;
    partSizeBytes = Number(created.partSizeBytes);
    totalParts = Number(created.totalParts);
    writeUploadResume(file, uploadId);
  }
  return uploadPythonParts({
    uploadId, partSizeBytes, totalParts, uploaded, etags, file, purpose, onProgress
  });
}

export async function uploadImage(file, purpose) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('仅支持 JPEG / PNG / WebP 图片');
  if (UPLOAD_API_BASE) return uploadImageWithPython(file, purpose);
  const ticket = await api.media.createUploadTicket({
    purpose, filename: file.name, mimeType: file.type, sizeBytes: String(file.size)
  });
  let response;
  try {
    response = await fetch('/upload?url=' + encodeURIComponent(ticket.uploadUrl), {
      method: 'PUT', headers: { 'Content-Type': ticket.requiredContentType }, body: file
    });
  } catch (e) {
    throw new Error(friendlyErrorMessage(e, '网络开小差了，请稍后再试'));
  }
  if (!response.ok) throw new Error('图片上传没有成功，请重试');
  return api.media.confirmUpload({ mediaId: ticket.mediaId });
}

export async function uploadVideo(file, purpose = 'MOMENT_VIDEO', options = {}) {
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : () => {};
  const allowed = ['video/mp4', 'video/webm'];
  if (!allowed.includes(file.type)) throw new Error('仅支持 MP4 / WebM 视频');
    if (!file.size || file.size > 2 * 1024 * 1024 * 1024) throw new Error('视频不能超过 2GB');
  if (UPLOAD_API_BASE) return uploadVideoWithPython(file, purpose, onProgress);
  if (file.size > VIDEO_MULTIPART_THRESHOLD_BYTES) return uploadVideoMultipart(file, purpose, onProgress);
  const ticket = await api.media.createUploadTicket({
    purpose, filename: file.name, mimeType: file.type, sizeBytes: String(file.size)
  });
  await putUpload(ticket.uploadUrl, file, ticket.requiredContentType, (loaded, total) => {
    onProgress(Math.min(99, Math.round(loaded / total * 100)));
  });
  const media = await api.media.confirmUpload({ mediaId: ticket.mediaId });
  onProgress(100);
  return media;
}

async function uploadVideoMultipart(file, purpose, onProgress) {
  let mediaId = '';
  let partSizeBytes = 0;
  let totalParts = 0;
  let uploaded = new Set();
  const saved = readUploadResume(file);
  if (saved) {
    try {
      const status = await api.media.getMultipartUploadStatus(saved.mediaId);
      if (status.status === 'ACTIVE') {
        const media = await api.media.confirmUpload({ mediaId: saved.mediaId });
        onProgress(100);
        return media;
      }
      if (status.status === 'PENDING') {
        mediaId = saved.mediaId;
        partSizeBytes = Number(status.partSizeBytes);
        totalParts = Number(status.totalParts);
        uploaded = new Set((status.uploadedPartNumbers || []).map(Number));
      }
    } catch (error) {
      if (error.status === 404 || error.status === 400 || error.code === 'UPLOAD_TICKET_INVALID') {
        clearVideoUploadResume(file);
      } else {
        throw error;
      }
    }
  }
  if (!mediaId) {
    const created = await api.media.createMultipartUpload({
      purpose, filename: file.name, mimeType: file.type, sizeBytes: String(file.size)
    });
    mediaId = created.mediaId;
    partSizeBytes = Number(created.partSizeBytes);
    totalParts = Number(created.totalParts);
    uploaded = new Set();
    writeUploadResume(file, mediaId);
  }
  const missing = [];
  for (let number = 1; number <= totalParts; number++) {
    if (!uploaded.has(number)) missing.push(number);
  }
  const partBytes = number => Math.min(partSizeBytes, file.size - (number - 1) * partSizeBytes);
  let uploadedBytes = 0;
  for (const number of uploaded) uploadedBytes += partBytes(number);
  const activeLoaded = new Map();
  const emitProgress = () => {
    let loaded = uploadedBytes;
    for (const value of activeLoaded.values()) loaded += value;
    onProgress(Math.min(99, Math.round(loaded / file.size * 100)));
  };
  emitProgress();
  if (missing.length) {
    let next = 0;
    let failure = null;
    async function worker() {
      while (!failure) {
        const index = next++;
        if (index >= missing.length) return;
        const number = missing[index];
        const start = (number - 1) * partSizeBytes;
        const chunk = file.slice(start, Math.min(file.size, start + partSizeBytes));
        try {
          // 每片开始上传前才取签名，慢文件总时长超过 15 分钟也不会用过期的分片 URL。
          const { parts } = await api.media.presignMultipartParts(mediaId, { partNumbers: [number] });
          const part = parts.find(item => Number(item.partNumber) === number);
          if (!part?.url) throw new Error('视频上传没有成功，请重试');
          await putUpload(part.url, chunk, file.type, (loaded) => {
            activeLoaded.set(number, Math.min(partBytes(number), loaded));
            emitProgress();
          });
          uploadedBytes += partBytes(number);
          activeLoaded.delete(number);
          emitProgress();
        } catch (error) {
          failure = error;
          return;
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(MULTIPART_CONCURRENCY, missing.length) }, worker));
    if (failure) throw failure;
  }
  const media = await api.media.completeMultipartUpload(mediaId);
  onProgress(100);
  return media;
}
