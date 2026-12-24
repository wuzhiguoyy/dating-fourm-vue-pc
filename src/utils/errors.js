const DEFAULT_FALLBACK = '操作未成功，请稍后再试';
const NETWORK_FALLBACK = '网络开小差了，请稍后再试';

// 浏览器/运行时/底层接口的异常原文不能直接展示给用户。
const NETWORK_RE = /(Failed to fetch|NetworkError|Load failed|fetch failed|ERR_NETWORK|ERR_CONNECTION|timed out|timeout|网络请求失败|网络异常)/i;
const TECHNICAL_RE = /(DataCloneError|DOMException|[A-Z][A-Za-z]+(?:Error|Exception)\b|Exception\b|IndexedDB|indexedDB|localStorage|sessionStorage|WebSocket|WebCrypto|crypto\.subtle|Cannot read|is not (?:defined|a function)|is not a function|Uncaught|stack|\b(?:RSA|AES|JWT|CORS|Origin|fetch|token|JSON)\b|SQL|Redis|RabbitMQ|MinIO|HTTP\s*\d{3}|状态码|接口|请求报文|报文|加密|解密|公钥|协议不匹配|网关|端口|信令|服务端|服务器|后台服务|本地保存|保存到本地|本地存储|本地写入|异常|令牌|类型错误|引用错误|语法错误|运行时错误|未知错误)/i;

export function friendlyErrorMessage(value, fallback = DEFAULT_FALLBACK) {
  let raw = '';
  if (typeof value === 'string') raw = value;
  else if (value && typeof value.message === 'string') raw = value.message;
  raw = raw.trim();
  if (!raw) return fallback;
  if (NETWORK_RE.test(raw)) return NETWORK_FALLBACK;
  if (raw.length > 120 || TECHNICAL_RE.test(raw)) return fallback;
  return raw;
}
