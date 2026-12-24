<template>
  <nav class="bottom-nav">
    <a href="#/discover" :class="{active:active==='discover'}"><i>◎</i>发现</a>
    <a href="#/moments" :class="{active:active==='moments'}"><i>✦</i>动态</a>
    <a href="#/publish-choose" class="nav-publish" :class="{active:active==='publish' || active==='publish-choose'}"><i>＋</i>发布</a>
    <a href="#/conversations" :class="{active:active==='conversations'}"><i>◌</i>聊天</a>
    <a href="#/me" :class="{active:active==='me'}"><i>○</i>我</a>
  </nav>
</template>
<script>
export default {
  props: { active: { type: String, default: '' } },
  computed: { store() { return window.__app.store; } }
};
</script>
