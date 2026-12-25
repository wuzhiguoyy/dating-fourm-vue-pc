<template>
  <div class="screen app-screen moments-screen">
    <header class="topbar">
      <span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span>
      <span class="row" style="gap:7px">
        <button class="icon-btn" aria-label="搜索动态" @click="searchOpen=!searchOpen">⌕</button>
        <a class="icon-btn" href="#/notifications" aria-label="通知">◉<span v-if="store.unread" class="dot-soft" style="position:absolute"></span></a>
      </span>
    </header>
    <div class="page moments-page">
      <div class="between moments-head">
        <div>
          <div class="eyebrow">MOMENTS</div>
          <h1 class="display">{{ onlyMine ? '我的动态' : '动态广场' }}</h1>
          <p class="tiny muted moments-sub">{{ onlyMine ? '记录下的每一个此刻 · ' + total + ' 条' : '此刻，岛上正在发生。' }}</p>
        </div>
        <a class="btn btn-ghost btn-sm moments-publish" href="#/publish-choose">＋ 发布</a>
      </div>
      <form v-if="searchOpen" class="feed-search" @submit.prevent="applySearch">
        <input v-model="keyword" type="search" maxlength="64" placeholder="搜索动态、作者或兴趣"><button class="btn btn-ghost btn-sm" type="submit">搜索</button>
      </form>
      <div class="feed-toolbar" v-if="!onlyMine">
        <div class="feed-tabs">
          <button v-for="t in tabs" :key="t[0]" type="button" class="feed-tab" :class="{active:feedTab===t[0]}" @click="switchTab(t[0])">{{t[1]}}</button>
        </div>
        <span v-if="keyword" class="tiny muted" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:105px">搜索：{{keyword}}</span>
      </div>
      <div v-if="feedTab==='CITY' && !onlyMine && viewerProfile && (!viewerProfile.countryId || !viewerProfile.cityId)" class="alert-card">同城按你资料中的国家 / 地区和城市筛选。<a class="link" href="#/onboarding-profile">先完善资料</a></div>
      <div v-if="error" class="form-error">{{error}} <button class="link" @click="load(1)">重试</button></div>
      <div v-if="loading" class="loading">加载动态中…</div>
      <div v-else-if="!items.length" class="empty"><strong>{{feedTab==='CITY' && !onlyMine ? '同城还没有动态' : '这里还很安静'}}</strong>{{feedTab==='CITY' && !onlyMine ? '作者当前资料城市与你相同的人，发布的公开动态会出现在这里。' : '发布第一条动态，让同频的人看见你。'}}</div>
      <template v-else>
      <div class="moment-grid">
      <article v-for="m in items" :key="m.momentId" class="card moment-card">
        <div class="moment-head">
          <img class="avatar" :src="m.author?.avatarUrl || util.photo(m.author?.userId)" alt="">
          <div class="grow">
            <a class="moment-name" :href="'#/profile?id='+encodeURIComponent(m.author?.userId)">{{m.author?.nickname || 'soulmdo.com 用户'}}</a>
            <div class="moment-meta-row"><span>{{util.fmt(m.publishedAt)}}</span><span v-if="m.locationName">· {{m.locationName}}</span><span class="visibility-pill">公开可见</span><span>· 浏览 {{m.viewCount ?? 0}}</span></div>
            <div class="feed-author-tags"><span v-for="t in (m.authorTopInterests || []).slice(0,3)" :key="t.tagId" class="tag">{{t.displayName}}</span></div>
          </div>
        </div>
        <h2 v-if="m.title" class="moment-title">{{m.title}}</h2>
        <p v-if="m.content" class="moment-content">{{m.content}}</p>
        <div v-if="m.images && m.images.length" class="moment-images" :class="{single:m.images.length===1}"><img v-for="img in m.images" :key="img.mediaId" :src="img.url" alt="动态图片" loading="lazy"></div>
        <video v-if="m.video" class="moment-video" :src="m.video.url" controls playsinline preload="metadata"></video>
        <div class="moment-foot">
          <button class="react" :class="{liked:m.likedByMe}" @click="toggleLike(m)">{{m.likedByMe?'♥':'♡'}} {{m.likeCount ?? 0}}</button>
          <a class="small muted" :href="'#/moment-detail?id='+encodeURIComponent(m.momentId)">评论 {{m.commentCount ?? 0}}</a>
          <button class="link" @click="share(m)">分享</button>
          <button class="link" @click="favorite(m)">收藏</button>
        </div>
      </article>
      </div>
      <div v-if="total>items.length" class="result-footer"><button class="btn btn-ghost btn-sm" :disabled="loadingMore" @click="loadMore">{{loadingMore?'加载中…':'加载更多'}}</button></div>
      </template>
    </div>
    <BottomNav active="moments" />
  </div>
</template>
<script>
export default {
  data() { return { items: [], total: 0, pageNo: 1, loading: true, loadingMore: false, error: '', feedTab: 'LATEST', keyword: '', searchOpen: false, tabs: [['RECOMMENDED', '推荐'], ['LATEST', '最新'], ['CITY', '同城']], viewerProfile: null }; },
  computed: {
    util() { return window.__app.util; },
    store() { return window.__app.store; },
    onlyMine() { return !!window.__app.router.route.params.authorId; }
  },
  async mounted() {
    if (!this.onlyMine) {
      window.__app.api.profile.getMyProfile().then(profile => { this.viewerProfile = profile; }).catch(() => {});
    }
    await this.load(1);
  },
  methods: {
    query(pageNo) {
      const q = { pageNo, pageSize: 20 };
      if (!this.onlyMine) q.feedTab = this.feedTab;
      const authorId = window.__app.router.route.params.authorId;
      if (authorId) q.authorId = authorId;
      if (this.keyword.trim()) q.keyword = this.keyword.trim();
      return q;
    },
    async load(pageNo) {
      this.error = ''; this.loading = pageNo === 1;
      try {
        const page = await window.__app.api.moments.listMoments(this.query(pageNo));
        if (pageNo === 1) this.items = page.items || []; else this.items.push(...(page.items || []));
        this.total = page.total ?? this.items.length; this.pageNo = pageNo;
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); if (pageNo === 1) this.items = []; }
      finally { this.loading = false; }
    },
    async loadMore() { if (this.loadingMore) return; this.loadingMore = true; try { await this.load(this.pageNo + 1); } finally { this.loadingMore = false; } },
    async switchTab(tab) { if (this.feedTab === tab) return; this.feedTab = tab; this.items = []; await this.load(1); },
    async applySearch() { await this.load(1); },
    async toggleLike(m) {
      try { const res = m.likedByMe ? await window.__app.api.moments.unlikeMoment(m.momentId) : await window.__app.api.moments.likeMoment(m.momentId); m.likedByMe = res.liked; m.likeCount = res.likeCount; }
      catch (e) { window.__app.toast(e.message); }
    },
    async share(m) {
      let url;
      try {
        const res = await window.__app.api.moments.shareMoment(m.momentId);
        if (!res?.token) throw new Error('分享链接生成失败，请稍后再试');
        url = location.origin + location.pathname + '#/moment-detail?share=' + encodeURIComponent(res.token);
      } catch (e) {
        window.__app.toast(e.message || '分享链接生成失败，请稍后再试');
        return;
      }
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          window.__app.toast('动态链接已复制');
        } else {
          window.prompt('复制分享链接', url);
        }
      } catch (_) {
        window.prompt('复制分享链接', url);
      }
    },
    favorite() { window.__app.toast('收藏入口展示 · 完整收藏夹暂未上线'); }
  }
};
</script>
