const STORAGE_KEY = 'soulmdo:adult-zone:passed';
let remembered = null;

export function hasAdultAccess() {
  if (remembered !== null) return remembered;
  try {
    remembered = sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {
    remembered = false;
  }
  return remembered;
}

export function grantAdultAccess() {
  remembered = true;
  try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch (_) { /* session storage unavailable */ }
}

export function revokeAdultAccess() {
  remembered = false;
  try { sessionStorage.removeItem(STORAGE_KEY); } catch (_) { /* session storage unavailable */ }
}
