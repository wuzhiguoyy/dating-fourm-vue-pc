<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">隐私设置</span><span style="width:34px"></span></header>
    <div class="page privacy-page"><div class="eyebrow">PRIVACY</div><h1 class="display">隐私设置。</h1><p class="sub">这些开关是“入站许可”，决定别人能否主动靠近你。</p><div v-if="loading" class="loading">加载中…</div><form v-else @submit.prevent="save"><div class="card"><div v-for="s in switches" :key="s[0]" class="row-item"><span class="grow"><b>{{s[1]}}</b><small>{{s[2]}}</small></span><label class="switch"><input type="checkbox" v-model="form[s[0]]"><span class="slider"></span></label></div></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="saving">{{saving?'保存中…':'保存设置'}}</button></form></div><BottomNav active="me" />
  </div>
</template>
<script>
export default {
  data() { return { switches: [['allowDm','允许接收私信','关闭后，他人不能向你发起私信；不影响你主动联系对方。'],['allowVoiceInvite','接收语音邀请','关闭后，他人不能向你发起语音邀请。'],['showOnline','展示在线状态','关闭后，你的在线标识在他人眼中恒为离线。'],['showInDiscover','在发现页展示主页','关闭后，你的主页不会出现在发现列表。']], form: { allowDm:false, allowVoiceInvite:false, showOnline:false, showInDiscover:false }, loading:true, saving:false, error:'' }; },
  async mounted() { try { const p = await window.__app.api.privacy.getPrivacySetting(); this.form = { allowDm:!!p.allowDm, allowVoiceInvite:!!p.allowVoiceInvite, showOnline:!!p.showOnline, showInDiscover:!!p.showInDiscover }; } catch(e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading=false; } },
  methods: { back(){ history.back(); }, async save(){ this.saving=true; this.error=''; try { await window.__app.api.privacy.updatePrivacySetting(this.form); window.__app.toast('隐私设置已保存'); } catch(e){ this.error = window.__app.friendlyErrorMessage(e); } finally { this.saving=false; } } }
};
</script>
