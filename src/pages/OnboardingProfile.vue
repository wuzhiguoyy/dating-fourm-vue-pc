<template>
  <div class="screen no-nav onboarding-screen">
    <div class="onboarding-wrap">
      <header class="onboarding-top">
        <div class="ob-brand"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="ob-brand-name"><span class="brand-zh">soulmdo.com</span><span class="ob-brand-en">MEET BY INTEREST</span></span></div>
        <span class="onboarding-step">01 / 02</span>
      </header>
      <div class="onboarding-progress"><i class="done"></i><i></i></div>
      <div class="onboarding-content">
        <div class="ob-hero">
          <div class="ob-hero-copy">
            <div class="eyebrow">ABOUT YOU · 01</div>
            <h1>先让大家<br>认识一下你。</h1>
            <p>挑一张喜欢的照片，告诉我们怎么称呼你。</p>
          </div>
          <label class="ob-avatar" :class="{uploading}">
            <img v-if="avatarUrl" :src="avatarUrl" alt="头像">
            <span v-else class="ob-avatar-empty">＋</span>
            <span class="ob-avatar-camera">◉</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" @change="uploadAvatar">
          </label>
        </div>
        <form class="ob-form" @submit.prevent="save">
          <div class="ob-field">
            <div class="ob-label"><span>昵称</span><span>{{(form.nickname || '').length}} / 16</span></div>
            <div class="ob-box ob-input-box"><span class="ob-icon">✎</span><input v-model.trim="form.nickname" minlength="2" maxlength="16" placeholder="2–16 个字符" required><span class="ob-check">✓</span></div>
          </div>
          <div class="ob-field">
            <div class="ob-label"><span>性别</span><span>会展示在主页</span></div>
            <div class="ob-segment">
              <button type="button" :class="{active:form.gender==='FEMALE'}" @click="form.gender='FEMALE'">女生</button>
              <button type="button" :class="{active:form.gender==='MALE'}" @click="form.gender='MALE'">男生</button>
            </div>
          </div>
          <div class="ob-row">
            <div class="ob-field ob-age">
              <div class="ob-label"><span>年龄</span></div>
              <SelectField v-model="form.age" :options="ageOptions" placeholder="请选择" />
            </div>
            <div class="ob-field ob-location">
              <div class="ob-label"><span>国家 / 地区</span></div>
              <SelectField v-model="form.countryId" :options="countryOptions" placeholder="请选择国家 / 地区" search-placeholder="搜索国家 / 地区" icon="⌖" searchable @change="countryChanged" />
            </div>
          </div>
          <div class="ob-row">
            <div class="ob-field ob-state">
              <div class="ob-label"><span>州 / 省</span></div>
              <SelectField v-model="form.stateId" :key="form.countryId" :options="stateOptions" :placeholder="statePlaceholder" search-placeholder="搜索州 / 省" icon="⌖" searchable :loading="stateLoading" :disabled="!form.countryId || stateLoading" @change="stateChanged" />
            </div>
            <div class="ob-field ob-city">
              <div class="ob-label"><span>城市 / 地区（可选）</span></div>
              <SelectField v-model="form.cityId" :key="form.stateId" :options="cityOptions" :placeholder="cityPlaceholder" search-placeholder="搜索城市 / 地区" icon="⌖" searchable :loading="cityLoading" :has-more="cityHasMore" :selected-label="selectedCityLabel" :disabled="!form.stateId" @search="onCitySearch" @load-more="loadMoreCities" @change="cityChanged" />
            </div>
          </div>
          <div v-if="error" class="form-error">{{error}}</div>
          <div class="ob-submit">
            <button class="onboarding-submit-btn" type="submit" :disabled="saving">{{saving?'保存中…':'下一步 · 选择兴趣'}} <span>›</span></button>
            <p class="ob-footnote">这些信息会展示在你的公开主页，可随时修改。</p>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { profile: null, countries: [], states: [], cities: [], ages: Array.from({length: 43}, (_, i) => i + 18), avatarUrl: '', uploading: false, saving: false, error: '', stateLoading: false, cityLoading: false, cityHasMore: false, cityPageNo: 1, cityKeyword: '', citySearchTimer: null, citySearchSeq: 0, selectedCityLabel: '', form: { avatarMediaId: undefined, nickname: '', gender: '', age: null, countryId: '', stateId: '', cityId: '' } }; },
  computed: {
    ageOptions() { return this.ages.map(n => ({ value: n, label: n + ' 岁' })); },
    countryOptions() { return this.countries.map(c => ({ value: c.countryId, label: c.displayName || c.isoCode })); },
    stateOptions() { return this.states.map(s => ({ value: s.stateId, label: s.displayName || s.code })); },
    cityOptions() { return this.cities.map(c => ({ value: c.cityId, label: c.displayName || c.code })); },
    statePlaceholder() { if (!this.form.countryId) return '请先选择国家 / 地区'; if (this.stateLoading) return '加载州 / 省中…'; return this.states.length ? '请选择州 / 省' : '该国家/地区暂无州 / 省'; },
    cityPlaceholder() { return this.form.stateId ? '暂不选择城市' : '请先选择州 / 省'; }
  },
  async mounted() {
    try {
      const [profile, countries] = await Promise.all([
        window.__app.api.profile.getMyProfile(),
        window.__app.api.dictionary.listAllCountries()
      ]);
      this.profile = profile; this.countries = countries;
      this.avatarUrl = profile.avatarUrl || '';
      this.form.nickname = profile.nickname || ''; this.form.gender = profile.gender || ''; this.form.age = profile.age || null;
      this.form.countryId = profile.countryId || ''; this.form.stateId = profile.stateId || ''; this.form.cityId = profile.cityId || '';
      this.selectedCityLabel = profile.cityName || '';
      if (this.form.countryId) await this.loadStates();
      if (this.form.stateId) await this.loadCities();
    } catch (e) { this.error = window.__app.friendlyErrorMessage(e, '资料加载没有成功，请刷新后重试'); }
  },
  beforeUnmount() { clearTimeout(this.citySearchTimer); },
  methods: {
    async loadStates() {
      this.states = [];
      if (!this.form.countryId) return;
      this.stateLoading = true;
      try { this.states = await window.__app.api.dictionary.listAllStates(this.form.countryId); }
      catch (e) { window.__app.toast(e.message); }
      finally { this.stateLoading = false; }
    },
    async loadCities({ append = false, keyword = this.cityKeyword } = {}) {
      if (!this.form.stateId) { this.cities = []; this.cityHasMore = false; return; }
      const token = ++this.citySearchSeq;
      this.cityKeyword = keyword || '';
      if (!append) this.cityPageNo = 1;
      this.cityLoading = true;
      try {
        const page = await window.__app.api.dictionary.listCities(this.form.stateId, { keyword: keyword || undefined, pageNo: append ? this.cityPageNo + 1 : 1, pageSize: 50 });
        if (token !== this.citySearchSeq) return;
        this.cities = append ? this.cities.concat(page.items || []) : (page.items || []);
        this.cityPageNo = page.pageNo || (append ? this.cityPageNo + 1 : 1);
        this.cityHasMore = Boolean(page.hasMore);
      } catch (e) {
        if (token === this.citySearchSeq) { if (!append) this.cities = []; window.__app.toast(e.message); }
      } finally { if (token === this.citySearchSeq) this.cityLoading = false; }
    },
    async countryChanged() { this.form.stateId = ''; this.form.cityId = ''; this.selectedCityLabel = ''; this.states = []; this.cities = []; this.cityHasMore = false; await this.loadStates(); },
    async stateChanged() { this.form.cityId = ''; this.selectedCityLabel = ''; this.cities = []; this.cityHasMore = false; clearTimeout(this.citySearchTimer); await this.loadCities({ keyword: '' }); },
    onCitySearch(keyword) { clearTimeout(this.citySearchTimer); this.citySearchTimer = setTimeout(() => { this.loadCities({ keyword }); }, 250); },
    loadMoreCities() { if (!this.cityLoading && this.cityHasMore) this.loadCities({ append: true, keyword: this.cityKeyword }); },
    cityChanged(value, option) { this.selectedCityLabel = option?.label || ''; },
    async uploadAvatar(event) {
      const file = event.target.files?.[0]; if (!file) return;
      this.uploading = true; this.error = '';
      try { const media = await window.__app.uploadImage(file, 'AVATAR'); this.form.avatarMediaId = media.mediaId; this.avatarUrl = media.url || URL.createObjectURL(file); window.__app.toast('头像已上传'); }
      catch (e) { this.error = window.__app.friendlyErrorMessage(e, '头像上传没有成功，请重试'); } finally { this.uploading = false; event.target.value = ''; }
    },
    async save() {
      if (!this.form.gender) { this.error = '请选择性别'; return; }
      if (!this.avatarUrl && !this.form.avatarMediaId) { this.error = '请先选择头像'; return; }
      this.saving = true; this.error = '';
      try {
        if (this.form.countryId && this.states.length && !this.form.stateId) { this.error = '请选择州 / 省'; return; }
        const body = { nickname: this.form.nickname, gender: this.form.gender, age: this.form.age, countryId: this.form.countryId, stateId: this.form.stateId || '', cityId: this.form.cityId || '' };
        if (this.form.avatarMediaId) body.avatarMediaId = this.form.avatarMediaId;
        const profile = await window.__app.api.profile.updateBasicProfile(body);
        window.__app.store.user = profile; navigate('onboarding-interests');
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e, '资料没有保存成功，请稍后再试'); } finally { this.saving = false; }
    }
  }
};
</script>
