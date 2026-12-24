<template>
  <div class="screen publish-screen" :class="pcWide ? 'app-screen' : 'no-nav'">
    <BottomNav v-if="pcWide" active="publish" />
    <header class="pub-head">
      <button type="button" class="pub-close" @click="back">✕</button>
      <span class="pub-title">{{ pageTitle }}</span>
      <button v-if="isValidType" class="pub-submit-top" type="submit" form="publish-form" :disabled="sending">{{sending?'发布中…':'发布'}}</button>
      <span v-else style="width:64px"></span>
    </header>
    <form v-if="isValidType" id="publish-form" class="pub-form" @submit.prevent="submit">
      <div class="pub-author-row">
        <img class="avatar" :src="store.user?.avatarUrl || util.photo(store.user?.userId)" alt="我的头像">
        <div><div class="pub-author-name">{{store.user?.nickname || '我'}}</div></div>
      </div>
      <input v-if="postType === 'article'" class="pub-article-title" v-model.trim="title" maxlength="100" placeholder="文章标题">
<textarea class="pub-textarea" :class="{ 'pub-textarea-article': postType === 'article' }" v-model="content" :maxlength="contentLimit" :rows="postType === 'article' ? 10 : 4" :placeholder="contentPlaceholder"></textarea>
<div class="pub-char-count">{{content.length}} / {{contentLimit}}</div>

      <template v-if="postType === 'image'">
        <div class="pub-image-grid">
          <div v-for="(p, i) in previews" :key="p.url" class="pub-tile">
            <img :src="p.url" :alt="p.name">
            <button type="button" class="pub-remove" aria-label="移除图片" @click="removeImage(i)">×</button>
          </div>
          <button v-if="files.length < 9" type="button" class="pub-tile pub-add-tile" :disabled="sending" @click="pickFiles">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.4-2h7.2L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.4"/></svg>
            <span>{{uploading ? '上传中…' : '添加图片'}}</span>
          </button>
        </div>
        <input ref="fileInput" class="pub-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple @change="chooseFiles">
      </template>

      <template v-if="postType === 'video'">
        <div v-if="videoPreviewUrl" class="pub-video-preview">
          <video :src="videoPreviewUrl" controls playsinline preload="metadata"></video>
          <button type="button" class="pub-remove" aria-label="移除视频" @click="removeVideo">×</button>
        </div>
        <button v-else type="button" class="pub-video-add" :disabled="sending" @click="pickVideo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="3"/><path d="m17 10 4-2v8l-4-2z"/></svg>
          <span>{{uploading ? '上传中…' : '添加视频'}}</span>
        </button>
        <input ref="videoInput" class="pub-file-input" type="file" accept="video/mp4,video/webm" @change="chooseVideo">
        <div v-if="videoFile && sending && videoUploadProgress !== null" class="pub-video-progress"><span :style="{width: videoUploadProgress + '%'}"></span></div>
        <div v-if="videoFile && sending && videoUploadProgress !== null" class="pub-video-progress-text">视频上传 {{videoUploadProgress}}%</div>
        <div v-if="videoFile && !sending && videoResumeAvailable" class="pub-video-resume">有未完成的上传，点击「发布」继续上传</div>
      </template>

      <div v-if="uploadHint" class="pub-image-hint">{{ uploadHint }}</div>
      <label class="pub-meta-row"><span class="pub-meta-left"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>添加地点</span><input v-model.trim="locationName" maxlength="100" placeholder="例如：上海 · 徐汇"></label>
      <div v-if="error" class="form-error">{{error}}</div>
      <div class="pub-footnote"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z"/><path d="m8.5 12 2.4 2.4 4.7-5"/></svg>友善表达，让分享更自在。</div>
    </form>
    <div v-else class="page"><div class="empty">正在打开发布类型选择…</div></div>
  </div>
</template>
<script>
const POST_TYPES = {
  image: {
    title: '图片发布',
    placeholder: '给这组照片配一句话，记录下此刻…',
    uploadHint: '图片最多 9 张，支持 JPEG / PNG / WebP · 单张不超过 10MB · 发布时上传'
  },
  article: {
    title: '文章发布',
    placeholder: '写下你的文章内容，分享一个故事、一个想法或一段心情…',
    uploadHint: '文章标题最多 100 字 · 正文最多 5000 字'
  },
  video: {
    title: '视频发布',
    placeholder: '给视频配句话（可选）…',
    uploadHint: ''
  }
};
export default {
  data() {
    const postType = window.__app.router.route.params.type || '';
    return { postType, title: '', content: '', files: [], previews: [], videoFile: null, videoPreviewUrl: '', videoUploadProgress: null, videoResumeAvailable: false, locationName: '', sending: false, uploading: false, error: '', pcWide: window.matchMedia('(min-width: 1061px)').matches };
  },
  computed: {
    store() { return window.__app.store; },
    util() { return window.__app.util; },
    typeMeta() { return POST_TYPES[this.postType] || null; },
    isValidType() { return Boolean(this.typeMeta); },
    pageTitle() { return this.typeMeta?.title || '发布'; },
    contentPlaceholder() { return this.typeMeta?.placeholder || ''; },
    uploadHint() { return this.typeMeta?.uploadHint || ''; },
    contentLimit() { return this.postType === 'article' ? 5000 : 1000; }
  },
  created() { if (!this.isValidType) window.__app.router.navigate('publish-choose'); },
  mounted() {
    this.pcMedia = window.matchMedia('(min-width: 1061px)');
    this.onPcMediaChange = () => { this.pcWide = this.pcMedia.matches; };
    this.pcMedia.addEventListener('change', this.onPcMediaChange);
  },
  beforeUnmount() {
    this.previews.forEach(p => URL.revokeObjectURL(p.url));
    if (this.videoPreviewUrl) URL.revokeObjectURL(this.videoPreviewUrl);
    this.pcMedia.removeEventListener('change', this.onPcMediaChange);
  },
  methods: {
    back() { history.back(); },
    pickFiles() { this.error = ''; this.$refs.fileInput.click(); },
    chooseFiles(event) {
      const incoming = [...(event.target.files || [])];
      event.target.value = '';
      if (!incoming.length) return;
      if (this.files.length + incoming.length > 9) { this.error = '最多只可上传 9 张图片'; return; }
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      for (const file of incoming) {
        if (!allowed.includes(file.type)) { this.error = '仅支持 JPEG / PNG / WebP 图片'; return; }
        if (file.size > 10 * 1024 * 1024) { this.error = '单张图片不能超过 10MB'; return; }
        this.files.push(file);
        this.previews.push({ name: file.name, url: URL.createObjectURL(file) });
      }
    },
    removeImage(index) { URL.revokeObjectURL(this.previews[index].url); this.previews.splice(index, 1); this.files.splice(index, 1); },
    pickVideo() { this.error = ''; this.$refs.videoInput.click(); },
    chooseVideo(event) {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      this.error = '';
      if (!['video/mp4', 'video/webm'].includes(file.type)) { this.error = '仅支持 MP4 / WebM 视频'; return; }
        if (!file.size || file.size > 2 * 1024 * 1024 * 1024) { this.error = '视频不能超过 2GB'; return; }
      if (this.videoPreviewUrl) URL.revokeObjectURL(this.videoPreviewUrl);
      this.videoFile = file;
      this.videoPreviewUrl = URL.createObjectURL(file);
      this.videoUploadProgress = null;
      this.videoResumeAvailable = window.__app.hasPendingVideoUpload(file);
    },
    removeVideo() { if (this.videoPreviewUrl) URL.revokeObjectURL(this.videoPreviewUrl); this.videoFile = null; this.videoPreviewUrl = ''; this.videoUploadProgress = null; this.videoResumeAvailable = false; },
    async submit() {
      if (this.sending || !this.isValidType) return;
      const type = this.postType;
      const text = this.content.trim();
      if (type === 'image' && !this.files.length) { this.error = '请至少添加 1 张图片'; return; }
      if (type === 'article' && !this.title.trim()) { this.error = '请填写文章标题'; return; }
      if (type === 'article' && !text) { this.error = '写点内容再发布吧'; return; }
        if (type === 'video' && !this.videoFile) { this.error = '请先选择一个视频'; return; }
        if (type === 'image' && this.files.length > 9) { this.error = '最多只可上传 9 张图片'; return; }
        if (text.length > this.contentLimit) { this.error = type === 'article' ? '文章正文不能超过 5000 字' : '正文不能超过 1000 个字'; return; }
      this.sending = true; this.uploading = true; this.error = '';
      try {
        const ids = [];
        if (type === 'image') {
          for (const file of this.files) { const media = await window.__app.uploadImage(file, 'MOMENT_IMAGE'); ids.push(media.mediaId); }
        }
        let videoMediaId = null;
        if (type === 'video' && this.videoFile) {
          this.videoUploadProgress = 0;
          const media = await window.__app.uploadVideo(this.videoFile, 'MOMENT_VIDEO', { onProgress: p => { this.videoUploadProgress = p; } });
          videoMediaId = media.mediaId;
        }
        const body = { clientMomentId: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, content: text || null, title: type === 'article' ? this.title.trim() : null, imageMediaIds: type === 'image' ? ids : [], videoMediaId: type === 'video' ? videoMediaId : null, locationName: this.locationName || null, visibility: 'PUBLIC' };
        const res = await window.__app.api.moments.publishMoment(body);
        if (type === 'video' && this.videoFile) { window.__app.clearVideoUploadResume(this.videoFile); this.videoResumeAvailable = false; }
        window.__app.toast(type === 'image' ? '图片已发布' : type === 'article' ? '文章已发布' : '视频已发布'); window.__app.router.navigate('moment-detail', { id: res.momentId });
      } catch (e) {
        this.error = window.__app.friendlyErrorMessage(e, '发布没有成功，请稍后再试');
        if (this.videoFile) this.videoResumeAvailable = window.__app.hasPendingVideoUpload(this.videoFile);
        if (e.code === 'CONTENT_BLOCKED') window.__app.router.navigate('risk-sensitive');
        else if ((e.code || '').includes('RATE')) window.__app.router.navigate('risk-ratelimit');
        else if ((e.code || '').includes('SANCTION') || (e.code || '').includes('RESTRICTED')) window.__app.router.navigate('risk-banned');
      } finally { this.sending = false; this.uploading = false; }
    }
  }
};
</script>
