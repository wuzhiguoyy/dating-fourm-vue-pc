import { loadVue } from '../lib/sfc.js';
import { store } from '../store/index.js';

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
// English-first titles and descriptions for browser tabs, sharing and search snippets.
const pageSeo = {
  welcome: ['soulmdo PC — Open-Source Social & Dating App | Interest-Based Friendship', 'soulmdo PC is an open-source desktop frontend for an interest-based dating and friendship app. Discover people on your wavelength, share moments, chat privately and make WebRTC voice calls.'],
  login: ['Log in · soulmdo PC', 'Log in to soulmdo PC with email or a Google account and keep meeting people on your wavelength.'],
  register: ['Create account · soulmdo PC', 'Join soulmdo and start with a shared interest. Meet people on your wavelength through moments, private chat and voice calls.'],
  'register-duplicate': ['Email already registered · soulmdo PC', 'This email already has a soulmdo account. Log in or reset the password to continue.'],
  'forgot-email': ['Reset password · soulmdo PC', 'Enter the email you registered with to recover access to your soulmdo account.'],
  'forgot-sent': ['Check your email · soulmdo PC', 'Your password reset email is on its way. Follow the link to choose a new password.'],
  'reset-password': ['Set a new password · soulmdo PC', 'Choose a new password for your soulmdo account.'],
  'reset-done': ['Password updated · soulmdo PC', 'Your password has been updated. Log in again to continue.'],
  'onboarding-profile': ['Complete your profile · soulmdo PC', 'Add your name, age, region and photo so people on your wavelength can get to know you.'],
  'onboarding-interests': ['Choose your interests · soulmdo PC', 'Pick the interests you love and help soulmdo recommend people who share your wavelength.'],
  discover: ['Discover people on your wavelength · soulmdo PC', 'Start from a shared interest on soulmdo PC and discover interest-based dating and friendship recommendations.'],
  'discover-results': ['Recommended people · soulmdo PC', 'Filter by interest, age and region to discover people on your wavelength.'],
  filter: ['Filter people · soulmdo PC', 'Choose interests, age and region to find better matches on soulmdo PC.'],
  profile: ['Profile · soulmdo PC', 'View a soulmdo profile, shared interests, moments and the option to start a conversation.'],
  calling: ['Calling · soulmdo PC', 'Calling someone on soulmdo PC through a secure WebRTC voice connection.'],
  'incoming-call': ['Incoming voice call · soulmdo PC', 'Someone is calling you on soulmdo PC. Answer or decline the voice call.'],
  'in-call': ['Voice call · soulmdo PC', 'A live one-to-one voice call on soulmdo PC. Calls are not recorded or stored.'],
  'in-call-relay': ['Voice call · soulmdo PC', 'A live one-to-one voice call on soulmdo PC. Calls are not recorded or stored.'],
  conversations: ['Private messages · soulmdo PC', 'Continue a private conversation on soulmdo PC with someone on your wavelength.'],
  'chat-actions': ['Conversation options · soulmdo PC', 'Manage this soulmdo conversation, report issues or block the other person.'],
  chat: ['Private chat · soulmdo PC', 'Send private messages, photos and emoji, retry failed messages or start a voice call on soulmdo PC.'],
  moments: ['Moments feed · soulmdo PC', 'See what people on your wavelength are sharing. Read posts, photos, videos and community moments.'],
  'moment-detail': ['Post details · soulmdo PC', 'Read a moment, view its comments and like or share it with the community.'],
  publish: ['Create a post · soulmdo PC', 'Share a photo, article or video with people on your wavelength.'],
  'publish-choose': ['New post · soulmdo PC', 'Share a photo, article or video on soulmdo PC and record a moment of your day.'],
  'report-sheet': ['Report · soulmdo PC', 'Report a problem on soulmdo PC and help keep the community safe.'],
  notifications: ['Notifications · soulmdo PC', 'See private messages, likes, comments and system notifications from soulmdo.'],
  me: ['My profile · soulmdo PC', 'Manage your soulmdo profile, posts, interests and account settings.'],
  privacy: ['Privacy settings · soulmdo PC', 'Choose who can find you and contact you on soulmdo PC.'],
  'account-security': ['Account security · soulmdo PC', 'Manage your email, password, login devices and restricted-account information.'],
  blocklist: ['Blocked accounts · soulmdo PC', 'People you block on soulmdo PC cannot find you, message you or start a call with you.'],
  'risk-banned': ['Account restricted · soulmdo PC', 'This soulmdo account has been restricted. Review the reason and appeal if you believe this is a mistake.'],
  'risk-ratelimit': ['Too many requests · soulmdo PC', 'Soulmdo PC is receiving requests too quickly. Wait a moment and try again.'],
  'risk-sensitive': ['Content unavailable · soulmdo PC', 'This content is not available on soulmdo PC.']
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
export const router = { route, view, routes, navigate, resolve, start };
