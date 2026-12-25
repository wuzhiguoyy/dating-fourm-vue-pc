<template>
  <div class="auth-page">
    <aside class="auth-visual">
      <div class="auth-visual-brand"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span>soulmdo.com</span></div>
      <div class="auth-visual-copy">
        <div class="eyebrow">HEAR YOUR FREQUENCY</div>
        <h2>听见同频，<br><em>慢慢靠近。</em></h2>
        <p>从一个共同兴趣开始，<br>用文字和声音，认识世界各地同频的人。</p>
      </div>
      <div class="auth-visual-foot"><span>VOICE-FIRST SOCIAL</span><span>GLOBAL · 2026</span></div>
    </aside>
    <div class="auth-panel">
      <div class="auth-head"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span></div><div class="eyebrow">SET A NEW PASSWORD</div><h1 class="auth-title">设置新密码。</h1><p class="auth-sub">保存后会退出其他设备上的旧登录态。</p><form @submit.prevent="submit"><div class="field"><label>重置令牌</label><input v-model.trim="token" placeholder="邮件链接中的 token" required></div><div class="field"><label>新密码</label><input v-model="newPassword" type="password" autocomplete="new-password" placeholder="8–32 位，含字母与数字" required></div><div class="field"><label>确认新密码</label><input v-model="confirmPassword" type="password" autocomplete="new-password" placeholder="再输入一次新密码" required></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="loading">{{loading?'保存中…':'保存新密码'}}</button></form>
    </div>
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { token: window.__app.router.route.params.token || '', newPassword: '', confirmPassword: '', loading: false, error: '' }; },
  methods: { async submit() { if (this.newPassword !== this.confirmPassword) { this.error = '两次输入的密码不一致'; return; } this.loading = true; this.error = ''; try { await window.__app.api.auth.resetPassword({ token: this.token, newPassword: this.newPassword, confirmPassword: this.confirmPassword }); window.__app.store.token = null; try { localStorage.removeItem('shengyu:session'); } catch (_) {} navigate('reset-done'); } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading = false; } } }
};
</script>
