import { store, toast } from '../store/index.js?v=20261225-1';
import { localChat } from '../store/chat.js?v=20261225-1';
import { playMessageReceived } from './audio.js?v=20261225-1';
import { friendlyErrorMessage } from '../utils/errors.js?v=20261225-1';
import { refreshAccess } from '../api/http.js?v=20261225-1';

export const signalState = Vue.reactive({
  connected: false,
  connecting: false,
  lastPongAt: null,
  lastError: ''
});

let socket = null;
let pingTimer = null;
let reconnectTimer = null;
let retryCount = 0;
let manualClose = false;
const listeners = new Map();
const pending = new Map();

function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}
function emit(type, payload) {
  const handlers = listeners.get(type);
  if (handlers) [...handlers].forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } });
}
export function on(type, handler) {
  if (!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(handler);
  return () => { const handlers = listeners.get(type); if (handlers) handlers.delete(handler); };
}
function failPending(reason) {
  for (const requestId of [...pending.keys()]) {
    const pendingMessage = pending.get(requestId);
    pending.delete(requestId);
    emit('send-failed', { requestId, message: reason });
    if (pendingMessage) {
      localChat.patchByClientId(pendingMessage.peerId, requestId, { status: 'failed' })
        .then(updated => { if (updated) emit('message-updated', updated); }).catch(() => {});
    }
  }
}
function startPing() {
  stopPing();
  const ping = () => { if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'PING', requestId: uuid(), timestamp: Date.now() })); };
  ping();
  pingTimer = setInterval(ping, 25000);
}
function stopPing() { if (pingTimer) clearInterval(pingTimer); pingTimer = null; }
function scheduleReconnect() {
  if (manualClose || !store.token) return;
  if (reconnectTimer) clearTimeout(reconnectTimer);
  const delay = Math.min(15000, 1500 * (retryCount + 1));
  retryCount += 1;
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    if (!store.token) return;
    // WebSocket 握手不会触发 HTTP 的 401 refresh；重连前先换新 access token。
    try { await refreshAccess(); } catch (_) { /* 网络暂时不可用就继续用旧 token 退避重试 */ }
    if (!manualClose && store.token) connect();
  }, delay);
}
export function connect() {
  if (!store.token) return;
  if (socket && (socket.readyState === WebSocket.CONNECTING || socket.readyState === WebSocket.OPEN)) return;
  manualClose = false;
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  signalState.connecting = true;
  // HTTP 局域网部署直接连接 8384；HTTPS 部署走同源 /ws（nginx 需代理到 8384），
  // 否则浏览器会把 wss://host:8384 当成未配置 TLS 的连接并返回握手失败。
  const secure = location.protocol === 'https:';
  const url = secure
    ? `wss://${location.host}/ws?token=${encodeURIComponent(store.token)}`
    : `ws://${location.hostname}:8384/ws?token=${encodeURIComponent(store.token)}`;
  let ws;
  try { ws = new WebSocket(url); } catch (e) { signalState.connecting = false; signalState.lastError = '网络开小差了'; scheduleReconnect(); return; }
  socket = ws;
  ws.onopen = () => {
    if (socket !== ws) return;
    signalState.connected = true;
    signalState.connecting = false;
    signalState.lastError = '';
    retryCount = 0;
    startPing();
  };
  ws.onmessage = event => {
    if (socket !== ws) return;
    let frame;
    try { frame = JSON.parse(event.data); } catch (_) { return; }
    handleFrame(frame);
  };
  ws.onerror = () => { if (socket === ws) signalState.lastError = '网络开小差了'; };
  ws.onclose = () => {
    if (socket !== ws) return;
    socket = null;
    signalState.connected = false;
    signalState.connecting = false;
    stopPing();
        failPending('网络开小差了，消息未发送');
    if (!manualClose) scheduleReconnect();
  };
}
export function disconnect() {
  manualClose = true;
  if (reconnectTimer) { clearTimeout(reconnectTimer); reconnectTimer = null; }
  stopPing();
  if (socket) { const ws = socket; socket = null; try { ws.close(1000, 'logout'); } catch (_) {} }
  signalState.connected = false;
  signalState.connecting = false;
  failPending('已退出登录，消息未发送');
}
export function sendChat(peerId, peer, text, images = [], fixedId = '') {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
  toast('网络开小差了，请稍后重试');
    return false;
  }
  const content = text || '';
  if (!content.trim() && !images.length) return false;
  const requestId = fixedId || uuid();
  pending.set(requestId, { peerId: String(peerId), peer, text: content, images });
  const data = { content, clientMessageId: requestId };
  if (images.length) data.imageMediaIds = images.map(image => image.mediaId).filter(Boolean);
  // 雪花 ID 超过 JS Number 安全范围，to 以十进制字符串发送，由 Jackson 转回 Long。
  const payload = JSON.stringify({ type: 'CHAT_SEND', requestId, to: String(peerId), data, timestamp: Date.now() });
  localChat.addOutgoing(peerId, peer, content, requestId, { status: 'sending', images })
    .then(message => {
      emit('message', message);
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(payload);
      } else {
        pending.delete(requestId);
        localChat.patchByClientId(peerId, requestId, { status: 'failed' }).catch(() => {});
        toast('网络开小差了，消息未发送');
      }
    })
    .catch(() => {
      pending.delete(requestId);
      toast('消息没有发出去，请再试一次');
    });
  return true;
}
/**
 * 发送任意已由网关允许的实时协议帧（呼叫信令等）。
 */
export function sendFrame(frame) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    toast('网络开小差了，请稍后重试');
    return false;
  }
  socket.send(JSON.stringify({ requestId: frame.requestId || uuid(), timestamp: Date.now(), ...frame }));
  return true;
}
async function handleChatMessage(frame) {
  const data = frame.data || {};
  const peerId = String(data.senderId || '');
  if (!peerId) return;
  const text = String(data.content || '');
  const clientMessageId = data.clientMessageId || uuid();
  const images = await cacheImages(Array.isArray(data.images) ? data.images : []);
  try {
    const message = await localChat.addIncoming(peerId, data.senderName || '同频的人', text,
      clientMessageId, frame.timestamp ? new Date(frame.timestamp).toISOString() : undefined, { images });
    sendFrame({ type: 'CHAT_DELIVERED', to: peerId, data: { clientMessageId } });
    emit('message', message);
    const route = window.__app?.router?.route;
    if (!(route && route.name === 'chat' && String(route.params.id) === peerId)) {
      toast((message.peerName || '新朋友') + '：' + (text || '发来一张图片'));
      playMessageReceived();
    }
  } catch (_) { toast('新消息接收失败，请刷新页面查看'); }
}
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function cacheImages(images) {
  const out = [];
  for (const image of images) {
    const item = { mediaId: image.mediaId, widthPx: image.widthPx, heightPx: image.heightPx, url: image.url };
    if (image.url) {
      try {
        const response = await fetch(image.url);
        if (response.ok) item.src = await blobToDataUrl(await response.blob());
      } catch (_) { /* 图片直链不可读时保留短时 URL，至少当前页面可显示 */ }
    }
    item.src = item.src || item.url;
    out.push(item);
  }
  return out;
}
async function handleAck(frame) {
  const pendingMessage = pending.get(frame.requestId);
  if (!pendingMessage) return;
  pending.delete(frame.requestId);
  try {
    const message = await localChat.patchByClientId(pendingMessage.peerId, frame.requestId, { status: 'sent' });
    if (message) emit('message-updated', message);
    if (frame.data && frame.data.queued) toast('消息已发送');
  } catch (_) { toast('消息已送达，请刷新页面查看'); }
}
async function handleDelivered(frame) {
  const clientMessageId = frame.data?.clientMessageId;
  if (!clientMessageId) return;
  const peerId = String(frame.data?.senderId || frame.from || '');
  let message = peerId ? await localChat.patchByClientId(peerId, clientMessageId, { status: 'delivered' }) : null;
  if (!message) message = await localChat.patchByClientIdAnyPeer(clientMessageId, { status: 'delivered' });
  if (message) emit('message-updated', message);
}
async function handleRead(frame) {
  const peerId = String(frame.data?.senderId || frame.from || '');
  const ids = Array.isArray(frame.data?.clientMessageIds) ? frame.data.clientMessageIds : [];
  if (!ids.length) return;
  let updated = peerId ? await localChat.patchManyByClientId(peerId, ids, { status: 'read' }) : [];
  if (!updated.length) updated = await localChat.patchManyByClientIdAnyPeer(ids, { status: 'read' });
  for (const message of updated) emit('message-updated', message);
}
async function handleRecall(frame) {
  const data = frame.data || {};
  const clientMessageId = data.clientMessageId;
  if (!clientMessageId) return;
  const myId = String(store.user?.userId || '');
  const senderId = String(data.senderId || '');
  const fromMe = senderId ? senderId === myId : String(frame.from) === myId;
  const peerId = fromMe ? String(data.peerId || '') : (senderId || String(frame.from || ''));
  const patch = { recalled: true, text: '', images: [] };
  let message = peerId ? await localChat.patchByClientId(peerId, clientMessageId, patch) : null;
  // frame.from 是 JSON number，18 位雪花 id 会丢精度；按 clientMessageId 全库兜底。
  if (!message) message = await localChat.patchByClientIdAnyPeer(clientMessageId, patch);
  if (message) emit('message-updated', message);
}
function handleError(frame) {
  const message = frame.data?.message || '消息发送失败，请稍后重试';
  if (frame.requestId && pending.has(frame.requestId)) {
    const pendingMessage = pending.get(frame.requestId);
    pending.delete(frame.requestId);
    signalState.lastError = friendlyErrorMessage(message, '请稍后再试');
    toast('消息没有发出去：' + friendlyErrorMessage(message, '请稍后再试'));
    emit('send-failed', { requestId: frame.requestId, message });
    if (pendingMessage) {
      localChat.patchByClientId(pendingMessage.peerId, frame.requestId, { status: 'failed' })
        .then(updated => { if (updated) emit('message-updated', updated); }).catch(() => {});
    }
  } else {
    signalState.lastError = friendlyErrorMessage(message, '请稍后再试');
    toast(message);
  }
  emit('ERROR', frame);
}
function handleFrame(frame) {
  if (!frame || !frame.type) return;
  if (frame.type === 'PONG') { signalState.lastPongAt = Date.now(); return; }
  if (frame.type === 'CHAT_MESSAGE') { handleChatMessage(frame); return; }
  if (frame.type === 'CHAT_SENT') { handleAck(frame); return; }
  if (frame.type === 'CHAT_DELIVERED') { handleDelivered(frame); return; }
  if (frame.type === 'CHAT_READ') { handleRead(frame); return; }
  if (frame.type === 'CHAT_RECALL') { handleRecall(frame); return; }
  if (frame.type === 'ERROR') { handleError(frame); return; }
  emit(frame.type, frame);
}
export const signal = { state: signalState, connect, disconnect, sendChat, sendFrame, on };
