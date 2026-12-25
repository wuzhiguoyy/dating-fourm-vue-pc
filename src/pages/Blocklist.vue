<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">拉黑列表</span><span style="width:34px"></span></header>
    <div class="page blocklist-page"><div class="eyebrow">BOUNDARIES</div><h1 class="display">拉黑列表。</h1><p class="sub">被你拉黑的人不会出现在发现页，也不能联系你。解除后双方可以重新看到彼此。</p><div v-if="error" class="form-error">{{error}}</div><div v-if="loading" class="loading">加载中…</div><div v-else-if="!items.length" class="empty"><strong>暂时没有拉黑的用户</strong>你的边界由你决定。</div>
      <div v-for="b in items" :key="b.userId" class="card row"><img class="avatar" :src="b.avatarUrl || util.photo(b.userId)" alt=""><div class="grow"><b>{{b.nickname}}</b><div class="tiny muted">拉黑于 {{util.fmt(b.blockedAt)}}</div></div><button class="btn btn-ghost btn-sm" :disabled="busy===b.userId" @click="unblock(b)">{{busy===b.userId?'处理中…':'解除'}}</button></div>
      <div v-if="total>items.length" class="center"><button class="btn btn-ghost btn-sm" @click="load(pageNo+1)">加载更多</button></div></div><BottomNav active="me" />
  </div>
</template>
<script>
export default {
  data() { return { items:[], total:0, pageNo:1, loading:true, error:'', busy:null }; },
  computed: { util(){ return window.__app.util; } },
  async mounted(){ await this.load(1); },
  methods: {
    back(){ history.back(); },
    async load(pageNo){ try { const page=await window.__app.api.blocks.listBlocks({pageNo,pageSize:20}); if(pageNo===1) this.items=page.items||[]; else this.items.push(...(page.items||[])); this.total=page.total??this.items.length; this.pageNo=pageNo; } catch(e){ this.error = window.__app.friendlyErrorMessage(e); } finally { this.loading=false; } },
    async unblock(b){ this.busy=b.userId; try { await window.__app.api.blocks.unblockUser(b.userId); this.items=this.items.filter(x=>x.userId!==b.userId); this.total-=1; window.__app.toast('已解除拉黑'); } catch(e){ window.__app.toast(e.message); } finally { this.busy=null; } }
  }
};
</script>
