<template>
  <div class="screen app-screen app-subpage adult-zone-screen">
    <header class="topbar">
      <button class="back" aria-label="返回" @click="back">‹</button>
      <span class="top-title">成人区</span>
      <span style="width:34px"></span>
    </header>
    <div class="page">
      <div class="eyebrow">ADULTS ONLY · 成人区</div>
      <h1 class="display">今晚，<br>想看点什么？</h1>
      <p class="sub">只向达到所在国家或地区法定成年年龄的用户开放。</p>
      <div class="adult-zone-pass"><span class="adult-zone-dot"></span> 已确认达到法定成年年龄</div>
      <nav class="adult-zone-categories" aria-label="成人区分类">
        <a class="adult-category-card adult-category-movies" href="#/adult-movies">
          <span class="adult-category-code">01 / MOVIES</span>
          <span class="adult-category-glyph">▶</span>
          <h2>电影</h2>
          <p>今晚，看一部电影。</p>
          <span class="adult-category-go">进入影院 ↗</span>
        </a>
        <a class="adult-category-card adult-category-dramas" href="#/adult-dramas">
          <span class="adult-category-code">02 / SHORT DRAMAS</span>
          <span class="adult-category-glyph">▤</span>
          <h2>短剧</h2>
          <p>一集接一集，停不下来。</p>
          <span class="adult-category-go">开始追剧 ↗</span>
        </a>
        <a class="adult-category-card adult-category-photos" href="#/adult-photos">
          <span class="adult-category-code">03 / GALLERY</span>
          <span class="adult-category-glyph">◉</span>
          <h2>美图</h2>
          <p>让眼睛先心动一次。</p>
          <span class="adult-category-go">看看美图 ↗</span>
        </a>
      </nav>
      <div class="alert-card">成人区仅限成年人。如你尚未达到所在国家和地区的法定成年年龄，请立即离开。</div>
      <div class="center adult-zone-back"><a class="link" href="#/discover">返回发现大厅</a></div>
    </div>
    <BottomNav active="discover" />
  </div>
</template>
<script>
export default {
  methods: {
    back() { history.back(); }
  }
};
</script>
