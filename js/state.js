// Shared mutable app state, saved preferences, and canvas contexts.
import { $, CAT_COLORS, STORAGE_KEY, NAME_MAX, clampInt, clean } from './config.js';

export const look = { color: 0, pattern: 0, acc: 0 };
export const saved = (() => {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; } catch (e) { return {}; }
})();
Object.assign(look, {
  color: clampInt(saved.look?.color, 0, CAT_COLORS.length - 1),
  pattern: clampInt(saved.look?.pattern, 0, 3),
  acc: clampInt(saved.look?.acc, 0, 4)
});

export const narrowQuery = window.matchMedia('(max-width: 760px)');

export const state = {
  peer: null,
  hostConn: null,
  conns: {},
  isHost: false,
  me: null,
  roomCode: '',
  joined: false,
  joining: false,
  locked: false,
  players: {},
  muted: new Set(),
  panel: '',
  stick: { x: 0, y: 0, active: false, pointerId: null },
  unread: 0,
  mapVisible: !narrowQuery.matches && saved.mapVisible !== false,
  joinTimer: 0,
  lastMoveSent: 0,
  lastSentState: '',
  lastTypingSent: 0,
  typingStopTimer: 0,
  typingActive: false,
  keys: {},
  goal: null,
  camera: { x: 480, y: 328 },
  particles: [],
  zoom: 2,
  viewW: 0,
  viewH: 0,
  lastFrame: 0,
  session: 0
};

export const S = state;
export const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const stage = $('stage');
export const ctx = stage.getContext('2d');
export const minimap = $('minimap');
export const mmCtx = minimap.getContext('2d');
export const previewCanvas = $('preview');
export const previewCtx = previewCanvas.getContext('2d');

export function savePrefs() {
  if (!narrowQuery.matches) saved.mapVisible = state.mapVisible;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      name: clean($('name').value, NAME_MAX), look: { ...look }, mapVisible: saved.mapVisible !== false
    }));
  } catch (e) {}
}

export function inviteUrl() {
  return location.protocol.startsWith('http')
    ? location.href.split('#')[0] + '#' + state.roomCode
    : state.roomCode;
}
