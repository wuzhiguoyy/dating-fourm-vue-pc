<template>
  <div class="screen app-screen app-subpage adult-zone-screen adult-category-screen">
    <header class="topbar">
      <button class="back" aria-label="返回成人区" @click="back">‹</button>
      <span class="top-title">{{ category.title }}</span>
      <span style="width:34px"></span>
    </header>
    <div class="page">
      <div class="eyebrow">{{ category.eyebrow }}</div>
      <h1 class="display">{{ category.headline }}</h1>
      <p class="sub">{{ category.lead }}</p>
      <div class="adult-zone-pass"><span class="adult-zone-dot"></span> 已确认达到法定成年年龄</div>
      <div class="card adult-category-placeholder">
        <div class="eyebrow">ADULTS ONLY</div>
        <span class="adult-category-placeholder-glyph">{{ category.glyph }}</span>
        <h2>{{ category.title }}</h2>
        <p>{{ category.empty }}</p>
      </div>
      <a class="btn btn-primary btn-block" href="#/adult-zone">返回成人区</a>
      <div class="center adult-zone-back"><a class="link" href="#/discover">返回发现大厅</a></div>
    </div>
    <BottomNav active="discover" />
  </div>
</template>
<script>
const CATEGORIES = {
  'adult-movies': {
    title: '电影', eyebrow: 'ADULT CINEMA · 电影', glyph: '▶',
    headline: '把今晚，交给一部电影。', lead: '有些故事，适合成年人自己慢慢看。',
    empty: '电影片单正在整理中，很快在这里与你见面。'
  },
  'adult-dramas': {
    title: '短剧', eyebrow: 'SHORT DRAMAS · 短剧', glyph: '▤',
    headline: '下一集，还想再看一点。', lead: '短一点的故事，也让人停不下来。',
    empty: '短剧内容正在准备中，下一集很快上线。'
  },
  'adult-photos': {
    title: '美图', eyebrow: 'GALLERY · 美图', glyph: '◉',
    headline: '好看，是一种直接的表达。', lead: '让眼睛先心动一次。',
    empty: '美图内容正在整理中，很快在这里与你见面。'
  }
};
export default {
  computed: {
    category() { return CATEGORIES[window.__app.router.route.name] || CATEGORIES['adult-movies']; }
  },
  methods: {
    back() { window.__app.router.navigate('adult-zone'); }
  }
};
</script>
