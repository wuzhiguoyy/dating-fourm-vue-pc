<template>
  <div class="screen app-screen app-subpage"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">个人主页</span><span style="width:34px"></span></header>
    <div class="page profile-page"><div v-if="loading" class="loading">正在打开主页…</div><div v-else-if="error" class="empty"><strong>内容不可用</strong>{{error}}</div>
      <div v-else-if="user" class="profile-layout"><section class="profile-hero"><img :src="user.avatarUrl || util.photo(user.userId)" alt=""><div class="profile-shade"></div><div class="profile-copy"><div class="eyebrow" style="color:#ff9d88">{{user.online?'ONLINE NOW':'A QUIET MOMENT'}}</div><h1>{{user.nickname || '新朋友'}}，{{user.age ?? ''}}</h1><p>{{[user.countryName,user.cityName].filter(Boolean).join(' · ')}}</p><div class="tags" style="margin-top:9px"><span v-for="t in user.interestTags" :key="t.tagId" class="tag" style="color:#fffdf7;background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.25)">{{t.displayName}}</span></div></div></section>
        <section class="card"><div class="eyebrow">ABOUT</div><p class="moment-content" style="margin:7px 0 0">{{user.bio || user.signature || '还没有写下简介。'}}</p><p v-if="user.signature && user.bio" class="small muted" style="margin:0">{{user.signature}}</p></section>
        <section class="card"><div class="between"><div><div class="eyebrow">IN COMMON</div><p style="margin:6px 0 0;font-family:var(--serif);font-size:19px">你们有 {{user.commonInterestCount ?? 0}} 个共同兴趣</p></div><span class="tag">{{user.gender || ''}}</span></div></section>
        <div class="grid2" v-if="!mine"><a class="btn btn-primary" :href="'#/chat?id='+encodeURIComponent(user.userId)">私信</a><a class="btn btn-ghost" :href="'#/calling?id='+encodeURIComponent(user.userId)">发起语音</a></div>
        <div v-if="!mine" class="row" style="margin-top:12px;justify-content:center"><a class="link" :href="'#/report-sheet?targetType=USER&targetId='+encodeURIComponent(user.userId)">举报该用户</a><button class="link" @click="block">拉黑</button></div>
        <div v-if="mine" class="card center"><div class="eyebrow">THIS IS YOU</div><p class="small muted">这是你自己的主页</p></div>
      </div></div>
    <BottomNav active="" />
  </div>
</template>
<script>
const { navigate } = window.__app.router;
export default {
  data() { return { id: window.__app.router.route.params.id || '', user: null, loading: true, error: '' }; },
  computed: { util() { return window.__app.util; }, mine() { return this.id === window.__app.store.user?.userId; } },
  async mounted() {
    try { this.user = await window.__app.api.users.getUserProfile(this.id); }
    catch (e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading = false; }
  },
  methods: {
    back() { history.back(); },
    async block() {
      if (!window.confirm('拉黑后，对方将无法联系你，你们也不会再出现在彼此的发现页。确定拉黑？')) return;
      try { await window.__app.api.blocks.blockUser({ userId: this.id }); window.__app.toast('已拉黑该用户'); }
      catch (e) { window.__app.toast(e.message); }
    }
  }
};
</script>
