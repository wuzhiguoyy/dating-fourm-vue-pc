import { store, toast, clearSession } from './store/index.js?v=20261225-1';
import { api } from './api/index.js?v=20261225-1';
import { router, route, view, navigate } from './router/index.js?v=20261225-1';
import { refreshAccess } from './api/http.js?v=20261225-1';
import { loadVueFile } from './lib/sfc.js?v=20261225-1';
import { fmt, photo } from './utils/index.js?v=20261225-1';
import { localChat } from './store/chat.js?v=20261225-1';
import { uploadImage, uploadVideo, clearVideoUploadResume, hasPendingVideoUpload } from './api/upload.js?v=20261225-1';
import { signal } from './realtime/signal.js?v=20261225-1';
import { call } from './realtime/call.js?v=20261225-1';
import { friendlyErrorMessage } from './utils/errors.js?v=20261225-1';
import { renderGoogleButton } from './google-auth.js?v=20261225-1';


window.__app = { store, toast, api, router, util: { fmt, photo }, chat: localChat, uploadImage, uploadVideo, clearVideoUploadResume, hasPendingVideoUpload, signal, call, friendlyErrorMessage, clearSession, googleAuth: { renderGoogleButton } };
window.addEventListener('auth-expired', () => {
  if (!router.routes[route.name]?.public) navigate('welcome');
});

function showStartupRetry() {
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML = '<div class="empty"><strong>网络开小差了</strong><br>请检查网络后重试<br><button type="button" id="startup-retry" class="btn btn-primary btn-sm" style="margin-top:12px">重试</button></div>';
  document.getElementById('startup-retry')?.addEventListener('click', () => location.reload());
}

(async () => {
  // 未登录访客不发送 refresh：只有本浏览器成功登录过才恢复会话，避免无意义的 401。
  if (localStorage.getItem('shengyu:session') === '1') {
    try { await refreshAccess(); if (store.token) store.user = await api.profile.getMyProfile(); }
    catch (error) {
      // 只有服务器明确说登录失效才退出；API 重启/断网的瞬时失败保留登录态，避免误踢。
      if (error?.status === 401 || error?.status === 403) clearSession();
      else { showStartupRetry(); return; }
    }
  }
  await router.start();
  const Root = {
    setup() { return { view, route, store }; },
    render() {
      return Vue.h('div', { class: 'root' }, [
        this.view ? Vue.h(this.view, { key: this.route.name + JSON.stringify(this.route.params) }) : Vue.h('div', { class: 'loading' }, '加载中…'),
        Vue.h('audio', { id: 'remote-call-audio', autoplay: true, playsinline: true, style: 'display:none' }),
        Vue.h('div', { class: ['toast', this.store.toast.show ? 'show' : ''] }, this.store.toast.msg)
      ]);
    }
  };
  const app = Vue.createApp(Root);
  app.component('BottomNav', await loadVueFile('/src/components/BottomNav.vue'));
  app.component('SelectField', await loadVueFile('/src/components/SelectField.vue'));
  app.component('GoogleSignIn', await loadVueFile('/src/components/GoogleSignIn.vue'));
  app.mount('#app');
  Vue.watch(() => store.token, token => { if (token) signal.connect(); else signal.disconnect(); }, { immediate: true });
})();
