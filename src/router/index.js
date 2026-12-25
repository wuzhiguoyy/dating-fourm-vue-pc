import { loadVue } from '../lib/sfc.js?v=20261225-1';
import { store, toast } from '../store/index.js?v=20261225-1';
import { hasAdultAccess, grantAdultAccess, revokeAdultAccess } from '../lib/adultAccess.js?v=20261225-1';

export const route = Vue.reactive({ name: 'welcome', params: {} });
export const view = Vue.shallowRef(null);
export const routes = {
  'welcome': { file: 'Welcome', public: true },
  'register': { file: 'Register', public: true },
  'register-duplicate': { file: 'RegisterDuplicate', public: true },
  'login': { file: 'Login', public: true },
  'forgot-email': { file: 'ForgotEmail', public: true },
  'forgot-sent': { file: 'ForgotSent', public: true },
  'reset-password': { file: 'ResetPassword', public: true },
  'reset-done': { file: 'ResetDone', public: true },
  'onboarding-profile': { file: 'OnboardingProfile' },
  'onboarding-interests': { file: 'OnboardingInterests' },
  'discover': { file: 'Discover' },
  'adult-zone': { file: 'AdultZone' },
  'adult-movies': { file: 'AdultCategory' },
  'adult-dramas': { file: 'AdultCategory' },
  'adult-photos': { file: 'AdultCategory' },
  'discover-results': { file: 'DiscoverResults' },
  'filter': { file: 'Filter' },
  'profile': { file: 'Profile' },
  'calling': { file: 'Calling' },
  'incoming-call': { file: 'IncomingCall' },
  'in-call': { file: 'InCall' },
  'in-call-relay': { file: 'InCallRelay' },
  'conversations': { file: 'Conversations' },
  'chat-actions': { file: 'ChatActions' },
  'chat': { file: 'Chat' },
  'moments': { file: 'Moments' },
  'moment-detail': { file: 'MomentDetail' },
  'publish': { file: 'Publish' },
  'publish-choose': { file: 'PublishChoose' },
  'report-sheet': { file: 'ReportSheet' },
  'notifications': { file: 'Notifications' },
  'me': { file: 'Me' },
  'privacy': { file: 'Privacy' },
  'account-security': { file: 'AccountSecurity' },
  'blocklist': { file: 'Blocklist' },
  'risk-banned': { file: 'RiskBanned' },
  'risk-ratelimit': { file: 'RiskRateLimit' },
  'risk-sensitive': { file: 'RiskSensitive' }
};
const pageSeo = {
  welcome: ['soulmdo · 同频社交与交友聊天 PC 版 | 发现同频的人', 'soulmdo.com 是同频社交与交友聊天平台。PC 端提供兴趣发现、动态广场、私信聊天、语音通话与隐私安全设置。'],
  login: ['登录 · soulmdo 同频社交与交友聊天', '登录 soulmdo PC 端，用邮箱或 Google 账号继续认识同频的人。'],
  register: ['创建账号 · soulmdo 同频社交与交友聊天', '注册 soulmdo，从共同兴趣开始，发现同频的人。'],
  'forgot-email': ['找回密码 · soulmdo', '输入注册邮箱，找回你的 soulmdo 账号。'],
  'reset-password': ['设置新密码 · soulmdo', '为你的 soulmdo 账号设置新密码。'],
  discover: ['发现同频的人 · soulmdo 社交与交友平台', '从共同兴趣开始，在 soulmdo 发现同频的人，遇见真正聊得来的朋友。'],
  'adult-zone': ['成人区 · soulmdo', '成人区仅向已达到所在国家或地区法定成年年龄的用户开放。'],
  'adult-movies': ['电影 · 成人区 · soulmdo', '成人区电影分类，仅向已达到法定成年年龄的用户开放。'],
  'adult-dramas': ['短剧 · 成人区 · soulmdo', '成人区短剧分类，仅向已达到法定成年年龄的用户开放。'],
  'adult-photos': ['美图 · 成人区 · soulmdo', '成人区美图分类，仅向已达到法定成年年龄的用户开放。'],
  'discover-results': ['同频推荐 · soulmdo 社交与交友平台', '按兴趣、年龄和地区筛选，发现与你同频的人。'],
  moments: ['动态广场 · soulmdo 同频社交与交友聊天', '看看同频的人正在分享什么，用文字和图片记录此刻。'],
  conversations: ['私信聊天 · soulmdo 同频社交与交友聊天', '和同频的人保持联系，继续你们的对话。'],
  notifications: ['通知中心 · soulmdo', '查看 soulmdo 的私信、互动和系统消息。'],
  me: ['我的主页 · soulmdo', '管理你的 soulmdo 资料、动态与隐私设置。'],
  'publish-choose': ['发布动态 · soulmdo', '在 soulmdo 分享图片、文章或视频，记录你的此刻。']
};
function applyPageSeo(name) {
  const fallback = pageSeo.welcome;
  const [title, description] = pageSeo[name] || fallback;
  document.title = title;
  const set = (selector, value) => {
    const element = document.querySelector(selector);
    if (element) element.setAttribute('content', value);
  };
  set('meta[name="description"]', description);
  set('meta[property="og:title"]', title);
  set('meta[property="og:description"]', description);
  set('meta[name="twitter:title"]', title);
  set('meta[name="twitter:description"]', description);
}
function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '') || 'welcome';
  const [name, qs] = raw.split('?');
  return { name, params: Object.fromEntries(new URLSearchParams(qs || '')) };
}
export async function resolve() {
  const { name, params } = parseHash();
  const meta = routes[name] || routes.welcome;
  const currentName = routes[name] ? name : 'welcome';
  if (!meta.public && !store.token) { location.replace('#/welcome'); return; }
  if (store.token && currentName === 'welcome') { location.replace('#/discover'); return; }
  if (['adult-zone', 'adult-movies', 'adult-dramas', 'adult-photos'].includes(currentName) && !hasAdultAccess()) {
    toast('请先确认已达到法定成年年龄');
    navigate('discover');
    return;
  }
  route.name = currentName; route.params = params;
  applyPageSeo(currentName);
  view.value = null;
  try { view.value = await loadVue(meta.file); }
  catch (error) { console.error(error); view.value = { render() { return Vue.h('div', { class: 'empty' }, '页面加载失败，请刷新后重试'); } }; }
}
export function navigate(name, params = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') q.append(k, v);
  const qs = q.toString();
  const hash = '#/' + name + (qs ? '?' + qs : '');
  if (location.hash === hash) resolve(); else location.hash = hash;
}
export function start() {
  window.addEventListener('hashchange', resolve);
  return resolve();
}
export const router = { route, view, routes, navigate, resolve, start, hasAdultAccess, grantAdultAccess, revokeAdultAccess };
