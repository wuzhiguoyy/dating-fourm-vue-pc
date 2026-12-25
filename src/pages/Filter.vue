<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">筛选</span><span style="width:34px"></span></header>
    <div class="page filter-page"><div class="eyebrow">FIND YOUR FREQUENCY</div><h1 class="display">找到刚刚好的相遇。</h1><p class="sub">性别、年龄、国家/地区与兴趣，都可以按你的节奏筛选。</p><form @submit.prevent="apply">
      <div class="card"><div class="eyebrow">GENDER</div><div class="chips" style="margin:9px 0 0"><button type="button" v-for="g in genders" :key="g[0]" class="chip" :class="{active:form.gender===g[0]}" @click="form.gender=g[0]">{{g[1]}}</button></div></div>
      <div class="card"><div class="eyebrow">AGE</div><div class="field-row" style="margin-top:9px"><div class="field"><label>最小年龄</label><input v-model.number="form.minAge" type="number" min="18" max="60" placeholder="18"></div><div class="field"><label>最大年龄</label><input v-model.number="form.maxAge" type="number" min="18" max="60" placeholder="60"></div></div></div>
      <div class="card"><div class="eyebrow">COUNTRY / REGION</div><div class="field" style="margin:9px 0 0"><SelectField v-model="form.countryId" :options="countryOptions" placeholder="不限国家 / 地区" search-placeholder="搜索国家 / 地区" searchable /></div></div>
      <div class="card"><div class="eyebrow">INTERESTS · 最多 3 个</div><div class="tags" style="margin-top:9px"><button type="button" v-for="t in tags" :key="t.tagId" class="chip" :class="{active:form.interestTagIds.includes(String(t.tagId))}" @click="toggleTag(t.tagId)">{{t.displayName}}</button></div></div>
      <div v-if="error" class="form-error">{{error}}</div><button class="btn btn-primary btn-block" :disabled="loading">{{loading?'筛选中…':'查看 '+(count===null?'同频':count)+' 位同频的人'}}</button></form>
      <div class="center mt"><button class="link" @click="reset">重置筛选</button></div></div><BottomNav active="discover" />
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { genders: [['', '不限'], ['FEMALE', '女生'], ['MALE', '男生']], form: { gender: '', minAge: null, maxAge: null, countryId: '', interestTagIds: [] }, countries: [], tags: [], count: null, loading: false, error: '' }; },
  computed: { countryOptions() { return [{ value: '', label: '不限国家 / 地区' }, ...this.countries.map(c => ({ value: c.countryId, label: c.displayName || c.isoCode }))]; } },
  async mounted() {
    const p = window.__app.router.route.params;
    this.form.gender = p.gender || '';
    this.form.minAge = p.minAge ? Number(p.minAge) : null;
    this.form.maxAge = p.maxAge ? Number(p.maxAge) : null;
    this.form.countryId = p.countryId || '';
    this.form.interestTagIds = p.tags ? p.tags.split(',').filter(Boolean) : [];
    try { const [c, t] = await Promise.all([window.__app.api.dictionary.listAllCountries(), window.__app.api.dictionary.listInterestTags({ pageNo: 1, pageSize: 50 })]); this.countries = c; this.tags = t.items || []; await this.preview(); } catch (e) { this.error = window.__app.friendlyErrorMessage(e); }
  },
  methods: {
    body() { const b = { pageNo: 1, pageSize: 1 }; if (this.form.gender) b.gender = this.form.gender; if (this.form.minAge) b.minAge = this.form.minAge; if (this.form.maxAge) b.maxAge = this.form.maxAge; if (this.form.countryId) b.countryId = this.form.countryId; if (this.form.interestTagIds.length) b.interestTagIds = this.form.interestTagIds; return b; },
    async preview() { const page = await window.__app.api.discover.discoverUsers(this.body()); this.count = page.total ?? null; },
    toggleTag(id) { const v = String(id); const i = this.form.interestTagIds.indexOf(v); if (i >= 0) this.form.interestTagIds.splice(i, 1); else if (this.form.interestTagIds.length < 3) this.form.interestTagIds.push(v); else window.__app.toast('兴趣最多选 3 个'); },
    reset() { this.form = { gender: '', minAge: null, maxAge: null, countryId: '', interestTagIds: [] }; this.preview(); },
    back() { history.back(); },
    async apply() {
      this.loading = true; this.error = '';
      try { const b = this.body(); delete b.pageNo; delete b.pageSize; await window.__app.api.discover.discoverUsers({ ...b, pageNo: 1, pageSize: 20 }); const q = {}; if (b.gender) q.gender = b.gender; if (b.minAge) q.minAge = b.minAge; if (b.maxAge) q.maxAge = b.maxAge; if (b.countryId) q.countryId = b.countryId; if (b.interestTagIds) q.tags = b.interestTagIds.join(','); const keyword = window.__app.router.route.params.keyword; if (keyword) q.keyword = keyword; navigate('discover-results', q); }
      catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading = false; }
    }
  }
};
</script>
