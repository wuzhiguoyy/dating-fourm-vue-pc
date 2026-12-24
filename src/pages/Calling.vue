<template>
  <div class="screen no-nav call-screen" style="background:linear-gradient(180deg,#0c2922,#173d35);color:#fffdf7"><div class="page" style="padding-top:28px"><div class="between"><button class="back" style="background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.2)" @click="cancel">‹</button><span class="tiny" style="letter-spacing:.16em">VOICE CALL</span><span style="width:34px"></span></div>
      <div class="center" style="padding-top:28px"><img class="avatar" style="width:118px;height:118px;margin:0 auto;border:5px solid rgba(255,253,247,.16)" :src="user?.avatarUrl || util.photo(id)" alt=""><h1 style="font-family:var(--serif);font-size:34px;margin:13px 0 2px">{{user?.nickname || '同频的人'}}</h1><p class="small" style="opacity:.65">{{statusText}}</p></div>
      <section class="card" style="margin-top:28px;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14);color:#fffdf7"><div class="eyebrow" style="color:#f4ad98">ZERO RETENTION</div><p class="small" style="line-height:1.8;opacity:.8">{{callState.status==='calling'?'正在等待对方接听。':callState.status==='connecting'?'已经接听，正在建立加密语音连接…':'正在准备语音通话…'}}</p><p class="tiny" style="opacity:.55">不录音、不录屏、不转写、不保存；挂断即结束。</p><div v-if="callState.error" class="form-error">{{callState.error}}</div></section>
      <div class="center" style="margin-top:26px"><button class="btn btn-primary" style="border-radius:50%;width:64px;height:64px;padding:0;font-size:24px" @click="cancel">✕</button><p class="tiny" style="opacity:.55;margin-top:10px">取消呼叫</p></div>
      <div v-if="iceServerCount !== null" class="notice" style="background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.15);color:#c7dcd4">ICE servers：{{iceServerCount}} 个</div></div></div>
</template>
<script>
export default {
  data() { return { id: window.__app.router.route.params.id || '', user: null }; },
  computed: {
    util() { return window.__app.util; },
    callState() { return window.__app.call.state; },
    iceServerCount() { return this.callState.iceServerCount || null; },
    statusText() {
      if (this.callState.status === 'calling') return '正在呼叫…';
      if (this.callState.status === 'connecting') return '已接听，正在建立连接…';
      if (this.callState.status === 'active') return '通话中';
      return '语音通话';
    }
  },
  async mounted() {
    if (!this.id) { window.__app.toast('缺少呼叫对象'); return; }
    try { this.user = await window.__app.api.users.getUserProfile(this.id); } catch (_) {}
    await window.__app.call.start(this.id, this.user?.nickname || '同频的人');
  },
  beforeUnmount() { if (this.callState.status === 'calling') window.__app.call.hangup(); },
  methods: {
    async cancel() {
      if (this.callState.status === 'idle') {
        window.__app.router.navigate('chat', { id: this.id });
        return;
      }
      window.__app.call.hangup();
    }
  }
};
</script>
