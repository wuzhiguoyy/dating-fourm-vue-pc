<template>
  <div class="screen app-screen app-subpage onboarding-interests-page"><header class="topbar"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span><span class="tiny muted">STEP 2 / 2</span></header>
    <div class="page onboarding-interests-pageinner"><div class="eyebrow">CREATE YOUR FREQUENCY</div><h1 class="display">选择你的兴趣。</h1><p class="sub">选 2–5 个兴趣，再写一句 80 字以内的简介。</p>
      <form @submit.prevent="save"><div class="card"><div class="eyebrow">INTERESTS · 2–5</div><div class="tags" style="margin-top:10px"><button type="button" v-for="t in tags" :key="t.tagId" class="chip" :class="{active:selected.includes(String(t.tagId))}" @click="toggle(t.tagId)">{{t.displayName}}</button></div><div v-if="!tags.length" class="empty">兴趣字典暂无数据，请先在后台初始化字典。</div></div>
        <div class="field"><label>个人简介（可选，0–80 字）</label><textarea v-model="bio" maxlength="80" placeholder="简单介绍一下自己……"></textarea></div><div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="saving">{{saving?'完成中…':'进入 soulmdo.com'}}</button></form>
      <div class="center mt"><button class="link" @click="goBack">返回上一步</button></div></div>
  <BottomNav active="me" />
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { tags: [], selected: [], bio: '', saving: false, error: '' }; },
  async mounted() { try { const [profile, tags] = await Promise.all([window.__app.api.profile.getMyProfile(), window.__app.api.dictionary.listInterestTags({ pageNo: 1, pageSize: 50 })]); this.bio = profile.bio || ''; this.selected = (profile.interestTags || []).map(t => String(t.tagId)); this.tags = tags.items || []; } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } },
  methods: {
    toggle(id) { const v = String(id); const i = this.selected.indexOf(v); if (i >= 0) this.selected.splice(i, 1); else this.selected.push(v); },
    goBack() { navigate('onboarding-profile'); },
    async save() {
      if (this.selected.length < 2 || this.selected.length > 5) { this.error = '请选择 2–5 个兴趣'; return; }
      this.saving = true; this.error = '';
      try { await window.__app.api.profile.updateInterests({ interestTagIds: this.selected, bio: this.bio }); await window.__app.api.profile.completeOnboarding({}); window.__app.store.user = await window.__app.api.profile.getMyProfile(); window.__app.toast('欢迎来到 soulmdo.com'); navigate('discover'); }
      catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.saving = false; }
    }
  }
};
</script>
