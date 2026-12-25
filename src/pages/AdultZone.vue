<template>
  <div class="screen app-screen app-subpage adult-zone-screen">
    <header class="topbar">
      <button class="back" aria-label="返回" @click="back">‹</button>
      <span class="top-title">成人区</span>
      <span style="width:34px"></span>
    </header>
    <div class="page">
      <div class="eyebrow">ADULTS ONLY · 成人区</div>
      <h1 class="display">成年人之间，<br>把话说清楚。</h1>
      <p class="sub">只向达到所在国家或地区法定成年年龄的用户开放。</p>
      <div class="adult-zone-pass"><span class="adult-zone-dot"></span> 已确认达到法定成年年龄</div>
      <div class="card adult-zone-intro">
        <div class="eyebrow">ADULT ZONE</div>
        <h2>坦诚一点，也安全一点。</h2>
        <p>这里是成年人的交流空间。任何靠近，都以清楚、自愿、尊重边界为前提。</p>
      </div>
      <div class="adult-zone-rules">
        <div class="adult-zone-rule"><b>先问，再靠近</b><span>只有明确、自愿的同意，才继续。</span></div>
        <div class="adult-zone-rule"><b>尊重边界</b><span>不施压、不骚扰，不越过对方的底线。</span></div>
        <div class="adult-zone-rule"><b>保护隐私</b><span>不要轻易公开住址、证件或财务信息。</span></div>
      </div>
      <div class="alert-card">成人区仅限成年人。如你尚未达到所在国家和地区的法定成年年龄，请立即离开。</div>
      <a class="btn btn-primary btn-block" href="#/discover-results">去看看同频的人</a>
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
