<template>
  <div class="screen app-screen conversations-screen">
    <header class="topbar"><span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span><a class="icon-btn" href="#/discover-results" aria-label="发起新对话">＋</a></header>
    <div class="page conversations-page">
      <div class="eyebrow">CONVERSATIONS</div>
      <h1 class="display" style="margin-bottom:9px">聊天</h1>
      <div class="between">
        <div class="convo-tabs"><a class="convo-tab" href="#/notifications">通知<span v-if="store.unread" class="tiny"> · {{store.unread}}</span></a><span class="convo-tab active">聊天</span></div>
      </div>
      <form class="feed-search convo-search" @submit.prevent>
        <input v-model="keyword" type="search" placeholder="搜索昵称或聊天内容" maxlength="64">
      </form>
      <div class="convo-summary">
        <button type="button" :class="{active:mode==='greetings'}" @click="toggleGreetings"><i>✦</i> 新的问候 <b>{{greetings.length}}</b></button>
        <a href="#/discover-results?online=1"><i>◉</i> 同频提醒</a>
        <a href="#/notifications"><i>▣</i> soulmdo.com 通知<span v-if="store.unread" class="badge" style="position:static;margin-left:2px">{{store.unread}}</span></a>
      </div>
      <div v-if="loading" class="loading">加载中…</div>
      <div v-else-if="!items.length" class="empty"><strong>还没有私信</strong>从发现页打开一个人的主页，点击“私信”开始一段对话。<div style="margin-top:10px"><a class="btn btn-primary btn-sm" href="#/discover">去发现</a></div></div>
      <div v-else-if="!filtered.length" class="empty"><strong>没有找到这段对话</strong>换个关键词，或者回到全部聊天。</div>
      <template v-else>
      <div class="convo-grid">
      <a v-for="m in filtered" :key="m.peerId" class="card row convo-card" :href="'#/chat?id='+encodeURIComponent(m.peerId)" style="padding:12px;gap:10px">
        <div style="position:relative;flex:none"><img class="avatar" :src="m.profile?.avatarUrl || util.photo(m.peerId)" alt=""><span v-if="m.profile?.online" class="online-dot" style="position:absolute;right:0;bottom:0;border:2px solid var(--cream);margin:0"></span></div>
        <div class="grow">
          <div class="between"><b>{{m.profile?.nickname || m.peerName}}</b><span class="convo-meta"><span class="tiny muted">{{util.fmt(m.createdAt)}}</span><span v-if="m.unread" class="unread-badge">{{m.unread}}</span></span></div>
          <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{preview(m)}}</div>
          <div class="row" style="margin-top:4px;gap:5px">
            <span v-if="m.profile?.commonInterestCount" class="tag">{{m.profile.commonInterestCount}} 个共同兴趣</span>
            <span v-for="t in (m.profile?.interestTags || []).slice(0,1)" :key="t.tagId" class="tag">{{t.displayName}}</span>
          </div>
        </div>
      </a>
      </div>
      </template>
    </div>
    <BottomNav active="conversations" />
  </div>
</template>
<script>
export default {
  data() { return { items: [], keyword: '', mode: 'all', loading: true }; },
  computed: {
    store() { return window.__app.store; },
    util() { return window.__app.util; },
    greetings() { return this.items.filter(m => m.direction === 'in' && !m.recalled); },
    filtered() {
      const kw = this.keyword.trim().toLowerCase();
      let list = this.mode === 'greetings' ? this.greetings : this.items;
      if (kw) list = list.filter(m => String(m.profile?.nickname || m.peerName || '').toLowerCase().includes(kw) || String(m.text || '').toLowerCase().includes(kw));
      return list;
    }
  },
  async mounted() { await this.load(); },
  methods: {
    async load() {
      try {
        const local = await window.__app.chat.listConversations();
        const withProfiles = await Promise.all(local.map(async item => {
          try { return { ...item, profile: await window.__app.api.users.getUserProfile(item.peerId) }; }
          catch (_) { return { ...item, profile: null }; }
        }));
        this.items = withProfiles;
      } catch (e) { window.__app.toast(e.message); }
      finally { this.loading = false; }
    },
    toggleGreetings() { this.mode = this.mode === 'greetings' ? 'all' : 'greetings'; },
    preview(m) { return m.recalled ? '消息已撤回' : (m.images && m.images.length ? '[图片]' + (m.text ? ' ' + m.text : '') : m.text); }
  }
};
</script>
