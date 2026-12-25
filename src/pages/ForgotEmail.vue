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
      <div class="auth-head"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span><a class="btn btn-ghost btn-sm" href="#/login">返回登录</a></div><div class="eyebrow">FIND YOUR WAY BACK</div><h1 class="auth-title">找回密码。</h1><p class="auth-sub">输入注册邮箱，我们会发送一封 15 分钟内有效的重置邮件。</p><form @submit.prevent="submit"><div class="field"><label>注册邮箱</label><input v-model.trim="email" type="email" autocomplete="email" placeholder="you@example.com" required></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="loading">{{loading?'发送中…':'发送重置链接'}}</button></form>
    </div>
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default { data() { return { email: '', loading: false, error: '' }; }, methods: { async submit() { this.loading = true; this.error = ''; try { await window.__app.api.auth.forgotPassword({ email: this.email.trim() }); navigate('forgot-sent', { email: this.email.trim() }); } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading = false; } } } };
</script>
