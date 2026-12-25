<template>
  <div class="screen app-screen discover-screen">
    <header class="topbar">
      <span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span>
      <span class="row" style="gap:7px">
        <a class="icon-btn" href="#/discover-results" aria-label="搜索同频的人">⌕</a>
        <a class="icon-btn" href="#/notifications" aria-label="通知" style="position:relative">◉<span v-if="store.unread" class="dot-soft" style="position:absolute;right:3px;top:4px"></span></a>
      </span>
    </header>
    <div class="page">
      <div class="eyebrow">DISCOVER · 发现</div>
      <h1 class="display">今天，想怎么<br>认识新的人？</h1>

      <div v-if="error" class="form-error">{{error}} <button class="link" @click="load">重试</button></div>
      <div v-if="loading" class="loading">正在布置今天的相遇…</div>
      <template v-else-if="hall">
        <a class="hall-today" href="#/discover-results">
          <span class="hall-avatar-stack">
            <template v-for="(url,index) in todayAvatars" :key="index">
              <img v-if="url" :src="url" alt="同频的人"><span v-else>{{index+1}}</span>
            </template>
          </span>
          <span class="hall-today__copy"><span class="tiny" style="color:#8f6e3f">注册用户</span><strong>已注册 {{todayCount}} 人</strong></span>
          <span class="hall-today__arrow">›</span>
        </a>

        <div class="hall-grid">
          <a class="hall-card hall-radar" href="#/discover-results">
            <span class="eyebrow" style="font-size:8px">MEET BY INTEREST</span>
            <h2>同频雷达</h2><p>先从共同兴趣开始，看看今天会遇见谁。</p>
            <span class="hall-arrow">开始遇见 ↗</span><span class="hall-art"></span>
          </a>
          <button class="hall-card hall-soft hall-bubble" aria-haspopup="dialog" @click="openAdultGate">
            <h2>成人区</h2><p>仅限达到法定成年年龄的用户进入。</p><span class="hall-glyph">◉</span>
          </button>
          <button class="hall-card hall-soft hall-blind" @click="demo('兴趣盲盒')">
            <h2>兴趣盲盒</h2><p>抽一张今天的兴趣签。</p><span class="hall-glyph">✦</span>
          </button>
          <a class="hall-card hall-soft hall-online" href="#/discover-results?online=1">
            <h2 style="font-size:17px">此刻在线</h2><p>先看看此刻在线的人。</p><span class="hall-glyph">⌁</span>
          </a>
          <button class="hall-card hall-soft hall-small" @click="demo('同频小局')">
            <h2 style="font-size:17px">同频小局</h2><p>同频的人，轻松聊一会。</p><span class="hall-glyph">◐</span>
          </button>
        </div>

        <div class="hall-section-head">
          <h2 class="section-title">精选话题</h2>
          <span class="row"><button class="icon-btn" aria-label="搜索话题" @click="demo('搜索话题')">⌕</button><button class="link" @click="demo('更多话题')">更多话题</button></span>
        </div>
        <div class="hall-topics">
          <div class="chips">
            <button v-for="c in categoryOptions" :key="c.categoryCode" class="chip" :class="{active:activeCategory===c.categoryCode}" @click="activeCategory=c.categoryCode">{{c.displayName}}</button>
          </div>
          <div v-if="!filteredTopics.length" class="empty"><strong>这个话题还没开场</strong>去看看其他同频的人吧。</div>
          <div v-else class="topic-grid">
            <button v-for="topic in filteredTopics" :key="topic.topicId" class="topic-card" @click="openTopic(topic)">
              <span class="topic-cat">{{topic.tag?.displayName || topic.categoryCode}}</span>
              <h3>{{topic.title}}</h3>
              <span class="topic-foot">
                <span class="hall-avatar-stack">
                  <template v-for="(url,index) in (topic.previewAvatarUrls || []).slice(0,3)" :key="index">
                    <img v-if="url" :src="url" alt=""><span v-else>{{index+1}}</span>
                  </template>
                </span>
                <span v-if="topic.participantCountIsPlaceholder === false" class="topic-count">{{topic.participantCount || 0}} 人在聊</span>
                <span v-else class="topic-count">{{talkers(topic.participantCount)}} 人在聊 · 占位</span>
              </span>
            </button>
          </div>
        </div>
      </template>
    </div>
    <BottomNav active="discover" />
    <div v-if="adultGateOpen" class="dialog-layer adult-gate-layer" @click.self="declineAdult">
      <div class="dialog adult-gate" role="dialog" aria-modal="true" aria-labelledby="adult-gate-title" aria-describedby="adult-gate-desc">
        <div class="eyebrow">ADULTS ONLY · 成年确认</div>
        <h3 id="adult-gate-title">你是否已达到法定成年年龄？</h3>
        <p id="adult-gate-desc" class="adult-gate-desc">成人区仅向已达到所在国家或地区法定成年年龄的用户开放。未达到者请勿进入。</p>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" @click="declineAdult">否，我未达到</button>
          <button type="button" class="btn btn-primary" @click="confirmAdult">是，我已经满18岁</button>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
export default {
  data() { return { hall: null, loading: true, error: '', activeCategory: '', adultGateOpen: false }; },
  computed: {
    store() { return window.__app.store; },
    topics() { return this.hall?.topics || []; },
    categoryOptions() { return [{ categoryCode: '', displayName: '全部' }, ...(this.hall?.topicCategories || [])]; },
    filteredTopics() { return this.activeCategory ? this.topics.filter(t => t.categoryCode === this.activeCategory) : this.topics; },
    todayAvatars() { return (this.hall?.todayPreviewAvatarUrls || []).slice(0,3); },
    todayCount() { return Number(this.hall?.registeredUserCount ?? 0).toLocaleString('zh-CN'); }
  },
  async mounted() { await this.load(); },
  methods: {
    async load() {
      this.loading = true; this.error = '';
      try { this.hall = await window.__app.api.discover.getDiscoverHall(); }
      catch (e) { this.error = window.__app.friendlyErrorMessage(e); }
      finally { this.loading = false; }
    },
    talkers(count) {
      const n = Number(count || 0);
      return n >= 1000 ? (Math.round(n / 100) / 10).toString().replace(/\.0$/, '') + 'k' : String(n);
    },
    openAdultGate() { this.adultGateOpen = true; },
    confirmAdult() {
      this.adultGateOpen = false;
      window.__app.store.toast.show = false;
      window.__app.store.toast.msg = '';
      window.__app.router.grantAdultAccess();
      window.__app.router.navigate('adult-zone');
    },
    declineAdult() {
      this.adultGateOpen = false;
      window.__app.router.revokeAdultAccess();
      window.__app.toast('未达到法定成年年龄，不能进入成人区');
    },
    demo(name) { window.__app.toast(name + ' · 原型演示'); },
    openTopic(topic) {
      if (!topic.tag?.tagId) { window.__app.toast('这个话题暂无可用兴趣标签'); return; }
      window.__app.router.navigate('discover-results', { tags: topic.tag.tagId });
    }
  }
};
</script>
