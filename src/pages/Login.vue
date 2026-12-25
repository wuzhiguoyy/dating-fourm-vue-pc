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
      <div class="auth-head"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span><a class="btn btn-ghost btn-sm" href="#/welcome">返回</a></div>
      <div class="eyebrow">WELCOME BACK</div><h1 class="auth-title">欢迎回来。</h1><p class="auth-sub">用邮箱登录，继续你们的同频。</p>
      <form @submit.prevent="submit"><div class="field"><label>邮箱</label><input v-model.trim="email" type="email" autocomplete="email" placeholder="you@example.com" required></div><div class="field"><label>密码</label><input v-model="password" type="password" autocomplete="current-password" placeholder="请输入密码" required></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="loading">{{loading?'登录中…':'登录'}}</button></form>
      <GoogleSignIn @credential="handleGoogleCredential" />
      <div v-if="googleLoading" class="oauth-hint">正在登录 Google…</div>
      <div class="auth-foot"><a class="link" href="#/forgot-email">忘记密码？</a><br><a class="link" href="#/register">用邮箱注册</a></div>
    </div>
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { email: '', password: '', loading: false, googleLoading: false, error: '' }; },
  methods: {
    async handleGoogleCredential(credential) {
      if (this.googleLoading || this.loading) return;
      this.googleLoading = true; this.error = '';
      try {
        const res = await window.__app.api.auth.googleLogin({ idToken: credential });
        localStorage.setItem('shengyu:session', '1');
        window.__app.store.token = res.accessToken;
        window.__app.store.user = await window.__app.api.profile.getMyProfile();
        window.__app.toast('欢迎回来');
        navigate(window.__app.store.user.onboardingCompleted ? 'discover' : 'onboarding-profile');
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.googleLoading = false; }
    },
    async submit() {
      if (this.googleLoading) return;
      this.loading = true; this.error = '';
      try {
        const res = await window.__app.api.auth.login({ email: this.email.trim(), password: this.password });
        localStorage.setItem('shengyu:session', '1');
        window.__app.store.token = res.accessToken;
        window.__app.store.user = await window.__app.api.profile.getMyProfile();
        window.__app.toast('欢迎回来');
        navigate(window.__app.store.user.onboardingCompleted ? 'discover' : 'onboarding-profile');
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading = false; }
    }
  }
};
</script>
