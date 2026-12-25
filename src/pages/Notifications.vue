<template>
  <div class="screen app-screen notifications-screen">
    <header class="topbar">
      <span class="row"><span class="brand-mark"><i></i><i></i><i></i><i></i></span><span class="brand-zh">soulmdo.com</span></span>
      <button class="link" @click="markAll">全部已读</button>
    </header>
    <div class="page notifications-page">
      <div class="notifications-head">
        <div>
          <div class="eyebrow">NOTIFICATIONS</div>
          <h1 class="display">回到现场。</h1>
          <p class="tiny muted notifications-sub">私信、点赞、评论和系统消息，都在这里。</p>
        </div>
      </div>
      <div class="chips notification-chips"><button v-for="c in categories" :key="c[0]" class="chip" :class="{active:category===c[0]}" @click="setCategory(c[0])">{{c[1]}}</button></div>
      <div v-if="error" class="form-error">{{error}}</div>
      <div v-if="loading" class="loading">加载通知中…</div>
      <div v-else-if="!items.length" class="empty"><strong>还没有新消息</strong>当你发布、收到互动或需要留意账号安全时，会在这里提醒。</div>
      <template v-else>
        <div class="notification-grid">
          <article v-for="n in items" :key="n.notificationId" class="card notification-card">
            <div class="between notification-top">
              <div class="grow">
                <div class="eyebrow" :style="{ color: n.read ? 'var(--muted)' : 'var(--coral)' }">{{ n.read ? 'READ' : 'NEW' }} · {{ typeLabel(n.type) }}</div>
                <div class="notification-title">{{ n.title }}</div>
                <p v-if="n.body" class="small muted notification-body">{{ n.body }}</p>
                <div class="tiny muted notification-meta">{{ util.fmt(n.lastTriggeredAt) }} · {{ n.eventCount || 1 }} 次触发</div>
                <div class="row notification-actions">
                  <button v-if="n.targetType==='MOMENT'" class="btn btn-ghost btn-sm" @click="open(n)">查看动态</button>
                  <button v-else-if="n.targetType==='USER'" class="btn btn-ghost btn-sm" @click="open(n)">打开私信</button>
                  <button v-else-if="n.targetType==='SANCTION'" class="btn btn-ghost btn-sm" @click="open(n)">查看受限详情</button>
                </div>
              </div>
              <button v-if="!n.read" class="btn btn-ghost btn-sm notification-read" @click="readOne(n)">已读</button>
            </div>
          </article>
        </div>
      </template>
      <div v-if="total>items.length" class="center notification-more"><button class="btn btn-ghost btn-sm" @click="load(pageNo+1)">加载更多</button></div>
    </div>
    <BottomNav active="" />
  </div>
</template>
<script>
export default {
  data() { return { items: [], total: 0, pageNo: 1, category: 'ALL', categories: [['ALL','全部'],['DIRECT_MESSAGE','私信'],['INTERACTION','互动'],['SYSTEM','系统']], loading: true, error: '' }; },
  computed: { util() { return window.__app.util; } },
  async mounted() { await this.load(1); await this.refreshUnread(); },
  methods: {
    typeLabel(t) { return ({ DIRECT_MESSAGE: '私信', LIKE: '点赞', COMMENT: '评论', SYSTEM: '系统' })[t] || t; },
    async load(pageNo) { this.error=''; try { const page = await window.__app.api.notifications.listNotifications({ category: this.category, pageNo, pageSize: 20 }); if (pageNo===1) this.items=page.items||[]; else this.items.push(...(page.items||[])); this.total=page.total ?? this.items.length; this.pageNo=pageNo; } catch(e) { this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading=false; } },
    async setCategory(c) { this.category=c; this.loading=true; this.pageNo=1; await this.load(1); },
    async refreshUnread() { try { window.__app.store.unread = (await window.__app.api.notifications.getUnreadCount()).count; } catch (_) {} },
    async readOne(n) { if (!n.read) { try { await window.__app.api.notifications.markNotificationRead(n.notificationId); n.read=true; await this.refreshUnread(); } catch(e) { window.__app.toast(e.message); } } },
    async open(n) { await this.readOne(n); if (n.targetType==='MOMENT') window.__app.router.navigate('moment-detail',{id:n.targetId}); else if (n.targetType==='USER') window.__app.router.navigate('chat',{id:n.targetId}); else if (n.targetType==='SANCTION') window.__app.router.navigate('risk-banned',{sanctionId:n.targetId||''}); },
    async markAll() { try { await window.__app.api.notifications.markAllRead(); this.items.forEach(n=>n.read=true); await this.refreshUnread(); window.__app.toast('已全部标为已读'); } catch(e) { window.__app.toast(e.message); } }
  }
};
</script>
