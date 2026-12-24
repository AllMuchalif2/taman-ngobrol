// Pre-rendered park tiles, pixel cat sprites, bubbles, minimap, and preview.
import {
  $, clamp, hash2, WORLD, COLORS, CAT_COLORS,
  PATHS, POND, BRIDGE, PLAZA, CAMPFIRE, PICNIC, FOUNTAIN, TREES, BENCHES
} from './config.js';
import { S, look, reduceMotion, stage, ctx, minimap, mmCtx, previewCanvas, previewCtx } from './state.js';


function rect(g, color, x, y, w, h) {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function slab(g, color, x, y, w, h, steps) {
  g.fillStyle = color;
  for (let i = 0; i < steps; i++) g.fillRect(x + i, y + i, w - i * 2, h - i * 2);
}

function pixelPanel(g, x, y, w, h, fill, border) {
  g.fillStyle = border;
  g.fillRect(x + 2, y, w - 4, h);
  g.fillRect(x, y + 2, w, h - 4);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = fill;
  g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillRect(x + 3, y + 1, w - 6, h - 2);
}

function blinkAt(seed, now) {
  if (reduceMotion) return false;
  const cycle = 4300;
  const n = Math.floor(now / cycle);
  const start = hash2(seed, n) * (cycle - 280);
  const t = now - n * cycle;
  const dur = hash2(seed + 11, n) > 0.65 ? 180 : 110;
  return t >= start && t < start + dur;
}

function drawCat(g, fx, fy, lookSpec, dir, st) {
  // 32x32 grid following pixel-cat.html, anchored at the feet.
  const pal = CAT_COLORS[lookSpec.color] || CAT_COLORS[0];
  const pattern = (((lookSpec.pattern | 0) % 4) + 4) % 4;
  const acc = (((lookSpec.acc | 0) % 5) + 5) % 5;
  const flip = dir === 'left';
  const ax = Math.round(fx);
  const groundTop = Math.round(fy) - 29;
  const sit = !!st.sit;
  const hop = sit || reduceMotion ? 0 : clamp(Math.round(st.hop || 0), 0, 6);
  const top = groundTop - hop;
  const left = ax - 16;
  const t = st.t || 0;
  const moving = !!st.moving && !sit;
  const step = moving && !reduceMotion ? (((st.walk | 0) % 4) + 4) % 4 : 0;
  const bob = reduceMotion ? 0 : moving ? (step === 1 || step === 3 ? 1 : 0) : sit ? 0 : Math.sin(t / 700) > 0.35 ? 1 : 0;
  const sitY = sit ? 3 : 0;
  const by = bob + sitY;
  const blink = !!st.blink;
  const lOff1 = moving && !reduceMotion ? [0, 2, 0, -2][step] : 0;
  const lOff2 = moving && !reduceMotion ? [0, -2, 0, 2][step] : 0;
  const wag = reduceMotion ? 0 : Math.round(Math.sin(t / (moving ? 160 : 380)));

  const px = (col, x, y, w = 1, h = 1) => {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    g.fillStyle = col;
    g.fillRect(flip ? ax + 16 - x - w : left + x, top + y, w, h);
  };

  // 1. Shadow stays on the ground while the cat hops.
  px('rgba(30,24,18,0.28)', 7, 26 + hop, 18, 2);
  px('rgba(30,24,18,0.28)', 9, 25 + hop, 14, 4);

  // 2. Tail
  const tx = 5, ty = 17 + by;
  px(pal.out, tx + 2, ty + 1, 3, 2);
  px(pal.out, tx + 1, ty - 1, 2, 3);
  px(pal.out, tx + wag, ty - 4, 2, 4);
  px(pal.out, tx + 1 + wag, ty - 6, 2, 3);
  px(pal.base, tx + 2, ty + 1, 2, 1);
  px(pal.base, tx + 1, ty - 1, 1, 2);
  px(pattern === 2 ? '#4a3a35' : pal.base, tx + 1 + wag, ty - 4, 1, 3);
  px(pattern === 3 ? pal.light : pattern === 2 ? '#e39042' : pal.base, tx + 1 + wag, ty - 5, 1, 1);

  // 3. Far legs
  if (!sit) {
    px(pal.out, 9 + lOff2, 22 + bob, 4, 5);
    px(pal.back, 10 + lOff2, 22 + bob, 2, 3);
    px(pattern === 3 ? pal.light : pal.back, 10 + lOff2, 25 + bob, 2, 1);
    px(pal.out, 17 + lOff1, 22 + bob, 4, 5);
    px(pal.back, 18 + lOff1, 22 + bob, 2, 3);
    px(pattern === 3 ? pal.light : pal.back, 18 + lOff1, 25 + bob, 2, 1);
  }

  // 4. Body
  const bodyY = 16 + by;
  px(pal.out, 8, bodyY + 1, 14, 6);
  px(pal.out, 9, bodyY, 12, 8);
  px(pal.base, 9, bodyY + 1, 12, 6);
  px(pal.light, 11, bodyY + 5, 8, 2);
  if (pattern === 1) {
    px(pal.stripe, 11, bodyY + 1, 1, 3);
    px(pal.stripe, 14, bodyY + 1, 1, 3);
    px(pal.stripe, 17, bodyY + 1, 1, 2);
  } else if (pattern === 2) {
    px('#e39042', 10, bodyY + 1, 4, 3);
    px('#4a3a35', 16, bodyY + 1, 4, 3);
  } else if (pattern === 3) {
    px(pal.light, 17, bodyY + 2, 4, 4);
  }

  // 5. Near legs, or tucked loaf paws
  if (!sit) {
    px(pal.out, 8 + lOff1, 21 + bob, 4, 6);
    px(pal.base, 9 + lOff1, 21 + bob, 2, 4);
    px(pal.light, 9 + lOff1, 25 + bob, 2, 1);
    px(pal.out, 16 + lOff2, 21 + bob, 4, 6);
    px(pal.base, 17 + lOff2, 21 + bob, 2, 4);
    px(pal.light, 17 + lOff2, 25 + bob, 2, 1);
  } else {
    px(pal.out, 15, 22 + sitY, 4, 2);
    px(pal.light, 16, 22 + sitY, 2, 1);
  }

  // 6. Head
  const hx = 14, hy = 7 + by;
  px(pal.out, hx + 1, hy, 10, 11);
  px(pal.out, hx, hy + 2, 12, 7);
  px(pal.out, hx + 2, hy - 1, 8, 12);
  px(pal.base, hx + 1, hy + 1, 10, 9);
  px(pal.base, hx + 2, hy, 8, 10);
  if (pattern === 1) {
    px(pal.stripe, hx + 5, hy + 1, 2, 2);
    px(pal.stripe, hx + 3, hy + 1, 1, 1);
    px(pal.stripe, hx + 8, hy + 1, 1, 1);
  } else if (pattern === 2) {
    px('#4a3a35', hx + 1, hy + 1, 4, 4);
    px('#e39042', hx + 7, hy + 1, 4, 3);
  } else if (pattern === 3) {
    px(pal.light, hx + 5, hy + 6, 6, 4);
  }

  // 7. Ears
  px(pal.out, hx + 8, hy - 3, 3, 4);
  px(pal.out, hx + 9, hy - 4, 1, 1);
  px(pal.back, hx + 9, hy - 2, 1, 2);
  px(pal.out, hx + 1, hy - 3, 4, 4);
  px(pal.out, hx + 2, hy - 4, 2, 1);
  px(pal.base, hx + 2, hy - 2, 2, 2);
  px('#f0b6c0', hx + 2, hy - 1, 1, 1);

  // 8. Face
  if (blink) {
    px(pal.out, hx + 4, hy + 5, 2, 1);
    px(pal.out, hx + 8, hy + 5, 2, 1);
  } else {
    px('#221814', hx + 4, hy + 4, 2, 3);
    px('#ffffff', hx + 4, hy + 4, 1, 1);
    px('#221814', hx + 8, hy + 4, 2, 3);
    px('#ffffff', hx + 8, hy + 4, 1, 1);
  }
  px(pal.nose, hx + 7, hy + 7, 1, 1);

  // 9. Accessories: hats and face coverings fitted to the 32x32 head
  const c = (col, dx, dy, w = 1, h = 1) => px(col, hx + dx, hy + dy, w, h);
  if (acc === 1) {
    // Topi jerami: crown sits above the brow, brim rests across the ear bases
    c('#f6db8c', 4, -6, 4, 1);
    c('#f0d27d', 3, -5, 6, 1);
    c('#e6c36a', 2, -4, 8, 1);
    c('#f6db8c', 4, -4, 3, 1);
    c('#d4aa4e', 8, -4, 2, 1);
    c('#e6c36a', 2, -3, 8, 1);
    c('#b98d3f', 4, -3, 1, 1);
    c('#b98d3f', 7, -3, 1, 1);
    c('#c8543f', 2, -2, 8, 1);
    c('#e07a63', 4, -2, 3, 1);
    c('#a53f2e', 8, -2, 2, 1);
    c('#e6c36a', -1, -1, 14, 1);
    c('#f6db8c', 1, -1, 5, 1);
    c('#b98d3f', 10, -1, 3, 1);
    c('#b98d3f', 0, 0, 12, 1);
    c('#d4aa4e', 2, 0, 5, 1);
    c('#8a642f', 9, 0, 3, 1);
  } else if (acc === 2) {
    // Traffic cone: tapered orange cone, reflective white band, rubber base
    c('#ffa14d', 5, -7, 2, 1);
    c('#ef7f32', 4, -6, 4, 1);
    c('#ffa14d', 4, -6, 1, 1);
    c('#c85d1f', 7, -6, 1, 1);
    c('#ef7f32', 4, -5, 4, 1);
    c('#ffa14d', 4, -5, 1, 1);
    c('#c85d1f', 7, -5, 1, 1);
    c('#ef7f32', 3, -4, 6, 1);
    c('#ffa14d', 3, -4, 1, 1);
    c('#c85d1f', 8, -4, 1, 1);
    c('#f7f0e1', 3, -3, 6, 1);
    c('#fffaf0', 4, -3, 2, 1);
    c('#d8cfb8', 8, -3, 1, 1);
    c('#f7f0e1', 2, -2, 8, 1);
    c('#fffaf0', 3, -2, 2, 1);
    c('#d8cfb8', 8, -2, 2, 1);
    c('#ef7f32', 1, -1, 10, 1);
    c('#ffa14d', 2, -1, 3, 1);
    c('#c85d1f', 8, -1, 3, 1);
    c('#33261f', 0, 0, 12, 1);
    c('#5a4132', 1, 0, 4, 1);
    c('#1f1815', 9, 0, 3, 1);
  } else if (acc === 3) {
    // Kacamata hitam: dark lenses over both eyes with top bar and side arms
    c('#2b232e', 1, 3, 11, 1);
    c('#4a4050', 2, 3, 2, 1);
    c('#4a4050', 8, 3, 1, 1);
    c('#2b232e', 1, 4, 1, 3);
    c('#2b232e', 2, 4, 1, 3);
    c('#1a181f', 3, 4, 3, 3);
    c('#2b232e', 6, 4, 2, 3);
    c('#1a181f', 8, 4, 3, 3);
    c('#2b232e', 11, 4, 1, 3);
    c('#4f4860', 3, 4, 1, 1);
    c('#383342', 4, 5, 1, 1);
    c('#4f4860', 8, 4, 1, 1);
    c('#383342', 9, 5, 1, 1);
  } else if (acc === 4) {
    // Masker: pleated face mask over nose and mouth with ear loops
    c('#6b8196', 1, 5, 1, 2);
    c('#8ea5b8', 1, 5, 1, 1);
    c('#6b8196', 2, 6, 1, 2);
    c('#6b8196', 10, 6, 1, 2);
    c('#6b8196', 11, 5, 1, 2);
    c('#8ea5b8', 11, 5, 1, 1);
    c('#9fb6c8', 3, 7, 8, 1);
    c('#c9d6e1', 4, 7, 3, 1);
    c('#e8f0f6', 2, 8, 9, 1);
    c('#fffaf0', 3, 8, 3, 1);
    c('#a9bfd1', 2, 9, 9, 1);
    c('#d7e3ec', 3, 9, 5, 1);
    c('#8fa7ba', 3, 10, 7, 1);
    c('#c3d3df', 4, 10, 3, 1);
    c('#7e98ad', 9, 10, 1, 1);
  }
}

function wrapText(g, text, maxW, maxRows) {
  const words = String(text).split(' ');
  const rows = [];
  let cur = '';
  for (const word of words) {
    const test = cur ? cur + ' ' + word : word;
    if (g.measureText(test).width <= maxW) {
      cur = test;
      continue;
    }
    if (cur) rows.push(cur);
    cur = '';
    if (g.measureText(word).width > maxW) {
      for (const ch of word) {
        if (cur && g.measureText(cur + ch).width > maxW) { rows.push(cur); cur = ch; }
        else cur += ch;
      }
    } else cur = word;
  }
  if (cur) rows.push(cur);
  if (rows.length > maxRows) {
    rows.length = maxRows;
    rows[maxRows - 1] = rows[maxRows - 1].slice(0, -1) + '...';
  }
  return rows;
}

function drawChatBubble(g, p, now) {
  g.font = 'bold 9px system-ui,-apple-system,sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  const rows = wrapText(g, p.say, 114, 5);
  const lineH = 11;
  const w = Math.max(28, Math.ceil(Math.max(...rows.map(r => g.measureText(r).width)) + 12));
  const h = rows.length * lineH + 8;
  const cx = Math.round(p.x);
  const bx = clamp(cx - Math.floor(w / 2), 4, WORLD.w - w - 4);
  const by = clamp(Math.round(p.y) - 38 - h, 4, WORLD.h - h - 4);
  pixelPanel(g, bx, by, w, h, '#f7f0e1', '#2b211b');
  const tx = clamp(cx - 3, bx + 6, bx + w - 10);
  rect(g, '#2b211b', tx, by + h - 2, 6, 4);
  rect(g, '#f7f0e1', tx + 2, by + h - 2, 2, 2);
  g.fillStyle = '#2b211b';
  rows.forEach((r, i) => g.fillText(r, bx + 6, by + 14 + i * lineH));
}

function drawTypingBubble(g, p) {
  const cx = Math.round(p.x);
  const bx = clamp(cx - 13, 4, WORLD.w - 30);
  const by = clamp(Math.round(p.y) - 58, 4, WORLD.h - 22);
  pixelPanel(g, bx, by, 26, 18, '#f7f0e1', '#2b211b');
  const dots = 1 + (Math.floor(performance.now() / 320) % 3);
  for (let i = 0; i < dots; i++) rect(g, '#2b211b', bx + 6 + i * 6, by + 10, 3, 3);
}

function drawEmoteBubble(g, p) {
  const bx = clamp(Math.round(p.x) + 11, 4, WORLD.w - 26);
  const by = clamp(Math.round(p.y) - 44, 4, WORLD.h - 24);
  pixelPanel(g, bx, by, 20, 18, '#f7f0e1', '#2b211b');
  if (p.emote === 'heart') {
    rect(g, '#d9534f', bx + 4, by + 4, 4, 3);
    rect(g, '#d9534f', bx + 12, by + 4, 4, 3);
    rect(g, '#d9534f', bx + 3, by + 6, 14, 4);
    rect(g, '#d9534f', bx + 5, by + 10, 10, 2);
    rect(g, '#d9534f', bx + 7, by + 12, 6, 2);
    rect(g, '#d9534f', bx + 9, by + 14, 2, 1);
  } else if (p.emote === 'sleep') {
    g.fillStyle = '#2b211b';
    g.font = 'bold 10px system-ui,sans-serif';
    g.textAlign = 'left';
    g.fillText('z', bx + 5, by + 14);
    g.font = 'bold 7px system-ui,sans-serif';
    g.fillText('z', bx + 12, by + 9);
  } else if (p.emote === 'jump') {
    rect(g, '#2b211b', bx + 9, by + 8, 2, 7);
    rect(g, '#2b211b', bx + 7, by + 8, 6, 2);
    rect(g, '#2b211b', bx + 8, by + 6, 4, 2);
    rect(g, '#2b211b', bx + 9, by + 4, 2, 2);
    rect(g, '#f2be54', bx + 9, by + 13, 2, 2);
    rect(g, '#f2be54', bx + 8, by + 9, 4, 1);
  }
}

function drawName(g, p) {
  g.font = 'bold 8px system-ui,-apple-system,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.lineWidth = 3;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(34,27,23,0.9)';
  g.strokeText(p.name, Math.round(p.x), Math.round(p.y) + 14);
  g.fillStyle = '#f7f0e1';
  g.fillText(p.name, Math.round(p.x), Math.round(p.y) + 14);
}

function drawGoalMarker(g, now) {
  if (!S.goal || !S.joined) return;
  const t = (now - S.goal.at) / 1500;
  if (t > 1) { S.goal = null; return; }
  const r = 6 + t * 12;
  g.save();
  g.globalAlpha = 0.85 * (1 - t);
  g.strokeStyle = '#f7f0e1';
  g.lineWidth = 2;
  g.beginPath();
  g.arc(Math.round(S.goal.x), Math.round(S.goal.y), r, 0, Math.PI * 2);
  g.stroke();
  g.globalAlpha = 0.8 * (1 - t);
  rect(g, '#f7f0e1', S.goal.x - 2, S.goal.y - 2, 4, 4);
  g.restore();
}

function drawParticles(g, now) {
  for (const p of S.particles) {
    const k = clamp((p.life - (now - p.born)) / p.life, 0, 1);
    if (k <= 0) continue;
    g.globalAlpha = k;
    rect(g, p.color, p.x, p.y, p.size, p.size);
  }
  g.globalAlpha = 1;
}

const ground = document.createElement('canvas');
ground.width = WORLD.w;
ground.height = WORLD.h;

function buildGround() {
  const g = ground.getContext('2d');
  g.imageSmoothingEnabled = false;
  rect(g, COLORS.grass, 0, 0, WORLD.w, WORLD.h);

  for (let ty = 0; ty < WORLD.h / 32; ty++) {
    for (let tx = 0; tx < WORLD.w / 32; tx++) {
      const h = hash2(tx, ty);
      const px = tx * 32 + Math.floor(hash2(tx + 13, ty + 5) * 22);
      const py = ty * 32 + Math.floor(hash2(tx + 3, ty + 11) * 24);
      if (h < 0.34) {
        rect(g, COLORS.grassDark, px, py, 5, 2);
        rect(g, COLORS.grassDark, px + 6, py + 2, 2, 2);
      } else if (h > 0.84) {
        rect(g, COLORS.grassLight, px, py, 4, 2);
        rect(g, COLORS.grassLight, px + 1, py - 2, 2, 2);
      }
      const f = hash2(tx + 101, ty + 57);
      if (f > 0.955 && h < 0.55) {
        const fx = tx * 32 + 8 + Math.floor(hash2(tx + 7, ty + 23) * 14);
        const fy = ty * 32 + 10 + Math.floor(hash2(tx + 31, ty + 3) * 14);
        rect(g, '#4c8040', fx + 2, fy + 3, 2, 4);
        rect(g, f > 0.985 ? '#f2be54' : '#f7f0e1', fx, fy, 6, 4);
        rect(g, f > 0.985 ? '#a87323' : '#f2be54', fx + 2, fy + 1, 2, 2);
      }
    }
  }

  for (const [x, y, w, h] of PATHS) {
    rect(g, COLORS.path, x, y, w, h);
    if (w >= h) {
      rect(g, COLORS.pathDark, x, y, w, 2);
      rect(g, COLORS.pathDark, x, y + h - 2, w, 2);
    } else {
      rect(g, COLORS.pathDark, x, y, 2, h);
      rect(g, COLORS.pathDark, x + w - 2, y, 2, h);
    }
    for (let yy = y + 6; yy < y + h - 4; yy += 10) {
      for (let xx = x + 6; xx < x + w - 6; xx += 24) {
        const hh = hash2(xx + 3, yy + 7);
        if (hh > 0.5) rect(g, hh > 0.8 ? '#cdb585' : '#e6d2aa', xx + Math.floor(hh * 9), yy + Math.floor(hash2(yy, xx) * 4), 4, 2);
      }
    }
  }

  g.fillStyle = COLORS.path;
  g.beginPath();
  g.arc(PLAZA.x, PLAZA.y, PLAZA.r, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = COLORS.pathDark;
  g.stroke();
  g.lineWidth = 3;
  g.strokeStyle = '#c9b083';
  g.beginPath();
  g.arc(PLAZA.x, PLAZA.y, PLAZA.r - 26, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rr = i % 2 ? 74 : 104;
    rect(g, '#cdb585', PLAZA.x + Math.cos(a) * rr - 2, PLAZA.y + Math.sin(a) * rr - 1, 4, 2);
  }

  slab(g, COLORS.waterRim, 86, 76, 238, 168, 6);
  slab(g, '#b9b09a', 92, 82, 226, 156, 4);
  slab(g, COLORS.water, 98, 88, 214, 144, 3);
  rect(g, '#3d86ae', 101, 90, 208, 3);

  slab(g, COLORS.wood, 98, 148, 214, 32, 2);
  for (let bx = 108; bx < 310; bx += 14) rect(g, COLORS.woodDark, bx, 150, 2, 28);
  rect(g, COLORS.wood, 98, 146, 214, 4);
  rect(g, COLORS.wood, 98, 178, 214, 4);
  for (let bx = 102; bx <= 300; bx += 36) {
    rect(g, COLORS.woodDark, bx, 143, 5, 9);
    rect(g, COLORS.woodDark, bx, 175, 5, 9);
  }

  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 10; c++) {
      rect(g, (r + c) % 2 ? '#c8543f' : '#f0e4cc', PICNIC.x + c * 16, PICNIC.y + r * 16, 16, 16);
    }
  }
  rect(g, COLORS.woodDark, PICNIC.x, PICNIC.y, PICNIC.w, 2);
  rect(g, COLORS.woodDark, PICNIC.x, PICNIC.y + PICNIC.h - 2, PICNIC.w, 2);
  rect(g, COLORS.woodDark, PICNIC.x, PICNIC.y, 2, PICNIC.h);
  rect(g, COLORS.woodDark, PICNIC.x + PICNIC.w - 2, PICNIC.y, 2, PICNIC.h);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sx = CAMPFIRE.x + Math.cos(a) * 20;
    const sy = CAMPFIRE.y + Math.sin(a) * 12;
    rect(g, 'rgba(0,0,0,0.14)', sx - 3, sy - 1, 8, 6);
    rect(g, '#cfc6b0', sx - 4, sy - 3, 8, 6);
    rect(g, '#a89e88', sx - 2, sy + 1, 5, 2);
  }
  rect(g, COLORS.woodDark, 746, 154, 28, 6);
  rect(g, COLORS.wood, 750, 155, 20, 3);
  rect(g, COLORS.woodDark, 754, 148, 6, 24);
  rect(g, COLORS.wood, 755, 150, 3, 18);
  rect(g, COLORS.woodDark, 760, 148, 6, 24);
  rect(g, COLORS.wood, 761, 150, 3, 18);
}

function drawTree(g, t) {
  const [x, y] = t;
  rect(g, 'rgba(0,0,0,0.16)', x + 4, y + 44, 34, 10);
  rect(g, '#5a3820', x + 14, y + 42, 12, 6);
  rect(g, '#70482c', x + 14, y + 30, 12, 16);
  rect(g, '#2f6b3c', x + 4, y + 30, 8, 4);
  rect(g, '#2f6b3c', x + 2, y + 10, 36, 24);
  rect(g, '#3f8048', x, y + 16, 40, 14);
  rect(g, '#3f8048', x + 6, y + 4, 28, 12);
  rect(g, '#4f9353', x + 8, y + 2, 14, 8);
  rect(g, '#4f9353', x + 24, y + 10, 10, 6);
  rect(g, '#2f6b3c', x + 30, y + 16, 4, 5);
  rect(g, '#2f6b3c', x + 10, y + 14, 4, 4);
}

function drawBench(g, b) {
  const [x, y, w, h] = b;
  rect(g, 'rgba(0,0,0,0.15)', x + 3, y + h - 2, w - 6, 4);
  rect(g, COLORS.woodDark, x, y, w, 4);
  for (let i = 0; i < w - 6; i += 10) rect(g, COLORS.wood, x + 3 + i, y + 4, 7, h - 6);
  rect(g, COLORS.woodDark, x, y + h - 3, w, 3);
  rect(g, COLORS.woodDark, x + 3, y + h, 4, 3);
  rect(g, COLORS.woodDark, x + w - 7, y + h, 4, 3);
}

function drawTable(g) {
  rect(g, 'rgba(0,0,0,0.16)', 716, 540, 88, 4);
  rect(g, COLORS.woodDark, 720, 528, 8, 16);
  rect(g, COLORS.woodDark, 792, 528, 8, 16);
  rect(g, COLORS.woodDark, 714, 526, 92, 6);
  rect(g, COLORS.wood, 716, 527, 88, 3);
  rect(g, COLORS.woodDark, 724, 514, 72, 12);
  rect(g, COLORS.wood, 726, 515, 68, 8);
  rect(g, '#a87323', 728, 515, 64, 2);
  rect(g, '#f7f0e1', 738, 510, 6, 6);
  rect(g, '#c8543f', 744, 511, 4, 4);
  rect(g, '#8a5a32', 760, 512, 8, 3);
}

function drawFountain(g, now) {
  const {x, y, w, h} = FOUNTAIN;
  rect(g, 'rgba(0,0,0,0.16)', x + 4, y + h - 2, w - 8, 5);
  slab(g, '#cfc6b0', x, y, w, h, 4);
  rect(g, '#b9b09a', x + 3, y + h - 4, w - 6, 3);
  slab(g, COLORS.water, x + 8, y + 8, w - 16, h - 18, 3);
  const rip = Math.floor(now / 240) % 3;
  rect(g, COLORS.ripple, x + 14 + rip * 3, y + 22, 10 + rip * 2, 2);
  rect(g, COLORS.ripple, x + 42 - rip, y + 40, 12, 2);
  rect(g, '#b9b09a', x + 30, y + 4, 12, 22);
  rect(g, '#cfc6b0', x + 28, y + 2, 16, 5);
  rect(g, '#b9b09a', x + 22, y + 30, 28, 8);
  rect(g, '#cfc6b0', x + 24, y + 27, 24, 3);
  const drop = Math.floor(now / 180) % 3;
  rect(g, COLORS.ripple, x + 35, y + 8 + drop * 3, 2, 3);
  rect(g, COLORS.ripple, x + 20 - drop * 2, y + 20 + drop * 2, 2, 2);
  rect(g, COLORS.ripple, x + 50 + drop * 2, y + 20 + drop, 2, 2);
}

function drawFire(g, now) {
  const f = Math.floor(now / 130) % 4;
  const heights = [[14, 22, 12], [18, 26, 10], [12, 20, 16], [16, 24, 14]];
  const base = CAMPFIRE.y + 10;
  rect(g, '#e07a2e', CAMPFIRE.x - 10, base - heights[f][0], 20, heights[f][0]);
  rect(g, '#f2be54', CAMPFIRE.x - 6, base - heights[f][1] + 4, 12, heights[f][1] - 4);
  rect(g, '#fff0c2', CAMPFIRE.x - 2, base - 8, 4, 8 + (f % 2) * 2);
  rect(g, '#f2be54', CAMPFIRE.x - 14, base - 26 - ((now / 90 + f * 7) % 18), 2, 2);
  rect(g, '#e07a2e', CAMPFIRE.x + 12, base - 20 - ((now / 70 + f * 11) % 20), 2, 2);
}

function drawWater(g, now) {
  for (let i = 0; i < 7; i++) {
    const phase = (now / 2000 + i * 0.29) % 1;
    const top = i % 2 === 0;
    const wx = 112 + (i * 47) % 168;
    const wy = top ? 110 + (i * 17) % 26 : 194 + (i * 13) % 24;
    g.globalAlpha = (1 - phase) * 0.65;
    rect(g, COLORS.ripple, wx, wy, 8 + phase * 16, 2);
  }
  g.globalAlpha = 1;
}

function drawMinimap(now) {
  const g = mmCtx;
  const sx = minimap.width / WORLD.w;
  const sy = minimap.height / WORLD.h;
  g.imageSmoothingEnabled = false;
  g.fillStyle = COLORS.grass;
  g.fillRect(0, 0, minimap.width, minimap.height);
  g.fillStyle = COLORS.path;
  for (const [x, y, w, h] of PATHS) g.fillRect(Math.round(x * sx), Math.round(y * sy), Math.max(2, Math.round(w * sx)), Math.max(2, Math.round(h * sy)));
  g.beginPath();
  g.arc(PLAZA.x * sx, PLAZA.y * sy, PLAZA.r * sx, 0, Math.PI * 2);
  g.fillStyle = '#cdb488';
  g.fill();
  g.fillStyle = COLORS.water;
  g.fillRect(Math.round(POND.x * sx), Math.round(POND.y * sy), Math.round(POND.w * sx), Math.round(POND.h * sy));
  g.fillStyle = COLORS.waterRim;
  g.fillRect(Math.round(BRIDGE.x * sx), Math.round(BRIDGE.y * sy), Math.round(BRIDGE.w * sx), Math.max(2, Math.round(BRIDGE.h * sy)));
  g.fillStyle = COLORS.cta;
  g.fillRect(Math.round(PICNIC.x * sx), Math.round(PICNIC.y * sy), Math.round(PICNIC.w * sx), Math.round(PICNIC.h * sy));
  for (const p of Object.values(S.players)) {
    const px = Math.round(p.x * sx);
    const py = Math.round(p.y * sy);
    if (p.id === S.me) {
      g.fillStyle = COLORS.ink;
      g.fillRect(px - 4, py - 4, 8, 8);
      g.fillStyle = COLORS.cta;
      g.fillRect(px - 3, py - 3, 6, 6);
    } else {
      g.fillStyle = COLORS.ink;
      g.fillRect(px - 3, py - 3, 6, 6);
      g.fillStyle = COLORS.cream;
      g.fillRect(px - 2, py - 2, 4, 4);
    }
  }
  g.fillStyle = '#e07a2e';
  g.fillRect(Math.round(CAMPFIRE.x * sx) - 2, Math.round(CAMPFIRE.y * sy) - 2, 4, 4);
}

function drawPreview(now) {
  if ($('lobby').hidden) return;
  previewCtx.setTransform(1, 0, 0, 1, 0, 0);
  previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  previewCtx.imageSmoothingEnabled = false;
  previewCtx.setTransform(2, 0, 0, 2, 0, 0);
  drawCat(previewCtx, 16, 29, look, 'right', {
    t: reduceMotion ? 0 : now,
    walk: 0,
    sit: false,
    blink: blinkAt(17.3, now)
  });
}

function render(now) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#24453a';
  ctx.fillRect(0, 0, stage.width, stage.height);
  const scale = S.zoom * dpr;
  ctx.setTransform(
    scale, 0, 0, scale,
    Math.round(-(S.camera.x - S.viewW / 2) * scale),
    Math.round(-(S.camera.y - S.viewH / 2) * scale)
  );
  const ambient = reduceMotion ? 0 : now;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ground, 0, 0);
  drawWater(ctx, ambient);

  const list = [];
  for (const t of TREES) list.push({k: 'tree', base: t[1] + 52, ref: t});
  for (const b of BENCHES) list.push({k: 'bench', base: b[1] + b[3], ref: b});
  list.push({k: 'fountain', base: FOUNTAIN.y + FOUNTAIN.h});
  list.push({k: 'fire', base: 174});
  list.push({k: 'table', base: 542});
  for (const p of Object.values(S.players)) list.push({k: 'cat', base: p.y, ref: p});
  list.sort((a, b) => a.base - b.base);

  for (const e of list) {
    if (e.k === 'tree') drawTree(ctx, e.ref);
    else if (e.k === 'bench') drawBench(ctx, e.ref);
    else if (e.k === 'fountain') drawFountain(ctx, ambient);
    else if (e.k === 'fire') drawFire(ctx, ambient);
    else if (e.k === 'table') drawTable(ctx);
    else {
      const p = e.ref;
      const moving = p.id === S.me
        ? (now - (p.walkAt || 0) < 130 && !p.sit)
        : (Math.hypot(p.tx - p.x, p.ty - p.y) > 1.2 && !p.sit);
      const blink = blinkAt(p.id.charCodeAt(0) * 3.7 + (p.id.charCodeAt(1) || 0) * 1.3, now);
      const walk = moving ? (reduceMotion ? 0 : Math.floor(now / 100) % 4) : 0;
      const jump = p.emote === 'jump' && p.emoteUntil > now && !reduceMotion && !p.sit;
      const hop = jump ? Math.round(Math.abs(Math.sin((now - (p.emoteUntil - 2200)) / 105)) * 4) : 0;
      drawCat(ctx, p.x, p.y, p.look, p.d, {t: reduceMotion ? 0 : now, walk, sit: p.sit, blink, moving, hop});
      drawName(ctx, p);
    }
  }

  for (const p of Object.values(S.players)) {
    if (p.say && p.until > now) drawChatBubble(ctx, p, now);
    else if (p.typingUntil > now) drawTypingBubble(ctx, p);
    if (p.emote && p.emoteUntil > now) drawEmoteBubble(ctx, p);
  }

  drawParticles(ctx, now);
  drawGoalMarker(ctx, now);
  drawMinimap(now);
  drawPreview(now);
}



export { buildGround, render };
