<template>
  <div class="screen no-nav call-screen" style="background:linear-gradient(180deg,#0c2922,#173d35);color:#fffdf7"><div class="page" style="padding-top:28px"><div class="between"><span class="tiny" style="letter-spacing:.16em">VOICE CALL · {{callState.connectionState==='connected'?'CONNECTED':'CONNECTING'}}</span><span class="tag" style="color:#fff;border-color:rgba(255,255,255,.25);background:rgba(255,255,255,.08)">{{callState.connectionState}}</span></div>
      <div class="center" style="padding-top:36px"><img class="avatar" style="width:140px;height:140px;margin:0 auto;border:6px solid rgba(255,253,247,.14)" :src="user?.avatarUrl || util.photo(callState.peerId)" alt=""><h1 style="font-family:var(--serif);font-size:34px;margin:17px 0 2px">{{callState.peerName}}</h1><p style="font-family:var(--latin);font-size:26px;letter-spacing:.08em">{{clock}}</p><div class="row" style="justify-content:center;align-items:flex-end;height:40px;gap:3px"><i v-for="n in 17" :key="n" :style="{display:'block',width:'3px',height:(8+(n*7)%27)+'px',borderRadius:'3px',background:'#f4ad98',opacity:.8}"></i></div></div>
      <div class="card" style="margin-top:30px;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.14);color:#fffdf7"><div class="eyebrow" style="color:#f4ad98">ZERO RETENTION</div><p class="small" style="opacity:.8;line-height:1.8">{{callState.status==='active'?'语音已接通。':'正在与对方协商加密语音连接，请稍候…'}}</p><p class="tiny" style="opacity:.55">不录音、不录屏、不转写、不保存；不生成通话记录或未接提醒。挂断即结束。</p><p v-if="callState.remoteMuted" class="tiny" style="opacity:.6">对方已静音麦克风</p></div>
      <div class="row" style="justify-content:center;gap:30px;margin-top:25px"><button class="btn" :style="{borderRadius:'50%',width:'52px',height:'52px',padding:0,background:callState.muted?'#f0664d':'rgba(255,255,255,.13)',color:'#fff'}" @click="toggleMute">{{callState.muted?'静音':'麦'}}</button><button class="btn btn-primary" style="border-radius:50%;width:64px;height:64px;padding:0;font-size:23px" @click="hangup">✕</button><span style="width:52px;height:52px"></span></div><div class="center tiny" style="opacity:.45;margin-top:12px">挂断后不会留下通话记录</div><div v-if="callState.error" class="form-error">{{callState.error}}</div></div></div>
</template>
<script>
export default {
  data() { return { user: null, now: Date.now(), timer: null }; },
  computed: {
    util() { return window.__app.util; },
    callState() { return window.__app.call.state; },
    clock() {
      if (!this.callState.startedAt || this.callState.status !== 'active') return '00:00';
      const seconds = Math.max(0, Math.floor((this.now - this.callState.startedAt) / 1000));
      return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
    }
  },
  mounted() {
    this.timer = setInterval(() => { this.now = Date.now(); }, 1000);
    if (this.callState.peerId) { window.__app.api.users.getUserProfile(this.callState.peerId).then(u => { this.user = u; }).catch(() => {}); }
  },
  beforeUnmount() {
    clearInterval(this.timer);
    if (this.callState.status === 'connecting' || this.callState.status === 'active') window.__app.call.hangup();
  },
  methods: {
    toggleMute() { window.__app.call.toggleMute(); },
    hangup() { window.__app.call.hangup(); }
  }
};
</script>
