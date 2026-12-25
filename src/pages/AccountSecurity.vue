<template>
  <div class="screen app-screen app-subpage no-nav"><header class="topbar"><button class="back" @click="back">‹</button><span class="top-title">账号与安全</span><span style="width:34px"></span></header>
    <div class="page account-page"><div class="eyebrow">ACCOUNT & SECURITY</div><h1 class="display">账号与安全。</h1><p class="sub">邮箱是你在 soulmdo.com 的唯一凭证。</p><div v-if="loading" class="loading">加载中…</div><div v-else class="account-grid">
      <section class="card"><div class="row-item"><span class="grow"><b>登录邮箱</b><small>{{security.emailMasked}}</small></span><span class="tag">{{security.emailVerified?'已验证':'待验证'}}</span></div><div class="row-item"><span class="grow"><b>最近修改密码</b><small>{{security.passwordChangedAt?util.fmt(security.passwordChangedAt):'尚未修改过密码'}}</small></span></div></section>
      <section class="card"><div class="eyebrow">ACCOUNT STATUS</div><div v-if="!restrictions.restricted" class="small muted" style="padding-top:8px">账号状态正常，没有生效中的受限。</div><div v-for="r in restrictions.items" :key="r.sanctionId" class="alert-card" style="margin-top:10px"><b>{{r.sanctionType}} · {{r.reasonText}}</b><div class="tiny">生效 {{util.fmt(r.startAt)}}<span v-if="r.endAt"> · 至 {{util.fmt(r.endAt)}}</span></div><div class="tiny">范围：{{(r.scopeCodes||[]).join(' / ')}}</div><div v-if="r.appealStatus" class="tiny">申诉状态：{{r.appealStatus}}</div><a v-if="r.appealAllowed && !r.appealId" class="btn btn-danger btn-sm" style="margin-top:7px" :href="'#/risk-banned?sanctionId='+encodeURIComponent(r.sanctionId)">提交申诉</a></div></section>
      <section class="card"><div class="eyebrow">LANGUAGE</div><div class="field" style="margin-top:9px"><label>语言</label><SelectField v-model="localeForm.languageTag" :options="languageOptions" placeholder="选择语言" /></div><button class="btn btn-ghost btn-block btn-sm" :disabled="savingLocale" @click="saveLocale">{{savingLocale?'保存中…':'保存语言'}}</button></section>
      <section class="card"><div class="eyebrow">LOGIN DEVICES · {{devices.total}}</div><div v-for="d in devices.items" :key="d.sessionId" class="row-item"><span class="grow"><b>{{d.deviceName || '未知设备'}} <span v-if="d.current" class="tag">当前设备</span></b><small>{{d.loginLocation || '未知登录地'}} · 登录 {{util.fmt(d.loginAt)}}</small><small v-if="d.lastActiveAt">最后活跃 {{util.fmt(d.lastActiveAt)}}</small></span></div><div v-if="!devices.items.length" class="small muted" style="padding-top:8px">暂无登录设备记录。</div><div v-if="devices.total > devicePageSize" class="between" style="padding-top:10px;gap:8px"><button class="btn btn-ghost btn-sm" type="button" :disabled="devicesLoading || devicePage<=1" @click="loadDevices(devicePage-1)">上一页</button><span class="tiny muted">第 {{devicePage}} / {{deviceTotalPages}} 页</span><button class="btn btn-ghost btn-sm" type="button" :disabled="devicesLoading || devicePage>=deviceTotalPages" @click="loadDevices(devicePage+1)">下一页</button></div></section>
      <section class="card"><div class="eyebrow">ZERO RETENTION</div><p class="small muted" style="line-height:1.8;margin:7px 0 0">不收集手机号、不要求实名；语音/视频通话不录音、不保存、不生成记录。</p></section>
      <section class="card"><div class="eyebrow">SESSION</div><p class="small muted" style="margin:7px 0 12px;line-height:1.8">退出后需要重新登录。</p><button class="btn btn-danger btn-block" type="button" :disabled="loggingOut" @click="logout">{{loggingOut?'正在退出…':'退出登录'}}</button></section>
    </div></div><BottomNav active="me" />
  </div>
</template>
<script>
export default {
  data() { return { loading:true, security:{emailMasked:'',emailVerified:false,passwordChangedAt:null}, restrictions:{restricted:false,items:[]}, devices:{items:[],total:0,pageNo:1,pageSize:3,hasMore:false}, devicePage:1, devicePageSize:3, devicesLoading:false, locale:{contentRuleVersion:'',languageTag:'',timezone:'',formatLocale:''}, localeForm:{languageTag:''}, savingLocale:false, loggingOut:false }; },
  computed: { util(){ return window.__app.util; }, languageOptions(){ return [{value:'zh-CN',label:'简体中文'},{value:'en',label:'English'}]; }, deviceTotalPages(){ return Math.max(1, Math.ceil((this.devices.total || 0) / this.devicePageSize)); } },
  async mounted() {
    try { const [security, devices, restrictions, locale] = await Promise.all([window.__app.api.account.getAccountSecurity(), window.__app.api.account.listLoginDevices({pageNo:1,pageSize:this.devicePageSize}), window.__app.api.account.getAccountRestrictions(), window.__app.api.locale.getLocaleSetting()]); this.security=security; this.devices=devices; this.devicePage=devices.pageNo||1; this.restrictions=restrictions; this.locale=locale; this.localeForm={languageTag:/^zh/i.test(locale.languageTag||'')?'zh-CN':'en'}; }
    catch(e){ window.__app.toast(e.message); } finally { this.loading=false; }
  },
  methods: {
    back(){ history.back(); },
    async loadDevices(page){ if(this.devicesLoading || page<1 || page>this.deviceTotalPages) return; this.devicesLoading=true; try { const devices=await window.__app.api.account.listLoginDevices({pageNo:page,pageSize:this.devicePageSize}); this.devices=devices; this.devicePage=devices.pageNo||page; } catch(e){ window.__app.toast(e.message); } finally { this.devicesLoading=false; } },
    async saveLocale(){ if(!this.localeForm.languageTag){ window.__app.toast('请选择语言'); return; } this.savingLocale=true; try { const res=await window.__app.api.locale.updateLocaleSetting({ languageTag:this.localeForm.languageTag, timezone:this.locale.timezone||'UTC', formatLocale:this.locale.formatLocale||this.localeForm.languageTag }); this.locale={...this.locale,...res}; this.localeForm.languageTag=/^zh/i.test(res.languageTag||'')?'zh-CN':'en'; window.__app.toast('语言已保存'); } catch(e){ window.__app.toast(e.message); } finally { this.savingLocale=false; } },
    async logout(){
      if (this.loggingOut) return;
      if (!window.confirm('确定退出登录吗？')) return;
      this.loggingOut = true;
      try { await window.__app.api.auth.logout(); }
      catch (error) { console.warn('logout request failed', error); }
      finally {
        window.__app.signal?.disconnect();
        window.__app.clearSession();
        this.loggingOut = false;
        window.__app.router.navigate('login');
        window.__app.toast('已退出登录');
        window.location.reload();
      }
    }
  }
};
</script>
