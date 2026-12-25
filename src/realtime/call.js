import { toast, store } from '../store/index.js?v=20261225-1';
import { api } from '../api/index.js?v=20261225-1';
import { signal, on } from './signal.js?v=20261225-1';
import { startIncomingRing, startRingback, stopCallAudio, playConnectedCue } from './audio.js?v=20261225-1';
import { friendlyErrorMessage } from '../utils/errors.js?v=20261225-1';

const CALL_STATES = new Set(['calling', 'ringing', 'connecting', 'active']);
export const callState = Vue.reactive({
  status: 'idle',
  callId: null,
  peerId: null,
  peerName: '',
  muted: false,
  remoteMuted: false,
  connectionState: 'new',
  iceServerCount: 0,
  startedAt: null,
  error: ''
});

let pc = null;
let localStream = null;
let pendingCandidates = [];
let remoteDescriptionSet = false;
let ringTimer = null;
let connectedCuePlayed = false;

function uuid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
}
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
async function waitConnected() {
  if (signal.state.connected) return true;
  signal.connect();
  for (let i = 0; i < 40; i++) { await sleep(100); if (signal.state.connected) return true; }
  return false;
}
function clearRingTimer() { if (ringTimer) clearTimeout(ringTimer); ringTimer = null; }
function cleanup() {
  clearRingTimer();
  stopCallAudio();
  connectedCuePlayed = false;
  pendingCandidates = [];
  remoteDescriptionSet = false;
  if (pc) {
    try { pc.onicecandidate = null; pc.ontrack = null; pc.onconnectionstatechange = null; pc.close(); } catch (_) {}
    pc = null;
  }
  if (localStream) {
    localStream.getTracks().forEach(track => { try { track.stop(); } catch (_) {} });
    localStream = null;
  }
  const audio = document.getElementById('remote-call-audio');
  if (audio) audio.srcObject = null;
}
function finish(message) {
  const peerId = callState.peerId;
  cleanup();
  callState.status = 'idle'; callState.callId = null; callState.peerId = null; callState.peerName = '';
  callState.muted = false; callState.remoteMuted = false; callState.connectionState = 'new'; callState.startedAt = null; callState.error = '';
  if (message) toast(message);
  if (peerId && window.__app?.router) window.__app.router.navigate('chat', { id: String(peerId) });
}
function fail(message) {
  callState.error = friendlyErrorMessage(message, '语音通话未能接通，请稍后重试');
  toast(callState.error);
  finish(null);
}
function setupPeerConnection(config) {
  const iceServers = (config?.iceServers || []).map(server => {
    const entry = { urls: server.urls };
    if (server.username) entry.username = server.username;
    if (server.credential) entry.credential = server.credential;
    return entry;
  });
  // 后端配置尚未加载时，浏览器仍可先用公共 STUN 进行同网/局域网 P2P 测试。
  if (!iceServers.length) {
    iceServers.push({ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] });
  }
  callState.iceServerCount = iceServers.length;
  pc = new RTCPeerConnection({ iceServers });
  pc.onicecandidate = event => {
    if (!event.candidate || !callState.callId) return;
    signal.sendFrame({ type: 'CALL_ICE', callId: callState.callId, data: { candidate: event.candidate.toJSON() } });
  };
  pc.ontrack = event => {
    const audio = document.getElementById('remote-call-audio');
    if (!audio) return;
    audio.srcObject = event.streams[0] || new MediaStream([event.track]);
    audio.play().catch(() => {});
  };
  pc.onconnectionstatechange = () => {
    if (!pc) return;
    callState.connectionState = pc.connectionState;
    if (pc.connectionState === 'connected') {
      clearRingTimer();
      stopCallAudio();
      callState.status = 'active';
      if (!connectedCuePlayed) {
        connectedCuePlayed = true;
        playConnectedCue();
      }
      if (!callState.startedAt) callState.startedAt = Date.now();
    } else if (pc.connectionState === 'failed' && CALL_STATES.has(callState.status)) {
      if (callState.callId) signal.sendFrame({ type: 'CALL_HANGUP', callId: callState.callId });
      fail('语音连接失败，通话已结束');
    }
  };
}
async function prepareMediaAndPeer() {
  if (!window.isSecureContext) {
    throw new Error('请刷新页面后重试');
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    throw new Error('无法使用麦克风，请检查设备或权限设置');
  }
  localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  const config = await api.calls.getIceConfig();
  setupPeerConnection(config);
  localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
}
async function sendOffer() {
  const offer = await pc.createOffer({ offerToReceiveAudio: true });
  await pc.setLocalDescription(offer);
  signal.sendFrame({ type: 'CALL_SDP', callId: callState.callId, data: { description: { type: offer.type, sdp: offer.sdp } } });
}
async function handleOfferAnswer(frame) {
  const description = frame.data?.description;
  if (!description?.sdp || !pc) return;
  try {
    await pc.setRemoteDescription({ type: description.type, sdp: description.sdp });
    remoteDescriptionSet = true;
    await flushCandidates();
    if (description.type === 'offer') {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      signal.sendFrame({ type: 'CALL_SDP', callId: callState.callId, data: { description: { type: answer.type, sdp: answer.sdp } } });
    }
  } catch (e) {
    if (callState.callId) signal.sendFrame({ type: 'CALL_HANGUP', callId: callState.callId });
    fail('语音协商失败，通话已结束');
  }
}
async function flushCandidates() {
  if (!pc || !remoteDescriptionSet) return;
  const queued = pendingCandidates.splice(0);
  for (const candidate of queued) {
    try { await pc.addIceCandidate(candidate); } catch (_) {}
  }
}
async function handleIce(frame) {
  if (!pc || !frame.data || !Object.prototype.hasOwnProperty.call(frame.data, 'candidate')) return;
  const candidate = frame.data.candidate;
  if (!candidate) return;
  if (!remoteDescriptionSet) { pendingCandidates.push(candidate); return; }
  try { await pc.addIceCandidate(candidate); } catch (_) {}
}

export async function startCall(peerId, peerName) {
  if (!peerId) return false;
  if (CALL_STATES.has(callState.status)) { toast('当前已有通话进行中'); return false; }
  if (!(await waitConnected())) { callState.error = '网络开小差了，请稍后重试'; toast(callState.error); return false; }
  cleanup();
  const callId = uuid();
  Object.assign(callState, { status: 'calling', callId, peerId: String(peerId), peerName: peerName || '同频的人', muted: false, remoteMuted: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: '' });
  const sent = signal.sendFrame({
    type: 'CALL_INVITE', requestId: callId, callId, to: String(peerId),
    data: { displayName: store.user?.nickname || 'soulmdo.com 用户', media: 'audio' }
  });
  if (!sent) { finish(null); return false; }
  startRingback();
  ringTimer = setTimeout(() => {
    if (callState.status === 'calling' && callState.callId) {
      signal.sendFrame({ type: 'CALL_CANCEL', callId: callState.callId });
      finish('无人接听');
    }
  }, 30000);
  return true;
}
export async function acceptCall() {
  if (callState.status !== 'ringing') return;
  clearRingTimer();
  stopCallAudio();
  callState.status = 'connecting';
  try {
    await prepareMediaAndPeer();
    if (!signal.sendFrame({ type: 'CALL_ACCEPT', callId: callState.callId })) throw new Error('请稍后重试');
    window.__app.router.navigate('in-call', { id: callState.peerId });
  } catch (e) {
    signal.sendFrame({ type: 'CALL_REJECT', callId: callState.callId });
    fail(e.name === 'NotAllowedError' ? '麦克风权限被拒绝，无法接听' : '暂时无法接听，请稍后重试');
  }
}
export function rejectCall() {
  if (callState.status !== 'ringing') return;
  signal.sendFrame({ type: 'CALL_REJECT', callId: callState.callId });
  finish('已拒绝来电');
}
export function hangup() {
  if (!CALL_STATES.has(callState.status)) return;
  const type = callState.status === 'calling' ? 'CALL_CANCEL' : callState.status === 'ringing' ? 'CALL_REJECT' : 'CALL_HANGUP';
  if (callState.callId) signal.sendFrame({ type, callId: callState.callId });
  finish(type === 'CALL_CANCEL' ? '已取消呼叫' : '通话已结束');
}
export function toggleMute() {
  if (!localStream || !['connecting', 'active'].includes(callState.status)) return;
  callState.muted = !callState.muted;
  localStream.getAudioTracks().forEach(track => { track.enabled = !callState.muted; });
  signal.sendFrame({ type: 'CALL_MUTE', callId: callState.callId, data: { muted: callState.muted } });
}
function handleInvite(frame) {
  if (CALL_STATES.has(callState.status)) return;
  const data = frame.data || {};
  const peerId = String(data.senderId || '');
  if (!frame.callId || !peerId) return;
  cleanup();
  Object.assign(callState, { status: 'ringing', callId: frame.callId, peerId, peerName: data.displayName || '同频的人', muted: false, remoteMuted: false, connectionState: 'new', iceServerCount: 0, startedAt: null, error: '' });
  startIncomingRing();
  ringTimer = setTimeout(() => {
    if (callState.status === 'ringing' && callState.callId === frame.callId) {
      signal.sendFrame({ type: 'CALL_REJECT', callId: frame.callId });
      finish('未接来电，已结束');
    }
  }, 30000);
  window.__app.router.navigate('incoming-call', { id: peerId, callId: frame.callId });
}
async function handleAccept(frame) {
  if (frame.callId !== callState.callId || callState.status !== 'calling') return;
  clearRingTimer();
  stopCallAudio();
  callState.status = 'connecting';
  try {
    await prepareMediaAndPeer();
    await sendOffer();
    window.__app.router.navigate('in-call', { id: callState.peerId });
  } catch (e) {
    signal.sendFrame({ type: 'CALL_HANGUP', callId: callState.callId });
    fail(e.name === 'NotAllowedError' ? '麦克风权限被拒绝，无法通话' : '暂时无法建立通话，请稍后重试');
  }
}
function handleReject(frame) {
  if (frame.callId === callState.callId && callState.status === 'calling') finish('对方已拒绝');
}
function handleCancel(frame) {
  if (frame.callId === callState.callId && callState.status === 'ringing') finish('对方已取消呼叫');
}
function handleHangup(frame) {
  if (frame.callId === callState.callId && ['connecting', 'active'].includes(callState.status)) finish('对方已挂断');
}
function handleUnavailable(frame) {
  // 被叫离线时后端不会建立通话会话，只发 CALL_UNAVAILABLE。
  // 不立即挂断，保持本地回铃，由 30 秒 ringTimer 统一结束为无人接听。
}
function handleBusy(frame) {
  if (frame.callId === callState.callId && callState.status === 'calling') finish('对方正在通话中');
}
function handleSignalError(frame) {
  if (!frame.callId || frame.callId !== callState.callId) return;
  if (CALL_STATES.has(callState.status)) finish(null);
}

on('CALL_INVITE', handleInvite);
on('CALL_ACCEPT', handleAccept);
on('CALL_REJECT', handleReject);
on('CALL_CANCEL', handleCancel);
on('CALL_HANGUP', handleHangup);
on('CALL_UNAVAILABLE', handleUnavailable);
on('CALL_BUSY', handleBusy);
on('CALL_SDP', frame => { if (frame.callId === callState.callId) handleOfferAnswer(frame); });
on('CALL_ICE', frame => { if (frame.callId === callState.callId) handleIce(frame); });
on('CALL_MUTE', frame => { if (frame.callId === callState.callId) callState.remoteMuted = !!(frame.data && frame.data.muted); });
on('ERROR', handleSignalError);
Vue.watch(() => signal.state.connected, connected => {
  if (!connected && CALL_STATES.has(callState.status)) finish('网络开小差了，通话已结束');
});

export const call = { state: callState, start: startCall, accept: acceptCall, reject: rejectCall, hangup, toggleMute };
