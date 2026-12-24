<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">消息操作</span><span style="width:34px"></span></header>
    <div class="page chat-actions-page" style="padding-top:18px"><div class="card"><a class="row-item" :href="'#/report-sheet?targetType=USER&targetId='+encodeURIComponent(id)"><span class="grow"><b>举报该用户</b></span><span class="arrow">›</span></a><button class="row-item" @click="clear"><span class="grow"><b>删除聊天记录</b></span><span class="arrow">›</span></button></div></div><BottomNav active="conversations" />
  </div>
</template>
  <script>
const { navigate } = window.__app.router;
export default { data(){ return { id:window.__app.router.route.params.id||'' }; }, methods:{ back(){ history.back(); }, async clear(){ if(!window.confirm('确定删除聊天记录？')) return; try { await window.__app.api.chat.clearConversation(this.id); await window.__app.chat.removeConversation(this.id); window.__app.toast('已删除聊天记录'); navigate('conversations'); } catch(e){ window.__app.toast(e.message); } } } };
</script>
