<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">账号受限</span><span style="width:34px"></span></header>
    <div class="page risk-page"><div class="eyebrow">ACCOUNT RESTRICTED</div><h1 class="display">你的账号暂时受限。</h1><p class="sub">请先查看受限范围与期限；符合条件的受限记录可以提交一次申诉。</p><div v-if="loading" class="loading">加载受限信息…</div><div v-else-if="!restriction" class="empty"><strong>没有可申诉的受限记录</strong>你可以在“账号与安全”中查看账号当前状态。</div><div v-else>
      <section class="alert-card"><b>{{restriction.sanctionType}} · {{restriction.reasonText}}</b><div class="tiny">开始：{{util.fmt(restriction.startAt)}}<span v-if="restriction.endAt"> · 结束：{{util.fmt(restriction.endAt)}}</span></div><div class="tiny">影响范围：{{(restriction.scopeCodes||[]).join(' / ')}}</div><div v-if="restriction.appealId" class="tiny">已提交申诉：{{restriction.appealId}}（{{restriction.appealStatus}}）</div></section>
      <form @submit.prevent="submit"><div class="field"><label>申诉说明（≤1000 字）</label><textarea v-model="content" maxlength="1000" placeholder="请说明你认为受限不当的原因……" required></textarea></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="sending || !!restriction.appealId">{{sending?'提交中…':(restriction.appealId?'已提交申诉':'提交申诉')}}</button></form>
      <div v-if="result" class="notice">申诉已提交：{{result.appealId}} · {{result.status}}</div><div class="notice">如果受限导致你无法登录，请使用同一邮箱通过找回密码完成账号验证，再登录查看。</div></div></div><BottomNav active="" />
  </div>
</template>
<script>
export default {
  data(){ return { loading:true, restriction:null, content:'', sending:false, error:'', result:null }; },
  computed: { util(){ return window.__app.util; } },
  async mounted(){
    try { const wanted=window.__app.router.route.params.sanctionId; const res=await window.__app.api.account.getAccountRestrictions(); const items=res.items||[]; this.restriction=(wanted&&items.find(x=>x.sanctionId===wanted))||items.find(x=>x.appealAllowed && !x.appealId)||null; }
    catch(e){ this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading=false; }
  },
  methods: { back(){ history.back(); }, async submit(){ this.sending=true; this.error=''; try { this.result=await window.__app.api.appeals.submitAppeal({sanctionId:this.restriction.sanctionId,content:this.content}); this.restriction.appealId=this.result.appealId; this.restriction.appealStatus='SUBMITTED'; window.__app.toast('申诉已提交'); } catch(e){ this.error = window.__app.friendlyErrorMessage(e); } finally { this.sending=false; } } }
};
</script>
