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
    <div class="eyebrow">START WITH AN EMAIL</div><h1 class="auth-title">从一封邮件开始。</h1><p class="auth-sub">验证码 10 分钟内有效，同一邮箱 60 秒后可重发。</p>
    <form @submit.prevent="submit"><div class="field"><label>邮箱</label><input v-model.trim="email" type="email" autocomplete="email" placeholder="you@example.com" required></div>
    <div class="field"><label>验证码</label><div class="field-row"><input v-model.trim="code" inputmode="numeric" maxlength="6" placeholder="6 位验证码" required style="flex:1"><button type="button" class="btn btn-ghost btn-sm" :disabled="countdown>0 || sending" @click="sendCode">{{countdown>0?countdown+'s 后重发':(sending?'发送中…':'获取验证码')}}</button></div></div>
    <div class="field"><label>密码</label><input v-model="password" type="password" autocomplete="new-password" placeholder="8–32 位，含字母与数字" required></div><div class="field"><label>确认密码</label><input v-model="confirmPassword" type="password" autocomplete="new-password" placeholder="再输入一次密码" required></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="loading">{{loading?'创建中…':'创建账号'}}</button></form>
    <GoogleSignIn @credential="handleGoogleCredential" />
    <div v-if="googleLoading" class="oauth-hint">正在使用 Google 继续…</div>
    <div class="auth-foot">已有账号？<a class="link" href="#/login">去登录</a></div>
    </div>
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { email: '', code: '', password: '', confirmPassword: '', loading: false, googleLoading: false, sending: false, countdown: 0, timer: null, error: '' }; },
  beforeUnmount() { clearInterval(this.timer); },
  methods: {
    async handleGoogleCredential(credential) {
      if (this.googleLoading || this.loading) return;
      this.googleLoading = true; this.error = '';
      try {
        const res = await window.__app.api.auth.googleLogin({ idToken: credential });
        localStorage.setItem('shengyu:session', '1');
        window.__app.store.token = res.accessToken;
        window.__app.store.user = await window.__app.api.profile.getMyProfile();
        window.__app.toast('Google 登录成功');
        navigate(window.__app.store.user.onboardingCompleted ? 'discover' : 'onboarding-profile');
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.googleLoading = false; }
    },
    async sendCode() {
      if (!this.email) { this.error = '请先输入邮箱'; return; }
      this.sending = true; this.error = '';
      try {
        const res = await window.__app.api.auth.sendRegisterEmailCode({ email: this.email.trim() });
        this.countdown = res.resendAfterSeconds || 60; window.__app.toast('验证码已发送，10 分钟内有效');
        clearInterval(this.timer); this.timer = setInterval(() => { this.countdown -= 1; if (this.countdown <= 0) clearInterval(this.timer); }, 1000);
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.sending = false; }
    },
    async submit() {
      if (this.googleLoading) return;
      if (this.password !== this.confirmPassword) { this.error = '两次输入的密码不一致'; return; }
      this.loading = true; this.error = '';
      try {
        const res = await window.__app.api.auth.register({ email: this.email.trim(), code: this.code.trim(), password: this.password, confirmPassword: this.confirmPassword });
        localStorage.setItem('shengyu:session', '1');
        window.__app.store.token = res.accessToken;
        window.__app.store.user = await window.__app.api.profile.getMyProfile();
        navigate('onboarding-profile'); window.__app.toast('账号已创建');
      } catch (e) {
        this.error = window.__app.friendlyErrorMessage(e);
        if ((e.code || '').includes('EMAIL') && (e.code || '').includes('EXIST')) navigate('register-duplicate', { email: this.email });
      } finally { this.loading = false; }
    }
  }
};
</script>
