<template>
  <div class="google-signin">
    <div class="oauth-divider"><span>或</span></div>
    <div ref="button" class="google-signin-button"></div>
    <p v-if="error" class="oauth-hint">{{ error }}</p>
  </div>
</template>
<script>
export default {
  emits: ['credential'],
  data() { return { error: '' }; },
  mounted() { this.load(); },
  methods: {
    async load() {
      try {
        let renderGoogleButton = window.__app.googleAuth?.renderGoogleButton;
        if (!renderGoogleButton) {
          const googleAuth = await import('/src/google-auth.js?v=20261225-1');
          renderGoogleButton = googleAuth.renderGoogleButton;
        }
        await renderGoogleButton(this.$refs.button, credential => this.$emit('credential', credential));
      } catch (error) {
        console.warn('[GoogleSignIn] Google 登录初始化失败:', error);
        this.error = 'Google 登录暂时加载失败，请使用邮箱方式继续。';
      }
    }
  }
};
</script>
