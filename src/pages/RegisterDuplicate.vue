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
      <div class="auth-head"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span><a class="btn btn-ghost btn-sm" href="#/login">去登录</a></div><div class="eyebrow">ONE EMAIL, ONE ISLAND</div><h1 class="auth-title">这个邮箱已经在 soulmdo.com 了。</h1><p class="auth-sub">如果使用的是你的邮箱，可以直接登录；如果忘记了密码，可以走找回密码流程。</p><div class="notice">邮箱：{{email || '你刚刚输入的邮箱'}}</div><a class="btn btn-primary btn-block" href="#/login">直接登录</a><a class="btn btn-ghost btn-block mt" href="#/forgot-email">找回密码</a>
    </div>
  </div>
</template>
<script>
export default { computed: { email() { return window.__app.router.route.params.email || ''; } } };
</script>
