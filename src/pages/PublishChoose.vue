<template>
  <div class="screen publish-screen" :class="pcWide ? 'app-screen' : 'no-nav'">
    <BottomNav v-if="pcWide" active="publish" />
    <header class="pub-head">
      <button type="button" class="pub-close" @click="back">✕</button>
      <span class="pub-title">发布</span>
      <span style="width:64px"></span>
    </header>
    <div class="publish-type-page">
      <div class="eyebrow">WHAT TO SHARE</div>
      <h1 class="publish-type-title">想发布什么？</h1>
      <p class="publish-type-sub">先选一种内容类型，再进入对应的发布页。</p>
      <div class="publish-type-list">
        <a class="publish-type-card image" href="#/publish?type=image">
          <span class="publish-type-icon" aria-hidden="true">▧</span>
          <span class="publish-type-copy">
            <span class="publish-type-en">PHOTO POST</span>
            <strong>图片发布</strong>
            <p>上传最多 9 张照片，配一句话记录此刻。</p>
          </span>
          <span class="publish-type-go" aria-hidden="true">→</span>
        </a>
        <a class="publish-type-card article" href="#/publish?type=article">
          <span class="publish-type-icon" aria-hidden="true">Aa</span>
          <span class="publish-type-copy">
            <span class="publish-type-en">ARTICLE</span>
            <strong>文章发布</strong>
            <p>写下长一点的文字，分享一个故事或想法。</p>
          </span>
          <span class="publish-type-go" aria-hidden="true">→</span>
        </a>
        <a class="publish-type-card video" href="#/publish?type=video">
          <span class="publish-type-icon" aria-hidden="true">▶</span>
          <span class="publish-type-copy">
            <span class="publish-type-en">VIDEO POST</span>
            <strong>视频发布</strong>
            <p>选择 1 个不超过 50MB 的视频，不用再上传图片。</p>
          </span>
          <span class="publish-type-go" aria-hidden="true">→</span>
        </a>
      </div>
      <p class="publish-type-note">选好后，在发布页还可以返回这里更换类型。</p>
    </div>
  </div>
</template>
<script>
export default {
  data() { return { pcWide: window.matchMedia('(min-width: 1061px)').matches }; },
  mounted() {
    this.pcMedia = window.matchMedia('(min-width: 1061px)');
    this.onPcMediaChange = () => { this.pcWide = this.pcMedia.matches; };
    this.pcMedia.addEventListener('change', this.onPcMediaChange);
  },
  beforeUnmount() { this.pcMedia.removeEventListener('change', this.onPcMediaChange); },
  methods: { back() { history.back(); } }
};
</script>
