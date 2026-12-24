<template>
  <div class="screen no-nav call-screen" style="background:linear-gradient(180deg,#0c2922,#173d35);color:#fffdf7"><div class="page" style="padding-top:28px"><div class="between"><button class="back" style="background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.2)" @click="reject">‹</button><span class="tiny" style="letter-spacing:.16em">INCOMING VOICE CALL</span><span style="width:34px"></span></div>
      <div v-if="callState.status==='ringing'" class="center" style="padding-top:32px"><img class="avatar" style="width:118px;height:118px;margin:0 auto;border:5px solid rgba(255,253,247,.16)" :src="user?.avatarUrl || util.photo(callState.peerId)" alt=""><div class="eyebrow" style="color:#f4ad98;margin-top:14px">VOICE INVITATION</div><h1 style="font-family:var(--serif);font-size:34px;margin:8px 0 2px">{{callState.peerName}}</h1><p class="small" style="opacity:.65">向你发起语音邀请</p></div>
<div v-else-if="callState.status==='connecting'" class="center" style="padding-top:40px"><div class="eyebrow" style="color:#f4ad98">ACCEPTING</div><h1 style="font-family:var(--serif);font-size:29px;margin:10px 0 4px">正在接听…</h1><p class="small" style="opacity:.65">请在提示中允许使用麦克风。</p></div>
      <div v-else class="center" style="padding-top:40px"><div class="eyebrow" style="color:#f4ad98">CALL ENDED</div><h1 style="font-family:var(--serif);font-size:29px;margin:10px 0 4px">这通来电已经结束</h1><p class="small" style="opacity:.65">返回会话列表，等待下一次连接。</p></div>
      <div class="notice" style="background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.15);color:#c7dcd4">接通前不会请求你的麦克风。通话不录音、不转写、不保存，挂断即结束。</div>
      <div v-if="callState.status==='ringing'" class="row" style="justify-content:center;gap:36px;margin-top:30px"><div class="center"><button class="btn btn-primary" style="border-radius:50%;width:62px;height:62px;padding:0;font-size:21px" @click="reject">✕</button><div class="tiny" style="opacity:.6;margin-top:6px">拒绝</div></div><div class="center"><button class="btn" style="border-radius:50%;width:62px;height:62px;padding:0;font-size:21px;background:#bfd9c8;color:#173d35" @click="accept">✆</button><div class="tiny" style="opacity:.6;margin-top:6px">接听</div></div></div>
      <div v-if="callState.status!=='ringing'" class="center" style="margin-top:30px"><button class="btn btn-ghost" @click="back">返回</button></div>
      <div v-if="callState.error" class="form-error" style="background:rgba(240,102,77,.18);color:#ffd8d1">{{callState.error}}</div></div></div>
</template>
<script>
export default {
  data() { return { user: null }; },
  computed: { util() { return window.__app.util; }, callState() { return window.__app.call.state; } },
  async mounted() {
    if (this.callState.peerId) { try { this.user = await window.__app.api.users.getUserProfile(this.callState.peerId); } catch (_) {} }
  },
  methods: {
    back() { window.__app.router.navigate('conversations'); },
    accept() { window.__app.call.accept(); },
    reject() { if (this.callState.status === 'ringing') window.__app.call.reject(); else this.back(); }
  }
};
</script>
