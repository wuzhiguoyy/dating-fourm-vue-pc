import { store } from './index.js?v=20261225-1';

const DB_NAME = 'shengyu-local-chat';
const DB_VERSION = 2;

function currentUserId() {
  const userId = store.user?.userId;
  return userId == null ? '' : String(userId);
}

function open() {
  return new Promise((resolve, reject) => {
    const ownerUserId = currentUserId();
    if (!ownerUserId) { reject(new Error('请先登录')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      const messages = db.objectStoreNames.contains('messages')
        ? req.transaction.objectStore('messages')
        : db.createObjectStore('messages', { keyPath: 'id' });
      if (!messages.indexNames.contains('ownerUserId')) {
        messages.createIndex('ownerUserId', 'ownerUserId', { unique: false });
      }
      // v1 的消息没有 ownerUserId：归给升级后首个登录使用的账号。
      const cursorReq = messages.openCursor();
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return;
        if (!cursor.value.ownerUserId) cursor.update({ ...cursor.value, ownerUserId });
        cursor.continue();
      };
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('请关闭其他 soulmdo 页面后再试'));
  });
}
function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction('messages', mode); const store = t.objectStore('messages'); let result;
    try { result = fn(store); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(result && 'result' in result ? result.result : result);
    t.onerror = () => reject(t.error);
  });
}
export async function listMessages(peerId) {
  const db = await open();
  const all = await tx(db, 'readonly', store => store.getAll());
  const owner = currentUserId();
  return (all || []).filter(m => String(m.ownerUserId || '') === owner && String(m.peerId) === String(peerId)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
export async function listConversations() {
  const db = await open();
  const all = await tx(db, 'readonly', store => store.getAll());
  const owner = currentUserId();
  const map = new Map();
  const unread = new Map();
  for (const m of (all || [])) {
    if (String(m.ownerUserId || '') !== owner) continue;
    const key = String(m.peerId);
    if (!map.has(key) || m.createdAt > map.get(key).createdAt) map.set(key, m);
    if (m.direction === 'in' && !m.read && !m.recalled) unread.set(key, (unread.get(key) || 0) + 1);
  }
  return [...map.values()].map(m => ({ ...m, unread: unread.get(String(m.peerId)) || 0 }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}
async function putMessage(peerId, peerName, peerAvatar, text, direction, id, createdAt, extra = {}) {
  const db = await open();
  // Vue 的 selectedImages / retry(message).images 是响应式 Proxy，IndexedDB 不能结构化克隆 Proxy。
  // 写入前复制成普通数组和普通对象，保留 mediaId/src/widthPx/heightPx/url 等全部图片字段。
  const images = Array.isArray(extra.images) ? extra.images.map(image => ({ ...image })) : [];
  const message = {
    id, ownerUserId: currentUserId(), peerId: String(peerId), peerName: peerName || '同频的人', peerAvatar: peerAvatar || null,
    text: text || '', type: extra.type || (images.length ? 'IMAGE' : 'TEXT'), direction: direction || 'out',
    createdAt: createdAt || new Date().toISOString(), images, recalled: Boolean(extra.recalled),
    clientMessageId: extra.clientMessageId || id, status: extra.status || (direction === 'out' ? 'sent' : undefined)
  };
  await tx(db, 'readwrite', store => store.put(message));
  return message;
}
export async function addMessage(peerId, peer, text, type = 'TEXT') {
  return putMessage(peerId, peer?.nickname, peer?.avatarUrl, text, 'out', newId(), new Date().toISOString(), { type });
}
export async function addOutgoing(peerId, peer, text, id, options = {}) {
  const clientMessageId = options.clientMessageId || id || newId();
  return putMessage(peerId, peer?.nickname, peer?.avatarUrl, text, 'out', id || clientMessageId,
    options.createdAt || new Date().toISOString(), {
      images: options.images || [], clientMessageId, status: options.status || 'sent', type: options.type
    });
}
export async function addIncoming(peerId, senderName, text, clientMessageId, createdAt, options = {}) {
  const cid = clientMessageId || newId();
  const existing = (await listMessages(peerId)).find(message => message.id === 'in-' + cid);
  if (existing) return existing;
  return putMessage(peerId, senderName, null, text, 'in', 'in-' + cid, createdAt,
    { images: options.images || [], clientMessageId: cid, type: options.type, read: false });
}
async function patchByClientId(peerId, clientMessageId, patch) {
  const db = await open();
  const all = await tx(db, 'readonly', store => store.getAll());
  const owner = currentUserId();
  const target = (all || []).find(m => String(m.ownerUserId || '') === owner && String(m.peerId) === String(peerId)
    && (m.clientMessageId === clientMessageId || m.id === clientMessageId
      || m.id === 'in-' + clientMessageId));
  if (!target) return null;
  const updated = { ...target, ...patch };
  await tx(db, 'readwrite', store => store.put(updated));
  return updated;
}
async function patchManyByClientId(peerId, clientMessageIds, patch) {
  const updated = [];
  for (const id of [...new Set(clientMessageIds || [])]) {
    const message = await patchByClientId(peerId, id, patch);
    if (message) updated.push(message);
  }
  return updated;
}

async function patchByClientIdAnyPeer(clientMessageId, patch) {
  const db = await open();
  const all = await tx(db, 'readonly', store => store.getAll());
  const owner = currentUserId();
  const target = (all || []).find(m => String(m.ownerUserId || '') === owner
    && (m.clientMessageId === clientMessageId || m.id === clientMessageId || m.id === 'in-' + clientMessageId));
  if (!target) return null;
  const updated = { ...target, ...patch };
  await tx(db, 'readwrite', store => store.put(updated));
  return updated;
}
async function patchManyByClientIdAnyPeer(clientMessageIds, patch) {
  const updated = [];
  for (const id of [...new Set(clientMessageIds || [])]) {
    const message = await patchByClientIdAnyPeer(id, patch);
    if (message) updated.push(message);
  }
  return updated;
}
export async function removeConversation(peerId) {
  const db = await open();
  const all = await tx(db, 'readonly', store => store.getAll());
  const owner = currentUserId();
  for (const m of (all || [])) if (String(m.ownerUserId || '') === owner && String(m.peerId) === String(peerId)) await tx(db, 'readwrite', store => store.delete(m.id));
}

/**
 * 将服务端持久化的消息合并进本地 IndexedDB。
 * clientMessageId 是幂等键：发送方 id = clientMessageId，接收方 id = in- + clientMessageId。
 */
export async function mergeServerMessages(peerId, peer, items) {
  if (!Array.isArray(items) || !items.length) return [];
  const db = await open();
  const owner = currentUserId();
  const all = await tx(db, 'readonly', store => store.getAll());
  const localById = new Map((all || []).filter(m => String(m.ownerUserId || '') === owner)
    .map(m => [String(m.id), m]));
  const merged = [];
  for (const item of items) {
    const cid = String(item.clientMessageId || '');
    if (!cid) continue;
    const fromMe = String(item.senderId) === owner;
    const id = fromMe ? cid : 'in-' + cid;
    const existing = localById.get(id);
    const recalled = Boolean(item.recalledAt);
    const images = recalled ? [] : (Array.isArray(item.images) ? item.images : []).map(image => {
      const old = (existing?.images || []).find(prev => String(prev.mediaId) === String(image.mediaId));
      return old?.src ? { ...old, ...image, src: old.src } : { ...image };
    });
    const createdAt = item.createdAt
      ? new Date(Number(item.createdAt)).toISOString()
      : (existing?.createdAt || new Date().toISOString());
    let status = existing?.status || 'sent';
    if (fromMe) {
      if (item.readAt) status = 'read';
      else if (item.deliveredAt) status = 'delivered';
      else status = 'sent';
    }
    const message = {
      ...(existing || {}),
      id, ownerUserId: owner, peerId: String(peerId),
      peerName: fromMe
        ? (peer?.nickname || existing?.peerName || '同频的人')
        : (item.senderName || existing?.peerName || '同频的人'),
      peerAvatar: existing?.peerAvatar || (!fromMe ? null : (peer?.avatarUrl || null)),
      text: recalled ? '' : (item.content || ''),
      type: images.length ? 'IMAGE' : 'TEXT',
      direction: fromMe ? 'out' : 'in',
      createdAt, images, recalled,
      clientMessageId: cid, status,
      read: fromMe ? Boolean(existing?.read) : (Boolean(item.readAt) || Boolean(existing?.read))
    };
    await tx(db, 'readwrite', store => store.put(message));
    localById.set(id, message);
    merged.push(message);
  }
  return merged;
}
export const localChat = {
  listMessages, listConversations, addMessage, addOutgoing, addIncoming, removeConversation,
  patchByClientId, patchManyByClientId, patchByClientIdAnyPeer, patchManyByClientIdAnyPeer, mergeServerMessages
};
