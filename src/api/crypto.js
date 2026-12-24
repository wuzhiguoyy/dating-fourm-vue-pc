const ALGORITHM = 'RSA-OAEP-256+A256GCM';
const CLIENT_PUBLIC_KEY_HEADER = 'X-Client-Public-Key';
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function getCrypto() {
  const webCrypto = globalThis.crypto;
  if (!webCrypto || !webCrypto.subtle) {
    throw new Error('页面已更新，请刷新后重试');
  }
  return webCrypto;
}

function toBase64(bytes) {
  let binary = '';
  const chunks = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunks) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunks));
  }
  return btoa(binary);
}

function fromBase64(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isEnvelope(value) {
  return Boolean(value) && typeof value === 'object'
    && value.alg === ALGORITHM
    && typeof value.encryptedKey === 'string'
    && typeof value.iv === 'string'
    && typeof value.ciphertext === 'string';
}

let clientKeyPairPromise = null;

function getClientKeyPair() {
  if (!clientKeyPairPromise) {
    clientKeyPairPromise = (async () => {
      const webCrypto = getCrypto();
      return webCrypto.subtle.generateKey({
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256'
      }, true, ['encrypt', 'decrypt']);
    })().catch(error => {
      clientKeyPairPromise = null;
      throw error;
    });
  }
  return clientKeyPairPromise;
}

let clientPublicKeyPromise = null;

export function getClientPublicKeyHeader() {
  if (!clientPublicKeyPromise) {
    clientPublicKeyPromise = (async () => {
      const webCrypto = getCrypto();
      const pair = await getClientKeyPair();
      const spki = await webCrypto.subtle.exportKey('spki', pair.publicKey);
      return toBase64(new Uint8Array(spki));
    })().catch(error => {
      clientPublicKeyPromise = null;
      throw error;
    });
  }
  return clientPublicKeyPromise;
}

async function decryptEnvelope(envelope) {
  if (!isEnvelope(envelope)) throw new Error('暂时无法连接，请稍后重试');
  const webCrypto = getCrypto();
  const pair = await getClientKeyPair();
  const wrappedKeyText = await webCrypto.subtle.decrypt(
    { name: 'RSA-OAEP' }, pair.privateKey, fromBase64(envelope.encryptedKey));
  const rawAesKey = fromBase64(decoder.decode(wrappedKeyText));
  const aesKey = await webCrypto.subtle.importKey(
    'raw', rawAesKey, { name: 'AES-GCM' }, false, ['decrypt']);
  const plaintext = await webCrypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(envelope.iv) }, aesKey, fromBase64(envelope.ciphertext));
  return JSON.parse(decoder.decode(plaintext));
}

let serverKey = null;
let serverKeyPromise = null;

async function fetchServerKey() {
  const webCrypto = getCrypto();
  const response = await fetch('/api/v1/crypto/public-key', {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      [CLIENT_PUBLIC_KEY_HEADER]: await getClientPublicKeyHeader()
    },
    credentials: 'include',
    cache: 'no-store'
  });
  const rawPayload = await response.json().catch(() => null);
  if (!rawPayload) throw new Error('暂时无法连接，请稍后重试');
  const payload = isEnvelope(rawPayload) ? await decryptEnvelope(rawPayload) : rawPayload;
  if (!response.ok || payload?.code !== 'OK' || !payload.data) {
    const error = new Error(payload?.message || '暂时无法连接，请稍后重试');
    error.code = payload?.code;
    error.status = response.status;
    throw error;
  }
  const { keyId, algorithm, publicKey } = payload.data;
  if (algorithm !== ALGORITHM || !keyId || !publicKey) {
    throw new Error('页面已更新，请刷新后重试');
  }
  const imported = await webCrypto.subtle.importKey(
    'spki', fromBase64(publicKey), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  return { keyId, publicKey: imported };
}

function getServerKey() {
  if (serverKey) return Promise.resolve(serverKey);
  if (!serverKeyPromise) {
    serverKeyPromise = fetchServerKey()
      .then(key => { serverKey = key; return key; })
      .finally(() => { serverKeyPromise = null; });
  }
  return serverKeyPromise;
}

export function resetServerKey() {
  serverKey = null;
  serverKeyPromise = null;
}

export async function encryptRequestBody(body) {
  const webCrypto = getCrypto();
  const [pair, key] = await Promise.all([getClientKeyPair(), getServerKey()]);
  const aesKey = await webCrypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = webCrypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await webCrypto.subtle.encrypt(
    { name: 'AES-GCM', iv }, aesKey, encoder.encode(JSON.stringify(body)));
  const rawAesKey = await webCrypto.subtle.exportKey('raw', aesKey);
  const wrappedKeyText = encoder.encode(toBase64(new Uint8Array(rawAesKey)));
  const encryptedKey = await webCrypto.subtle.encrypt(
    { name: 'RSA-OAEP' }, key.publicKey, wrappedKeyText);
  return {
    alg: ALGORITHM,
    keyId: key.keyId,
    encryptedKey: toBase64(new Uint8Array(encryptedKey)),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext))
  };
}

export async function decryptResponsePayload(payload) {
  return isEnvelope(payload) ? decryptEnvelope(payload) : payload;
}

export function isEncryptedPayload(payload) {
  return isEnvelope(payload);
}

export { ALGORITHM, CLIENT_PUBLIC_KEY_HEADER };
