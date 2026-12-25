<template>
  <div class="screen app-screen me-screen">
    <header class="topbar">
      <span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span>
      <span class="me-top-actions">
        <a class="icon-btn" href="#/notifications" aria-label="通知">◉<span v-if="store.unread" class="dot-soft" style="position:absolute"></span></a>
        <a class="icon-btn" href="#/privacy" aria-label="隐私设置">⚙</a>
      </span>
    </header>
    <div class="page me-page">
      <div v-if="loading" class="loading">加载个人资料…</div>
      <div v-else-if="error" class="empty"><strong>加载失败</strong>{{error}}<div style="margin-top:10px"><button class="btn btn-ghost btn-sm" @click="load">重试</button></div></div>
      <template v-else-if="user">
        <div class="me-layout">
        <aside class="me-side">
        <section class="me-card">
          <div class="row" style="margin-bottom:2px"><span class="eyebrow">MY soulmdo.com · 我</span><span class="grow"></span><span class="tiny muted">已加入 {{joinedDays}}</span></div>
          <div class="me-identity">
            <img class="avatar" :src="user.avatarUrl || util.photo(user.userId)" alt="">
            <div class="grow">
              <h1 class="me-name">{{user.nickname || '新朋友'}}</h1>
              <div class="me-sub">{{[user.age ? user.age + ' 岁' : '', user.gender === 'FEMALE' ? '女生' : user.gender === 'MALE' ? '男生' : '', user.countryName, user.cityName].filter(Boolean).join(' · ') || '资料待完善'}}</div>
              <div class="me-sub">{{user.emailMasked}}<span v-if="user.emailVerified" class="verified">✓ 已验证</span></div>
            </div>
          </div>
          <p class="me-bio">{{user.signature || '还没有写下签名'}}</p>
          <div class="tags"><span v-for="t in user.interestTags || []" :key="t.tagId" class="tag">{{t.displayName}}</span></div>
          <div class="me-stats">
            <div><strong>{{user.momentCount ?? 0}}</strong><span>动态</span></div>
            <div><strong>{{user.receivedLikeCount ?? 0}}</strong><span>获赞</span></div>
            <div><strong>{{user.totalViewCount ?? 0}}</strong><span>被浏览</span></div>
          </div>
        </section>
        <div v-if="!user.onboardingCompleted" class="alert-card">你的资料还没完成。<a class="link" href="#/onboarding-profile">继续完善资料</a></div>

        <section class="quick-grid">
          <a class="quick-item" href="#/onboarding-profile"><i>✎</i>编辑资料</a>
          <a class="quick-item" href="#/privacy"><i>◉</i>隐私设置</a>
          <a class="quick-item" href="#/account-security"><i>⛨</i>账号安全</a>
          <a class="quick-item" href="#/blocklist"><i>⊘</i>拉黑列表</a>
        </section>

        </aside>
        <section class="me-main">
        <div class="me-tabs">
          <button type="button" v-for="t in tabs" :key="t[0]" :class="{active:activeTab===t[0]}" @click="selectTab(t[0])">{{t[1]}}<span v-if="t[0]==='dynamic'" class="tab-count">{{user.momentCount ?? 0}}</span></button>
        </div>

        <template v-if="activeTab==='dynamic'">
      <div class="publish-hint"><span>今天也留下一点此刻吧。</span><a class="btn btn-primary btn-sm" href="#/publish-choose">＋ 发布</a></div>
          <div v-if="loadingMoments" class="loading">读取我的动态…</div>
      <div v-else-if="!moments.length" class="me-empty">还没有发布动态。<a class="link" href="#/publish-choose">写下第一条</a></div>
          <div v-else>
            <article v-for="m in moments" :key="m.momentId" class="me-moment">
              <div class="me-moment-head">
        <a :href="'#/moment-detail?id='+encodeURIComponent(m.momentId)">{{m.title || m.content || (m.video ? '分享了一段视频' : '分享了一张图片')}}</a>
        <button class="me-moment-delete" type="button" :disabled="deletingMomentId===m.momentId" :aria-label="'删除动态：'+(m.title || m.content || '图片动态')" @click="removeMoment(m)">{{deletingMomentId===m.momentId ? '删除中…' : '删除'}}</button>
              </div>
              <p v-if="(m.images && m.images.length) || m.video" class="tiny muted">{{m.images && m.images.length ? '图片 ' + m.images.length + ' 张' : ''}}{{m.images && m.images.length && m.video ? ' · ' : ''}}{{m.video ? '视频 1 个' : ''}}</p>
              <div class="tiny">浏览 {{m.viewCount ?? 0}} · 获赞 {{m.likeCount ?? 0}} · {{m.locationName || '公开可见'}} · {{util.fmt(m.publishedAt)}}</div>
            </article>
            <div class="between" style="margin-top:8px"><span class="tiny muted">共 {{totalMoments}} 条</span><a class="link" :href="'#/moments?authorId='+encodeURIComponent(user.userId)">查看全部动态 ›</a></div>
          </div>
        </template>
        <div v-else-if="activeTab==='about'" class="me-empty" style="text-align:left;line-height:1.9">soulmdo.com — 听见同频，慢慢靠近。<br>语音通话不录音、不保存、不生成通话记录。</div>
        <div v-else class="me-empty"><strong style="display:block;font-family:var(--serif);font-size:17px;color:var(--ink);margin-bottom:4px">{{activeTab==='favorites'?'我的收藏':'我的赞过'}}</strong>这里作为入口展示，完整列表不在本版范围内。</div>
        </section>
        </div>
      </template>
    </div>
    <BottomNav active="me" />
  </div>
</template>
<script>
export default {
  data() { return { user: null, loading: true, error: '', activeTab: 'dynamic', tabs: [['dynamic', '动态'], ['favorites', '收藏'], ['liked', '赞过'], ['about', '关于']], moments: [], totalMoments: 0, loadingMoments: false, loadedMoments: false, deletingMomentId: '' }; },
  computed: {
    store() { return window.__app.store; },
    util() { return window.__app.util; },
    joinedDays() { if (!this.user?.joinedAt) return '—'; const days = Math.max(1, Math.ceil((Date.now() - new Date(this.user.joinedAt).getTime()) / 86400000)); return days + ' 天'; }
  },
  async mounted() { await this.load(); },
  methods: {
    async load() {
      this.loading = true; this.error = '';
      try {
        this.user = await window.__app.api.profile.getMyProfile(); window.__app.store.user = this.user;
        await this.loadMoments();
        try { window.__app.store.unread = (await window.__app.api.notifications.getUnreadCount()).count; } catch (_) {}
      } catch (e) { this.error = window.__app.friendlyErrorMessage(e); }
      finally { this.loading = false; }
    },
    async loadMoments() {
      if (!this.user?.userId) return;
      this.loadingMoments = true;
      try { const page = await window.__app.api.moments.listMoments({ authorId: this.user.userId, pageNo: 1, pageSize: 5 }); this.moments = page.items || []; this.totalMoments = page.total ?? this.moments.length; this.loadedMoments = true; }
      catch (e) { window.__app.toast(e.message); }
      finally { this.loadingMoments = false; }
    },
    async removeMoment(moment) {
      if (!moment || this.deletingMomentId) return;
      if (!window.confirm('删除这条动态？删除后无法恢复。')) return;
      this.deletingMomentId = moment.momentId;
      try {
        await window.__app.api.moments.deleteMoment(moment.momentId);
        this.moments = this.moments.filter(item => item.momentId !== moment.momentId);
        this.totalMoments = Math.max(0, this.totalMoments - 1);
        if (this.user) this.user.momentCount = Math.max(0, (this.user.momentCount ?? 0) - 1);
        window.__app.toast('动态已删除');
        await this.loadMoments();
        try {
          this.user = await window.__app.api.profile.getMyProfile();
          window.__app.store.user = this.user;
        } catch (_) { /* 删除已成功；统计稍后刷新即可 */ }
      } catch (e) { window.__app.toast(e); }
      finally { this.deletingMomentId = ''; }
    },
    selectTab(tab) { this.activeTab = tab; if (tab === 'dynamic' && !this.loadedMoments) this.loadMoments(); }
  }
};
</script>
