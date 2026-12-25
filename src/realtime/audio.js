/**
 * soulmdo.com v1.5 的四个客户端提示音。
 *
 * 提示音以压缩后的内嵌 MP3 播放，不依赖额外的服务器路由。
 * 音频只作为功能提示；不录音、不上传，不进入通话或消息元数据。
 */
import incoming from './audio-data/incoming.js?v=20261225-1';
import ringback from './audio-data/ringback.js?v=20261225-1';
import connected from './audio-data/connected.js?v=20261225-1';
import message from './audio-data/message.js?v=20261225-1';

const FILES = {
  incoming: 'data:audio/mpeg;base64,' + incoming,
  ringback: 'data:audio/mpeg;base64,' + ringback,
  connected: 'data:audio/mpeg;base64,' + connected,
  message: 'data:audio/mpeg;base64,' + message
};
const KEYS = Object.keys(FILES);
const players = {};
let currentLoopKey = '';
let currentLoopVolume = 0.5;
let lastMessageAt = 0;
let unlocked = false;
let unlocking = false;
let pendingOneShot = null;

function player(key, loop, volume) {
  if (!players[key]) {
    players[key] = new Audio(FILES[key]);
    players[key].preload = 'auto';
  }
  const audio = players[key];
  audio.loop = loop;
  audio.volume = volume;
  return audio;
}

function stopLoop() {
  if (currentLoopKey && players[currentLoopKey]) {
    try { players[currentLoopKey].pause(); players[currentLoopKey].currentTime = 0; } catch (_) {}
  }
  currentLoopKey = '';
}

function markUnlocked() {
  if (unlocked) return;
  unlocked = true;
  for (const name of GESTURE_EVENTS) document.removeEventListener(name, unlockAudio, true);
}

function startLoop(key, volume) {
  if (document.hidden) return;
  stopLoop();
  const audio = player(key, true, volume);
  try { audio.currentTime = 0; } catch (_) {}
  currentLoopKey = key;
  currentLoopVolume = volume;
  try {
    const result = audio.play();
    if (result && typeof result.then === 'function') result.then(markUnlocked, () => {});
  } catch (_) { /* 等待首次触摸解锁后重试 */ }
}

function oneShot(key, volume) {
  if (document.hidden) return;
  const audio = player(key, false, volume);
  try { audio.pause(); audio.currentTime = 0; } catch (_) {}
  try {
    const result = audio.play();
    if (result && typeof result.then === 'function') {
      result.then(markUnlocked, () => {
        if (!unlocked) pendingOneShot = { key, volume, at: Date.now() };
      });
    } else {
      markUnlocked();
    }
  } catch (_) {
    if (!unlocked) pendingOneShot = { key, volume, at: Date.now() };
  }
}

// iOS/Safari 不允许 WebSocket 消息直接触发第一次播音。
// 在用户第一次触摸/点击/按键时，把每个音频元素静音播放一下再暂停，
// 之后的提示音就可以正常自动播放。
function prime(key) {
  return new Promise(resolve => {
    const audio = player(key, false, 0.01);
    audio.muted = true;
    let settled = false;
    const done = ok => {
      if (settled) return;
      settled = true;
      try { audio.pause(); audio.currentTime = 0; } catch (_) {}
      audio.muted = false;
      resolve(ok);
    };
    try {
      const result = audio.play();
      if (result && typeof result.then === 'function') result.then(() => done(true), () => done(false));
      else done(true);
    } catch (_) { done(false); }
  });
}

function resumeAfterUnlock() {
  if (currentLoopKey && !document.hidden) {
    const audio = player(currentLoopKey, true, currentLoopVolume);
    try { audio.currentTime = 0; const result = audio.play(); if (result && result.catch) result.catch(() => {}); } catch (_) {}
  }
  const pending = pendingOneShot;
  pendingOneShot = null;
  if (pending && Date.now() - pending.at < 3000) oneShot(pending.key, pending.volume);
}

function unlockAudio() {
  if (unlocked || unlocking) return;
  unlocking = true;
  Promise.all(KEYS.map(prime)).then(results => {
    unlocking = false;
    if (results.some(Boolean)) {
      markUnlocked();
      resumeAfterUnlock();
    }
  });
}

function bindUnlock() {
  for (const name of GESTURE_EVENTS) {
    document.addEventListener(name, unlockAudio, { capture: true, passive: true });
  }
}
const GESTURE_EVENTS = ['pointerdown', 'touchstart', 'keydown'];

export function startIncomingRing() { startLoop('incoming', 0.7); }
export function startRingback() { startLoop('ringback', 0.45); }
export function stopCallAudio() { stopLoop(); }
export function playConnectedCue() { oneShot('connected', 0.65); }

export function playMessageReceived() {
  const state = window.__app?.call?.state?.status;
  if (state && state !== 'idle') return; // 通话进行中抑制私信提示音
  const now = Date.now();
  if (now - lastMessageAt < 1500) return; // 同一批 / 1.5 秒内多条合并
  lastMessageAt = now;
  oneShot('message', 0.55);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pendingOneShot = null; stopLoop(); }
});
bindUnlock();
