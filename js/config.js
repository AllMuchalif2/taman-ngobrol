// Shared map geometry, palette, limits, and pure helpers.


const $ = id => document.getElementById(id);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clampInt = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) ? clamp(Math.trunc(n), lo, hi) : lo; };
const clean = (text, max) => String(text ?? '').replace(/\s+/g, ' ').slice(0, max).trim();

const WORLD = {w: 960, h: 640};
const MAX_PLAYERS = 8;
const CHAT_MAX = 100;
const NAME_MAX = 12;
const MOVE_INTERVAL = 90;
const CHAT_MIN_GAP = 700;
const TYPING_MIN_GAP = 500;
const SPEED = 96;
const FOOT = {hw: 6, hh: 4};
const DIRS = ['down', 'up', 'left', 'right'];
const EMOTES = ['jump', 'heart', 'sleep', 'sit'];
const STORAGE_KEY = 'taman-ngobrol-v1';
const PEER_PREFIX = 'tmn-';

// STUN only: helps peers find each other's public address. Traffic stays peer-to-peer.
const ICE_SERVERS = [
  {urls: 'stun:stun.l.google.com:19302'},
  {urls: 'stun:stun1.l.google.com:19302'},
  {urls: 'stun:stun.cloudflare.com:3478'},
  {urls: 'stun:stun.nextcloud.com:3478'}
];

const COLORS = {
  grass: '#78ad58', grassDark: '#67984b', grassLight: '#86bd64',
  path: '#d8be8d', pathDark: '#c2a878', water: '#4f9fc9', waterRim: '#cfc6b0', ripple: '#8ad0eb',
  wood: '#8a5a32', woodDark: '#643e22', cream: '#f7f0e1', ink: '#2b211b', cta: '#f2be54'
};
const CAT_COLORS = [
  {name: 'Oren', base: '#e39042', light: '#f6d2a4', back: '#c5722b', out: '#5e2e10', stripe: '#b85c1e', nose: '#e88b97'},
  {name: 'Krem', base: '#ead6b7', light: '#fbf4e7', back: '#cbb390', out: '#6b5338', stripe: '#c5a274', nose: '#e89ba6'},
  {name: 'Abu', base: '#8d96a0', light: '#cfd5dc', back: '#6d7680', out: '#2f353d', stripe: '#58616b', nose: '#d98a98'},
  {name: 'Gelap', base: '#3b3942', light: '#5c5866', back: '#28262e', out: '#15131a', stripe: '#222029', nose: '#c97b87'}
];

const PATHS = [
  [0, 312, 960, 32], [464, 0, 32, 640], [220, 148, 244, 32],
  [464, 140, 300, 32], [464, 500, 300, 32]
];
const POND = {x: 90, y: 80, w: 230, h: 160};
const BRIDGE = {x: 98, y: 148, w: 214, h: 32};
const PLAZA = {x: 480, y: 328, r: 132};
const CAMPFIRE = {x: 760, y: 160};
const PICNIC = {x: 680, y: 490, w: 160, h: 96};
const FOUNTAIN = {x: 444, y: 294, w: 72, h: 62};

const TREES = [
  [24, 24], [118, 18], [350, 28], [548, 34], [688, 60], [846, 34],
  [902, 214], [876, 388], [622, 246], [60, 246], [264, 404], [810, 404],
  [36, 478], [122, 566], [250, 566], [382, 566], [600, 580], [870, 570]
];
const BENCHES = [
  [170, 282, 56, 16], [356, 236, 56, 16], [556, 404, 56, 16],
  [690, 202, 56, 16], [860, 540, 56, 16]
];
const SOLIDS = [
  {x: FOUNTAIN.x + 4, y: FOUNTAIN.y + 4, w: FOUNTAIN.w - 8, h: FOUNTAIN.h - 8},
  {x: 98, y: 88, w: 214, h: 60},
  {x: 98, y: 180, w: 214, h: 52},
  {x: 742, y: 146, w: 36, h: 28},
  {x: 726, y: 516, w: 68, h: 26},
  ...BENCHES.map(([x, y, w, h]) => ({x, y, w, h})),
  ...TREES.map(([x, y]) => ({x: x + 8, y: y + 38, w: 26, h: 14}))
];


function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function free(x, y) {
  if (x < 16 || y < 24 || x > WORLD.w - 16 || y > WORLD.h - 8) return false;
  const l = x - FOOT.hw, r = x + FOOT.hw, t = y - FOOT.hh, b = y + FOOT.hh;
  for (const s of SOLIDS) {
    if (r > s.x && l < s.x + s.w && b > s.y && t < s.y + s.h) return false;
  }
  return true;
}



export {
  $, clamp, clampInt, clean, hash2, free,
  WORLD, MAX_PLAYERS, CHAT_MAX, NAME_MAX, MOVE_INTERVAL, CHAT_MIN_GAP, TYPING_MIN_GAP,
  SPEED, FOOT, DIRS, EMOTES, STORAGE_KEY, PEER_PREFIX, ICE_SERVERS, COLORS, CAT_COLORS,
  PATHS, POND, BRIDGE, PLAZA, CAMPFIRE, PICNIC, FOUNTAIN, TREES, BENCHES, SOLIDS
};
