<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">动态详情</span><a class="tiny muted" :href="'#/report-sheet?targetType=MOMENT&targetId='+encodeURIComponent(id)">举报</a></header>
    <div class="page moment-detail-page"><div v-if="loading" class="loading">加载中…</div><div v-else-if="error" class="empty"><strong>动态不可用</strong>{{error}}</div>
      <div v-else-if="moment" class="moment-detail-layout"><article class="card"><div class="moment-head"><img class="avatar" :src="moment.author?.avatarUrl || util.photo(moment.author?.userId)" alt=""><div><a class="moment-name" :href="'#/profile?id='+encodeURIComponent(moment.author?.userId)">{{moment.author?.nickname}}</a><div class="feed-author-tags"><span v-for="t in (moment.authorTopInterests || []).slice(0,3)" :key="t.tagId" class="tag">{{t.displayName}}</span></div><div class="moment-time">{{util.fmt(moment.publishedAt)}} · {{moment.locationName || '没有填写地点'}} · 公开可见 · 浏览 {{moment.viewCount ?? 0}}</div></div></div><h2 v-if="moment.title" class="moment-title">{{moment.title}}</h2><p v-if="moment.content" class="moment-content">{{moment.content}}</p><div v-if="moment.images && moment.images.length" class="moment-images" :class="{single:moment.images.length===1}"><img v-for="img in moment.images" :key="img.mediaId" :src="img.url" alt=""></div><video v-if="moment.video" class="moment-video" :src="moment.video.url" controls playsinline preload="metadata"></video><div class="moment-foot"><button class="react" :class="{liked:moment.likedByMe}" @click="toggleLike">{{moment.likedByMe?'♥':'♡'}} {{moment.likeCount ?? 0}}</button><span class="small muted">评论 {{moment.commentCount ?? 0}}</span></div></article>
        <section class="card"><div class="between"><span class="eyebrow">COMMENTS · {{comments.length}}</span><button class="link" @click="loadComments">刷新</button></div>
          <div v-if="!comments.length" class="small muted" style="padding:10px 0">还没有评论，来做第一个回应的人。</div>
          <div v-for="c in comments" :key="c.commentId" class="row-item" style="align-items:flex-start"><img class="avatar" :src="c.author?.avatarUrl || util.photo(c.author?.userId)" alt=""><div class="grow"><div class="row"><b>{{c.author?.nickname || 'soulmdo.com 用户'}}</b><span class="tiny muted">{{util.fmt(c.createdAt)}}</span></div><div class="moment-content" style="margin:3px 0 5px;font-size:12.5px">{{c.content}}</div><div class="row"><button class="link" @click="startReply(c)">回复</button><a class="link" :href="'#/report-sheet?targetType=COMMENT&targetId='+encodeURIComponent(c.commentId)">举报</a></div>
            <div v-for="r in c.replies" :key="r.commentId" class="card" style="margin:8px 0 0;padding:9px 11px;border-radius:12px"><div class="row"><b class="small">{{r.author?.nickname}}</b><span class="tiny muted">回复 {{r.replyToUser?.nickname || ''}}</span></div><div style="font-size:12px;margin-top:2px">{{r.content}}</div></div></div></div>
        </section>
        <section class="card"><div v-if="replyTo" class="between mb"><span class="small muted">回复 {{replyTo.author?.nickname}}</span><button class="link" @click="replyTo=null">取消回复</button></div><form @submit.prevent="sendComment"><div class="field"><label>{{replyTo?'回复评论':'写下评论'}}（≤300 字）</label><textarea v-model="commentText" maxlength="300" placeholder="说点什么……" required></textarea></div><button class="btn btn-primary btn-block" :disabled="sending">{{sending?'发送中…':'发表评论'}}</button></form></section>
        <div class="center mt"><a class="btn btn-ghost btn-sm" href="#/moments">返回动态广场</a></div></div></div>
    <BottomNav active="moments" />
  </div>
</template>
<script>
export default {
  data() { return { id: window.__app.router.route.params.id || '', shareToken: window.__app.router.route.params.share || '', moment: null, comments: [], loading: true, error: '', commentText: '', replyTo: null, sending: false }; },
  computed: { util() { return window.__app.util; } },
  async mounted() {
    if (!this.id && this.shareToken) {
      try {
        const resolved = await window.__app.api.moments.resolveShare(this.shareToken);
        this.id = String(resolved?.momentId || '');
      } catch (e) {
        this.error = window.__app.friendlyErrorMessage(e);
        this.loading = false;
        return;
      }
    }
    await Promise.all([this.loadMoment(), this.loadComments()]);
    this.loading = false;
  },
  methods: {
    back() { history.back(); },
    async loadMoment() { try { this.moment = await window.__app.api.moments.getMomentDetail(this.id); } catch (e) { this.error = window.__app.friendlyErrorMessage(e); } },
    async loadComments() { try { const page = await window.__app.api.comments.listComments(this.id, { pageNo: 1, pageSize: 50 }); this.comments = page.items || []; } catch (e) { window.__app.toast(e.message); } },
    async toggleLike() { try { const res = this.moment.likedByMe ? await window.__app.api.moments.unlikeMoment(this.id) : await window.__app.api.moments.likeMoment(this.id); this.moment.likedByMe = res.liked; this.moment.likeCount = res.likeCount; } catch (e) { window.__app.toast(e.message); } },
    startReply(c) { this.replyTo = c; },
    async sendComment() {
      if (!this.commentText.trim()) return;
      this.sending = true;
      try { const body = { momentId: this.id, content: this.commentText.trim() }; if (this.replyTo) body.replyToCommentId = this.replyTo.commentId; await window.__app.api.comments.createComment(this.id, body); this.commentText = ''; this.replyTo = null; window.__app.toast('评论已发表'); await Promise.all([this.loadMoment(), this.loadComments()]); }
      catch (e) { if (e.code === 'CONTENT_BLOCKED') window.__app.router.navigate('risk-sensitive'); else window.__app.toast(e.message); }
      finally { this.sending = false; }
    }
  }
};
</script>
