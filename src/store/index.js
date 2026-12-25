import { friendlyErrorMessage } from '../utils/errors.js?v=20261225-1';
import { revokeAdultAccess } from '../lib/adultAccess.js?v=20261225-1';

export const store = Vue.reactive({
  token: null,
  user: null,
  unread: 0,
  toast: { show: false, msg: '' }
});
let toastTimer = null;
export function toast(msg) {
  store.toast.msg = friendlyErrorMessage(msg);
  store.toast.show = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { store.toast.show = false; }, 2800);
}
export function clearSession() {
  store.token = null;
  store.user = null;
  store.unread = 0;
  revokeAdultAccess();
  try { localStorage.removeItem('shengyu:session'); } catch (_) { /* storage unavailable */ }
}
