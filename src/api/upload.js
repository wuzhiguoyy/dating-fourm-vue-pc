import { api } from './index.js';
import { friendlyErrorMessage } from '../utils/errors.js';
import { store } from '../store/index.js';

// 与服务端 MediaServiceImpl 的 30MB 阈值保持一致：小视频只做一次 PUT。
const VIDEO_MULTIPART_THRESHOLD_BYTES = 30 * 1024 * 1024;
const MULTIPART_CONCURRENCY = 3;
// 不限制整个分片的总上传时长，只有连续这么久完全没有字节进度才中止。
const UPLOAD_IDLE_TIMEOUT_MS = 5 * 60 * 1000;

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

export async function uploadImage(file, purpose) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) throw new Error('仅支持 JPEG / PNG / WebP 图片');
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
  if (!file.size || file.size > 50 * 1024 * 1024) throw new Error('视频不能超过 50MB');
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
