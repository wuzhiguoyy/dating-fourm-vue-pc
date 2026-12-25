<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">举报</span><span style="width:34px"></span></header>
    <div class="page report-page"><div class="eyebrow">KEEP THE ISLAND SAFE</div><h1 class="display">举报不当行为。</h1><p class="sub">我们会根据你提供的信息进行审核。24 小时内重复举报会被合并处理。</p><div v-if="result" class="notice"><b>已提交举报</b><br>举报单号：{{result.reportId}}<br>状态：{{result.status}}</div>
      <form v-else @submit.prevent="submit"><div class="field"><label>举报对象</label><input :value="label" disabled></div><div class="field"><label>举报原因</label><select v-model="reasonCode" required><option value="">请选择</option><option value="HARASSMENT">骚扰 / 辱骂</option><option value="SEXUAL">色情 / 不当内容</option><option value="FRAUD">诈骗</option><option value="IMPERSONATION">冒用身份</option><option value="OTHER">其他</option></select></div><div class="field"><label>补充说明（≤200 字）</label><textarea v-model="description" maxlength="200" placeholder="请描述发生了什么……"></textarea></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="sending">{{sending?'提交中…':'提交举报'}}</button></form>
    </div><BottomNav active="" />
  </div>
</template>
<script>
export default {
  data(){ const p=window.__app.router.route.params; return { targetType:p.targetType||'USER', targetId:p.targetId||'', reasonCode:'', description:'', sending:false, error:'', result:null }; },
  computed: { label(){ const m={USER:'用户 / 聊天',MOMENT:'动态',COMMENT:'评论'}; return m[this.targetType]||this.targetType; } },
  methods: {
    back(){ history.back(); },
    async submit(){
      if (!this.targetId) { this.error='缺少举报对象'; return; }
      this.sending=true; this.error='';
      try { const res=await window.__app.api.reports.submitReport({targetType:this.targetType,targetId:this.targetId,reasonCode:this.reasonCode,description:this.description||undefined}); this.result=res; window.__app.toast(res.status==='MERGED'?'已合并到 24 小时内的举报':'举报已提交'); }
      catch(e){ this.error = window.__app.friendlyErrorMessage(e); } finally { this.sending=false; }
    }
  }
};
</script>
