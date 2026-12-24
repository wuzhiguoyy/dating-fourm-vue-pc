<template>
  <div class="screen no-nav chat-screen">
    <BottomNav v-if="showPcLayout" active="conversations" />
    <aside v-if="showPcLayout" class="pc-chat-sidebar" aria-label="最近对话">
      <div class="pc-chat-side-head">
        <div>
          <p class="eyebrow">MESSAGES</p>
          <h1>消息</h1>
        </div>
        <a class="pc-chat-new" href="#/discover-results" aria-label="发起新对话" title="发起新对话">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        </a>
      </div>
      <label class="pc-chat-search">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.6"/><path d="m16 16 4.2 4.2"/></svg>
        <input v-model="threadKeyword" type="search" placeholder="搜索对话" maxlength="64" aria-label="搜索对话">
      </label>
      <div class="pc-chat-thread-list">
        <a v-for="t in threadResults" :key="t.peerId" class="pc-thread" :class="{ active: isCurrentThread(t) }" :href="'#/chat?id=' + encodeURIComponent(t.peerId)" :aria-current="isCurrentThread(t) ? 'page' : null">
          <span class="pc-thread-avatar">
            <img :src="threadAvatar(t)" alt="">
            <i v-if="threadOnline(t)" class="pc-thread-online" aria-hidden="true"></i>
          </span>
          <span class="pc-thread-copy">
            <span class="pc-thread-top"><b>{{ threadName(t) }}</b><time>{{ threadTime(t.createdAt) }}</time></span>
            <span class="pc-thread-bottom"><span class="pc-thread-preview">{{ threadPreview(t) }}</span><span v-if="t.unread" class="pc-thread-unread">{{ t.unread > 99 ? '99+' : t.unread }}</span></span>
          </span>
        </a>
        <div v-if="!threadResults.length" class="pc-chat-thread-empty">{{ threadsLoading ? '正在加载对话…' : '没有找到匹配的对话' }}</div>
      </div>
      <a class="pc-chat-side-foot" href="#/notifications">
        <span>通知中心</span>
        <span v-if="store.unread" class="pc-chat-side-count">{{ store.unread > 99 ? '99+' : store.unread }}</span>
        <span class="pc-chat-side-arrow" aria-hidden="true">→</span>
      </a>
    </aside>
    <header class="topbar chat-topbar">
      <button class="back chat-back" aria-label="返回聊天列表" @click="back"><span aria-hidden="true"></span></button>
      <div class="row grow chat-peer">
        <img class="avatar" :src="user?.avatarUrl || util.photo(id)" alt="">
        <div>
          <div class="top-title">{{ user?.nickname || '同频的人' }}</div>
          <div class="tiny chat-presence" :style="{ color: connected ? '#527f65' : '#9c5346' }">{{ connected ? '● 在线' : '○ 正在连接' }}</div>
        </div>
      </div>
      <div class="chat-head-actions">
        <a class="icon-btn" :href="'#/calling?id=' + encodeURIComponent(id)" aria-label="发起语音">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3.9 9.1 3.2l1.8 3.8-1.8 1.5a13.6 13.6 0 0 0 6.4 6.4l1.5-1.8 3.8 1.8-.7 2.5a1.7 1.7 0 0 1-1.8 1.2A15 15 0 0 1 4.2 5.7a1.7 1.7 0 0 1 1.2-1.8Z"/></svg>
        </a>
        <a class="icon-btn chat-more" :href="'#/chat-actions?id=' + encodeURIComponent(id)" aria-label="聊天设置">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
        </a>
      </div>
    </header>
    <div class="page grow chat-page">
      <div v-if="!connected" class="form-error">网络开小差了，正在重新连接…</div>
      <section v-if="user" class="chat-helper chat-profile-card">
        <div class="row"><span class="eyebrow">你与{{user.nickname || 'TA'}} · 同频名片</span><span class="grow"></span><a class="link" :href="'#/profile?id='+encodeURIComponent(id)">看主页</a></div>
        <div class="between chat-profile-meta"><span class="tiny muted">{{user.commonInterestCount || 0}} 个共同兴趣</span><span class="tags"><span v-for="t in (user.interestTags || []).slice(0,3)" :key="t.tagId" class="tag">{{t.displayName}}</span></span></div>
      </section>
      <div v-if="loading" class="loading">加载中…</div>
      <div v-else-if="!messages.length" class="empty"><strong>一段新的对话</strong>发一句问候，开始认识彼此吧。</div>
      <div ref="messagesBox" class="grow chat-messages" @scroll="onMessagesScroll">
        <div v-if="historyHasMore" class="center chat-history-more">
          <button type="button" class="link tiny" :disabled="historyLoading" @click="loadOlderHistory">{{historyLoading ? '加载中…' : '加载更早消息'}}</button>
        </div>
        <div v-for="m in messages" :key="m.id" class="chat-row" :class="m.direction === 'in' ? 'is-in' : 'is-out'">
          <img v-if="showPcLayout" class="chat-row-avatar" :src="m.direction === 'in' ? (user?.avatarUrl || util.photo(id)) : (store.user?.avatarUrl || util.photo(store.user?.userId || 'me'))" alt="">
          <div class="chat-bubble" :class="[m.direction === 'in' ? 'is-in' : 'is-out', { 'is-recalled': m.recalled }]">
            <div v-if="m.recalled" class="small muted chat-recall">{{ m.direction === 'out' ? '你撤回了一条消息' : '对方撤回了一条消息' }}</div>
            <template v-else>
              <div v-if="messageImages(m).length" class="chat-bubble-images">
                <img v-for="(img, index) in messageImages(m)" :key="index" :src="img.src || img.url" alt="聊天图片">
              </div>
              <div v-if="m.text" class="chat-bubble-text">{{ m.text }}</div>
            </template>
            <div class="chat-bubble-meta tiny muted">{{ util.fmt(m.createdAt) }}<span v-if="m.direction === 'out' && !m.recalled"> · {{ statusLabel(m) }}</span></div>
            <button v-if="canRecall(m)" type="button" class="link tiny chat-bubble-action" @click="recall(m)">撤回</button>
            <button v-if="m.direction === 'out' && m.status === 'failed'" type="button" class="link tiny chat-bubble-action" @click="retry(m)">重试</button>
          </div>
        </div>
      </div>
      <section v-if="!suggestionHidden" class="chat-helper chat-ai-card">
        <div class="between"><span class="eyebrow">soulmdo.com 小助手 · AI 生成 · 仅供参考</span><span class="row" style="gap:8px;flex:none"><button type="button" class="link" @click="refreshSuggestion">换一个灵感</button><button type="button" class="chat-helper__close" aria-label="关闭灵感提示" title="关闭" @click="suggestionHidden=true">×</button></span></div>
        <div v-if="suggestionLoading" class="small muted chat-ai-state">正在想一想…</div>
        <div v-else-if="suggestion" class="chat-helper__text">{{suggestion}}</div>
        <div v-else class="small muted chat-ai-state">没有灵感也没关系，先选一句轻松开场。</div>
        <div v-if="suggestion" class="chat-helper__actions"><button type="button" @click="useSuggestion">用这句</button><span class="tiny muted">只填入输入框，不会自动发送</span></div>
      </section>
      <div class="quick-replies"><button type="button" v-for="q in quickReplies" :key="q" @click="useQuick(q)">{{q}}</button></div>
      <div v-if="selectedImages.length" class="chat-attachments">
        <span v-for="(image, index) in selectedImages" :key="image.mediaId" class="chat-attachment">
          <img :src="image.src" alt="待发送图片">
          <button type="button" class="tiny chat-attachment-remove" :aria-label="'移除第 ' + (index + 1) + ' 张图片'" @click="removeSelected(index)">×</button>
        </span>
      </div>
      <form class="chat-composer" @submit.prevent="send">
        <input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="pickImages">
        <button type="button" class="btn btn-ghost btn-sm chat-composer-tool" aria-label="聊天工具" :disabled="uploading" @click="toolOpen=true">＋</button>
        <input v-model="text" class="grow chat-composer-input" placeholder="写消息……" maxlength="1000">
        <button type="submit" class="btn btn-primary btn-sm chat-composer-send" aria-label="发送消息" :disabled="sending || uploading">↑</button>
      </form>
    </div>
    <div v-if="toolOpen" class="tool-backdrop" @click="toolOpen=false"></div>
    <section v-if="toolOpen" class="tool-panel">
      <div class="between"><b style="font-family:var(--serif);font-size:19px">聊天工具</b><button class="link" @click="toolOpen=false">收起</button></div>
      <div class="tool-grid">
        <button type="button" class="tool-item" @click="pickFromTool"><i>▧</i>图片</button>
        <a class="tool-item" :href="'#/calling?id='+encodeURIComponent(id)" @click="toolOpen=false"><i>☎</i>语音通话</a>
        <button type="button" class="tool-item concept" @click="demoTool('语音消息')"><i>◉</i>语音消息</button>
        <button type="button" class="tool-item concept" @click="demoTool('位置')"><i>⌖</i>位置</button>
        <button type="button" class="tool-item concept" @click="demoTool('一起听')"><i>♫</i>一起听</button>
        <button type="button" class="tool-item concept" @click="demoTool('歌单')"><i>≡</i>歌单</button>
        <button type="button" class="tool-item concept" @click="demoTool('交换答案')"><i>?</i>交换答案</button>
        <button type="button" class="tool-item concept" @click="demoTool('更多')"><i>···</i>更多</button>
      </div>
    </section>
  </div>
</template>
<script>
function readAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
async function compressImage(file) {
  if (!window.createImageBitmap) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
  if (scale >= 1) return file;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
  if (!blob) return file;
  return new File([blob], (file.name || 'image').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
}
export default {
  data() {
    return {
      id: window.__app.router.route.params.id || '', now: Date.now(), user: null, messages: [], text: '', loading: true,
      sending: false, uploading: false, selectedImages: [], signalOff: null, updatedOff: null, readSent: new Set(), toolOpen: false,
      suggestion: '', suggestionLoading: false, suggestionHidden: false, suggestionExcluded: [],
      quickReplies: ['好呀，周六下午怎么样？', '先看看试听会歌单', '交换歌单', '最近在听什么？'],
      historyCursor: '', historyHasMore: false, historyLoading: false,
      isWideLayout: window.matchMedia('(min-width: 1061px)').matches,
      threads: [], threadsLoading: false, threadKeyword: ''
    };
  },
  computed: {
    util() { return window.__app.util; },
    connected() { return window.__app.signal.state.connected; },
    store() { return window.__app.store; },
    showPcLayout() { return this.isWideLayout; },
    threadResults() {
      const last = this.messages[this.messages.length - 1];
      const activeId = String(this.id);
      const current = {
        peerId: activeId,
        peerName: this.user?.nickname || last?.peerName || '同频的人',
        peerAvatar: this.user?.avatarUrl || last?.peerAvatar || null,
        text: last?.text || '', images: last?.images || [], recalled: Boolean(last?.recalled),
        createdAt: last?.createdAt || new Date(this.now).toISOString(), direction: last?.direction || 'out',
        unread: 0, profile: this.user || null
      };
      const list = [current, ...this.threads.filter(item => String(item.peerId) !== activeId)];
      list.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      const keyword = this.threadKeyword.trim().toLowerCase();
      if (!keyword) return list;
      return list.filter(item => `${item.peerName || ''} ${item.profile?.nickname || ''} ${this.threadPreview(item)}`.toLowerCase().includes(keyword));
    }
  },
  async mounted() {
    this.signalOff = window.__app.signal.on('message', this.onSignalMessage);
    this.updatedOff = window.__app.signal.on('message-updated', this.onMessageUpdated);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.onResize = () => {
      const wide = window.matchMedia('(min-width: 1061px)').matches;
      if (wide === this.isWideLayout) return;
      this.isWideLayout = wide;
      if (this.showPcLayout) this.loadThreads();
    };
    window.addEventListener('resize', this.onResize);
    this.recallClock = setInterval(() => { this.now = Date.now(); }, 1000);
    try {
      const [profile, list] = await Promise.all([window.__app.api.users.getUserProfile(this.id), window.__app.chat.listMessages(this.id)]);
      this.user = profile; this.messages = list;
      window.__app.signal.connect();
      this.syncServerHistory();
    } catch (e) {
      window.__app.toast(e.message); this.messages = await window.__app.chat.listMessages(this.id);
    } finally { this.loading = false; this.ackRead(); this.loadSuggestion(); this.loadThreads(); this.scrollToBottom(); }
  },
  beforeUnmount() {
    if (this.signalOff) this.signalOff();
    if (this.updatedOff) this.updatedOff();
    if (this.recallClock) clearInterval(this.recallClock);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.onResize) window.removeEventListener('resize', this.onResize);
  },
  methods: {
    back() { window.__app.router.navigate('conversations'); },
    isCurrentThread(thread) { return String(thread.peerId) === String(this.id); },
    threadName(thread) { return thread.profile?.nickname || thread.peerName || '同频的人'; },
    threadAvatar(thread) { return thread.profile?.avatarUrl || thread.peerAvatar || this.util.photo(thread.peerId); },
    threadOnline(thread) { return this.isCurrentThread(thread) ? this.connected : Boolean(thread.profile?.online); },
    threadPreview(thread) {
      if (thread.recalled) return '消息已撤回';
      const text = String(thread.text || '').trim();
      const imageCount = Array.isArray(thread.images) ? thread.images.length : 0;
      if (imageCount) return text ? `[图片] ${text}` : (imageCount > 1 ? `[${imageCount} 张图片]` : '[图片]');
      return text || '开始一段新的对话';
    },
    threadTime(value) {
      if (!value) return '';
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '';
      const diff = Math.max(0, this.now - date.getTime());
      if (diff < 60000) return '刚刚';
      if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
      const now = new Date(this.now);
      const pad = (number) => String(number).padStart(2, '0');
      if (date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()) {
        return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
      }
      if (date.getFullYear() === now.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日`;
      return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
    },
    async loadThreads() {
      if (!this.showPcLayout) return;
      this.threadsLoading = true;
      try {
        const local = await window.__app.chat.listConversations();
        this.threads = local;
        await Promise.all(local.map(async thread => {
          if (String(thread.peerId) === String(this.id)) return;
          try {
            const profile = await window.__app.api.users.getUserProfile(thread.peerId);
            const index = this.threads.findIndex(item => String(item.peerId) === String(thread.peerId));
            if (index >= 0) this.threads.splice(index, 1, { ...this.threads[index], profile });
          } catch (_) { /* Keep the snapshot from the last message. */ }
        }));
      } catch (e) {
        console.warn('[chat-threads] load failed', e);
      } finally { this.threadsLoading = false; }
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const box = this.$refs.messagesBox;
        if (box) box.scrollTop = box.scrollHeight;
      });
    },
    async syncServerHistory() {
      try {
        const page = await window.__app.api.chat.listMessages({ peerId: String(this.id), limit: 50 });
        const items = Array.isArray(page?.items) ? page.items : [];
        this.historyCursor = items.length ? String(items[0].messageId || '') : '';
        this.historyHasMore = Boolean(page?.hasMore);
        if (items.length) {
          await window.__app.chat.mergeServerMessages(this.id, this.user, items);
          this.messages = await window.__app.chat.listMessages(this.id);
          this.ackRead();
          this.scrollToBottom();
        }
      } catch (e) {
        console.warn('[chat-history] sync failed', e);
      }
    },
    async loadOlderHistory() {
      if (this.historyLoading || !this.historyHasMore || !this.historyCursor) return;
      this.historyLoading = true;
      const box = this.$refs.messagesBox;
      const beforeHeight = box ? box.scrollHeight : 0;
      const beforeTop = box ? box.scrollTop : 0;
      try {
        const page = await window.__app.api.chat.listMessages({
          peerId: String(this.id), limit: 50, beforeId: this.historyCursor
        });
        const items = Array.isArray(page?.items) ? page.items : [];
        if (items.length) {
          await window.__app.chat.mergeServerMessages(this.id, this.user, items);
          this.messages = await window.__app.chat.listMessages(this.id);
        }
        this.historyHasMore = Boolean(page?.hasMore);
        if (items.length) this.historyCursor = String(items[0].messageId || this.historyCursor);
        else this.historyHasMore = false;
        await this.$nextTick();
        if (box) box.scrollTop = beforeTop + (box.scrollHeight - beforeHeight);
        this.ackRead();
      } catch (e) {
        console.warn('[chat-history] load older failed', e);
      } finally {
        this.historyLoading = false;
      }
    },
    onMessagesScroll(event) {
      const box = event?.target;
      if (box && box.scrollTop <= 24) this.loadOlderHistory();
    },
    messageImages(message) { return Array.isArray(message.images) ? message.images : []; },
    statusLabel(message) {
      return { sending: '发送中…', sent: '已发送', delivered: '已送达', read: '已读', failed: '发送失败' }[message.status] || '';
    },
    canRecall(message) {
      return message.direction === 'out' && !message.recalled && ['sent', 'delivered', 'read'].includes(message.status)
        && this.now - new Date(message.createdAt).getTime() < 120000;
    },
    onSignalMessage(message) {
      if (String(message.peerId) !== String(this.id)) return;
      const box = this.$refs.messagesBox;
      const wasNearBottom = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 160;
      const index = this.messages.findIndex(item => item.id === message.id);
      if (index >= 0) this.messages.splice(index, 1, message);
      else this.messages.push(message);
      this.ackRead();
      if (index < 0 && (message.direction === 'out' || wasNearBottom)) this.scrollToBottom();
    },
    onMessageUpdated(message) {
      if (!message || String(message.peerId) !== String(this.id)) return;
      const index = this.messages.findIndex(item => item.id === message.id);
      if (index >= 0) this.messages.splice(index, 1, message);
      this.ackRead();
    },
    ackRead() {
      if (!this.connected || document.visibilityState !== 'visible') return;
      const ids = this.messages
        .filter(m => m.direction === 'in' && !m.recalled)
        .map(m => m.clientMessageId || (m.id && String(m.id).startsWith('in-') ? String(m.id).slice(3) : m.id))
        .filter(id => id && !this.readSent.has(id));
      if (!ids.length) return;
      let sentAny = false;
      for (let i = 0; i < ids.length; i += 50) {
        const batch = ids.slice(i, i + 50);
        if (!window.__app.signal.sendFrame({ type: 'CHAT_READ', to: String(this.id), data: { clientMessageIds: batch } })) break;
        batch.forEach(id => this.readSent.add(id));
        sentAny = true;
      }
      if (sentAny) window.__app.chat.patchManyByClientId(this.id, ids.filter(id => this.readSent.has(id)), { read: true }).catch(() => {});
    },
    onVisibilityChange() { if (document.visibilityState === 'visible') { this.now = Date.now(); this.ackRead(); } },
    async loadSuggestion(excluded = this.suggestionExcluded) {
      this.suggestionLoading = true;
      const contextMessages = this.messages.filter(m => !m.recalled && m.text && String(m.text).trim())
        .slice(-6).map(m => ({ role: m.direction === 'out' ? 'SELF' : 'PEER', text: String(m.text).slice(0, 500) }));
      try {
        const res = await window.__app.api.chat.suggestIcebreaker({ peerUserId: String(this.id), contextMessages, excludeSuggestions: excluded.slice(-5) });
        this.suggestion = res?.suggestion || '';
      } catch (_) { this.suggestion = ''; }
      finally {
        this.suggestionLoading = false;
        this.$nextTick(() => {
          const box = this.$refs.messagesBox;
          if (box && box.scrollHeight - box.scrollTop - box.clientHeight < 240) box.scrollTop = box.scrollHeight;
        });
      }
    },
    refreshSuggestion() { if (this.suggestion) this.suggestionExcluded = [...this.suggestionExcluded.slice(-4), this.suggestion]; this.loadSuggestion(this.suggestionExcluded); },
    useSuggestion() { if (this.suggestion) { this.text = this.suggestion; this.toolOpen = false; } },
    useQuick(q) { this.text = q; },
    demoTool(name) { window.__app.toast(name + ' · 原型演示'); },
    pickFromTool() { this.toolOpen = false; this.openPicker(); },
    retry(message) { window.__app.signal.sendChat(this.id, this.user, message.text || '', message.images || [], message.clientMessageId || message.id); },
    recall(message) {
      if (!this.canRecall(message)) {
        if (this.now - new Date(message.createdAt).getTime() >= 120000) window.__app.toast('已超过 2 分钟，不能撤回');
        return;
      }
      window.__app.signal.sendFrame({ type: 'CHAT_RECALL', to: String(this.id), data: { clientMessageId: message.clientMessageId || message.id } });
    },
    send() {
      const content = this.text.trim();
      if ((!content && !this.selectedImages.length) || this.sending || this.uploading) return;
      this.sending = true;
      const sent = window.__app.signal.sendChat(this.id, this.user, content, this.selectedImages);
      if (sent) { this.text = ''; this.selectedImages = []; }
      this.sending = false;
    },
    openPicker() { if (!this.uploading && this.selectedImages.length < 9) this.$refs.fileInput.click(); },
    removeSelected(index) { this.selectedImages.splice(index, 1); },
    async pickImages(event) {
      const files = [...event.target.files];
      event.target.value = '';
      if (!files.length) return;
      if (this.selectedImages.length + files.length > 9) { window.__app.toast('每条消息最多 9 张图片'); return; }
      this.uploading = true;
      try {
        for (const file of files) {
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { window.__app.toast('仅支持 JPEG / PNG / WebP 图片'); continue; }
          if (file.size > 10 * 1024 * 1024) { window.__app.toast('单张图片不能超过 10 MB'); continue; }
          try {
            const prepared = await compressImage(file);
            const uploaded = await window.__app.uploadImage(prepared, 'CHAT_IMAGE');
            const src = await readAsDataUrl(prepared);
            this.selectedImages.push({ mediaId: uploaded.mediaId, src, widthPx: uploaded.widthPx, heightPx: uploaded.heightPx });
          } catch (e) { window.__app.toast(e.message || '图片上传失败'); }
        }
      } finally { this.uploading = false; }
    }
  }
};
</script>
