import { store, clearSession } from '../store/index.js?v=20261225-1';
import { friendlyErrorMessage } from '../utils/errors.js?v=20261225-1';
import {
  CLIENT_PUBLIC_KEY_HEADER,
  decryptResponsePayload,
  encryptRequestBody,
  getClientPublicKeyHeader,
  isEncryptedPayload,
  resetServerKey
} from './crypto.js?v=20261225-1';

let refreshing = null;
function queryString(query) {
  if (!query) return '';
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== '') q.append(k, v);
  }
  const s = q.toString();
  return s ? '?' + s : '';
}
async function decodePayload(response) {
  let payload = null;
  try { payload = await response.json(); } catch (_) { /* not json */ }
  return isEncryptedPayload(payload) ? decryptResponsePayload(payload) : payload;
}
async function send(path, { method = 'GET', body, query, skipRefresh = false, skipCryptoRetry = false } = {}) {
  const headers = {
    Accept: 'application/json',
    [CLIENT_PUBLIC_KEY_HEADER]: await getClientPublicKeyHeader()
  };
  let payloadBody;
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payloadBody = JSON.stringify(await encryptRequestBody(body));
  }
  if (store.token) headers.Authorization = 'Bearer ' + store.token;
  let response;
  try {
    response = await fetch('/api' + path + queryString(query), {
      method, headers, credentials: 'include',
      body: payloadBody
    });
  } catch (e) {
    throw new Error(friendlyErrorMessage(e, '网络开小差了，请稍后再试'));
  }
  let payload;
  try {
    payload = await decodePayload(response);
  } catch (_) {
    throw new Error('页面已更新，请刷新后重试');
  }
  if (payload?.code === 'CRYPTO_KEY_MISMATCH' && !skipCryptoRetry) {
    resetServerKey();
    return await send(path, { method, body, query, skipRefresh, skipCryptoRetry: true });
  }
  if (response.status === 401 && !skipRefresh && store.token && !path.startsWith('/v1/auth/refresh')) {
    try {
      await refreshAccess();
      return await send(path, { method, body, query, skipRefresh: true, skipCryptoRetry });
    }
    catch (refreshError) {
      // 网络断开/服务重启导致 refresh 失败，不能当成登录失效清掉会话。
      if (refreshError?.status !== 401 && refreshError?.status !== 403) throw refreshError;
    }
  }
  if (!response.ok || (payload && payload.code && payload.code !== 'OK')) {
    const error = new Error(friendlyErrorMessage(payload?.message, '操作未成功，请稍后再试'));
    error.code = payload?.code;
    error.status = response.status;
    if (response.status === 401) {
      clearSession();
      window.dispatchEvent(new Event('auth-expired'));
    }
    throw error;
  }
  return payload?.data;
}
export async function refreshAccess() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const headers = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      [CLIENT_PUBLIC_KEY_HEADER]: await getClientPublicKeyHeader()
    };
    const body = JSON.stringify(await encryptRequestBody({}));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let response;
    try {
      response = await fetch('/api/v1/auth/refresh', {
        method: 'POST', headers, credentials: 'include', body, signal: controller.signal
      });
    } catch (_) {
      throw new Error('网络开小差了，请稍后再试');
    } finally {
      clearTimeout(timeout);
    }
    const payload = await decodePayload(response).catch(() => null);
    if (!response.ok || payload?.code !== 'OK' || !payload.data?.accessToken) {
      const error = new Error(response.status === 401 || response.status === 403
        ? '登录状态已失效' : '登录状态刷新失败，请稍后再试');
      error.status = response.status;
      error.code = payload?.code;
      throw error;
    }
    store.token = payload.data.accessToken;
    return store.token;
  })();
  try { return await refreshing; } finally { refreshing = null; }
}
export function request(path, options) { return send(path, options); }
