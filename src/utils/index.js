const PHOTOS = ['/assets/photos/x01.jpg', '/assets/photos/x03.jpg', '/assets/photos/x05.jpg', '/assets/photos/x09.jpg', '/assets/photos/x12.jpg'];
export function fmt(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function photo(seed) {
  const s = String(seed || '');
  let n = 0; for (const c of s) n += c.charCodeAt(0);
  return PHOTOS[Math.abs(n) % PHOTOS.length];
}
