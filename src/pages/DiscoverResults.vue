<template>
  <div class="screen app-screen results-screen">
    <header class="topbar results-head">
      <a class="back" href="#/discover" aria-label="返回发现大厅">‹</a>
      <div class="grow"><div class="eyebrow">DISCOVER / 同频推荐</div><h1 class="display">今天，想和谁聊两句？</h1></div>
      <a class="icon-btn" :href="filterHref" aria-label="筛选">≡</a>
    </header>
    <div class="page results-page">
      <form class="search-row" @submit.prevent="search">
        <label class="search-box">⌕<input v-model="keyword" type="search" placeholder="搜索昵称或兴趣" maxlength="64"><button type="button" @click="search">搜索</button></label>
      </form>
      <div v-if="hasFilters || online || keyword" class="result-chips">
        <span v-if="online" class="result-chip">此刻在线 · 在线优先</span>
        <span v-if="keyword" class="result-chip">关键词：{{keyword}}</span>
        <span v-if="hasFilters" class="result-chip">已应用筛选</span>
        <a class="result-chip" href="#/discover">清除</a>
      </div>
      <div v-if="error" class="form-error">{{error}} <button class="link" @click="load(1)">重试</button></div>
      <div v-if="loading" class="loading">正在寻找同频的人…</div>
      <div v-else-if="!items.length" class="empty"><strong>还没有遇见同频的人</strong>换个筛选条件，或稍后再来看看。</div>
      <template v-else>
      <div class="people-grid">
      <article v-for="u in items" :key="u.userId" class="card person-card">
        <img class="person-photo" :src="u.avatarUrl || util.photo(u.userId)" :alt="u.nickname">
        <div class="person-info">
          <h2 class="person-name">{{u.nickname || '新朋友'}}<span class="person-age">{{u.age ?? ''}}</span></h2>
          <div class="person-meta"><span v-if="u.online" class="online-dot"></span>{{[u.countryName,u.cityName].filter(Boolean).join(' · ') || '世界很大，慢慢遇见'}}</div>
          <p class="person-sign">{{u.signature || '还没有写下签名'}}</p>
          <div class="tags"><span v-for="t in u.topInterests" :key="t.tagId" class="tag">{{t.displayName}}</span></div>
          <div class="voice-line"><a class="btn btn-ghost btn-sm" :href="'#/profile?id='+encodeURIComponent(u.userId)">查看主页</a><a class="btn btn-ghost btn-sm" :href="'#/calling?id='+encodeURIComponent(u.userId)">语音</a></div>
          <span v-if="u.commonInterestCount" class="tiny muted">{{u.commonInterestCount}} 个共同兴趣</span>
        </div>
      </article>
      </div>
      </template>
      <div v-if="hasMore" class="result-footer"><button class="btn btn-ghost btn-sm" :disabled="loadingMore" @click="loadMore">{{loadingMore?'加载中…':'加载更多'}}</button></div>
    </div>
    <BottomNav active="discover" />
  </div>
</template>
<script>
export default {
  data() { return { items: [], total: 0, hasMore: false, loading: true, loadingMore: false, error: '', keyword: '', pageNo: 1 }; },
  computed: {
    util() { return window.__app.util; },
    route() { return window.__app.router.route; },
    online() { return this.route.params.online === '1'; },
    hasFilters() { const p = this.route.params; return Boolean(p.gender || p.minAge || p.maxAge || p.countryId || p.tags); },
    filterHref() {
      const p = this.route.params; const q = new URLSearchParams();
      for (const k of ['gender', 'minAge', 'maxAge', 'countryId', 'tags']) if (p[k]) q.set(k, p[k]);
      if (this.keyword.trim()) q.set('keyword', this.keyword.trim());
      const s = q.toString(); return '#/filter' + (s ? '?' + s : '');
    }
  },
  async mounted() {
    this.keyword = this.route.params.keyword || '';
    this.scrollBox = this.$el.querySelector('.page');
    window.addEventListener('scroll', this.onScroll, { passive: true });
    if (this.scrollBox) this.scrollBox.addEventListener('scroll', this.onScroll, { passive: true });
    await this.load(1);
    this.checkAutoMore();
  },
  beforeUnmount() {
    window.removeEventListener('scroll', this.onScroll);
    if (this.scrollBox) this.scrollBox.removeEventListener('scroll', this.onScroll);
  },
  methods: {
    buildBody(pageNo) {
      const p = this.route.params; const body = { pageNo, pageSize: 20 };
      if (p.gender) body.gender = p.gender;
      if (p.minAge) body.minAge = Number(p.minAge);
      if (p.maxAge) body.maxAge = Number(p.maxAge);
      if (p.countryId) body.countryId = p.countryId;
      if (p.tags) body.interestTagIds = p.tags.split(',').filter(Boolean);
      if (this.keyword.trim()) body.keyword = this.keyword.trim();
      return body;
    },
    async load(pageNo) {
      this.error = ''; this.loading = pageNo === 1;
      try {
        const page = await window.__app.api.discover.discoverUsers(this.buildBody(pageNo));
        if (pageNo === 1) this.items = page.items || []; else this.items.push(...(page.items || []));
        this.total = page.total ?? this.items.length; this.hasMore = Boolean(page.hasMore); this.pageNo = pageNo;
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); }
      finally { this.loading = false; }
    },
    async loadMore() {
      if (this.loading || this.loadingMore || !this.hasMore) return;
      this.loadingMore = true;
      try { await this.load(this.pageNo + 1); } finally { this.loadingMore = false; }
      this.checkAutoMore();
    },
    onScroll() { this.checkAutoMore(); },
    checkAutoMore() {
      if (this.loading || this.loadingMore || this.error || !this.hasMore) return;
      const box = this.scrollBox;
      const nearBottom = box && box.scrollHeight > box.clientHeight + 1
        ? box.scrollHeight - box.scrollTop - box.clientHeight <= 250
        : window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 250;
      if (nearBottom) this.loadMore();
    },
    async search() { await this.load(1); this.checkAutoMore(); }
  }
};
</script>
