// Game loop: movement, camera, particles, and canvas sizing.
import { clamp, free, WORLD, MOVE_INTERVAL, SPEED, CAMPFIRE } from './config.js';
import { S, stage, reduceMotion } from './state.js';
import { sendMove } from './net.js';
import { buildGround, render } from './render.js';
import { updateSitButton, applyPrefsToUI } from './ui.js';
import { bindUI } from './bindings.js';
import { bindInput } from './input.js';


function updateParticles(dt, now) {
  for (let i = S.particles.length - 1; i >= 0; i--) {
    const p = S.particles[i];
    const age = now - p.born;
    if (age >= p.life) { S.particles.splice(i, 1); continue; }
    p.x += p.vx * dt / 1000;
    p.y += p.vy * dt / 1000;
    p.vy += p.g * dt / 1000;
    if (p.kind === 'leaf') p.x += Math.sin(age / 300 + p.ph) * 0.08;
  }
  if (reduceMotion || !S.joined) return;
  if (S.particles.length < 24 && Math.random() < dt / 450) {
    S.particles.push({
      kind: 'leaf', x: clamp(S.camera.x + (Math.random() - 0.5) * S.viewW, 4, WORLD.w - 4),
      y: S.camera.y - S.viewH / 2 - 4, vx: -6 - Math.random() * 8, vy: 12 + Math.random() * 10,
      g: 0, born: now, life: 5200, size: 3,
      color: Math.random() < 0.5 ? '#8fbf6a' : '#d8a84a', ph: Math.random() * 6
    });
  }
  if (S.particles.length < 26 && Math.random() < dt / 220) {
    S.particles.push({
      kind: 'ember', x: CAMPFIRE.x + (Math.random() * 14 - 7), y: CAMPFIRE.y + 2,
      vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 12,
      g: -4, born: now, life: 1200, size: 2,
      color: Math.random() < 0.5 ? '#f2be54' : '#e07a2e', ph: 0
    });
  }
  if (S.particles.length < 28 && Math.random() < dt / 900) {
    const top = Math.random() < 0.5;
    S.particles.push({
      kind: 'drop', x: 110 + Math.random() * 190, y: top ? 104 : 198,
      vx: 0, vy: -10, g: 60, born: now, life: 500, size: 2, color: '#8ad0eb', ph: 0
    });
  }
}

function update(dt, now) {
  if (S.joined) {
    const p = S.players[S.me];
    if (p) {
      let dx = (S.keys.right ? 1 : 0) - (S.keys.left ? 1 : 0) + S.stick.x;
      let dy = (S.keys.down ? 1 : 0) - (S.keys.up ? 1 : 0) + S.stick.y;
      const manual = !!(dx || dy);
      if (manual) S.goal = null;
      else if (S.goal) {
        const gx = S.goal.x - p.x, gy = S.goal.y - p.y;
        if (Math.hypot(gx, gy) < 3) S.goal = null;
        else { dx = gx; dy = gy; }
      }
      const len = Math.hypot(dx, dy);
      if (len > 0) {
        if (p.sit) { p.sit = false; updateSitButton(); }
        const step = SPEED * dt / 1000;
        const vx = dx / len * step, vy = dy / len * step;
        let moved = false;
        if (free(p.x + vx, p.y)) { p.x += vx; moved = true; }
        if (free(p.x, p.y + vy)) { p.y += vy; moved = true; }
        if (moved) {
          if (Math.abs(vx) > Math.abs(vy)) p.d = vx < 0 ? 'left' : 'right';
          else if (Math.abs(vy) > 0.001) p.d = vy < 0 ? 'up' : 'down';
          p.walkAt = now;
        } else if (S.goal && Math.abs(dx / len) + Math.abs(dy / len) > 0 && Math.hypot(S.goal.x - p.x, S.goal.y - p.y) > 30) {
          S.goal = null;
        }
      }
      const stateKey = Math.round(p.x) + ',' + Math.round(p.y) + ',' + p.d + ',' + (p.sit ? 1 : 0);
      if (stateKey !== S.lastSentState && now - S.lastMoveSent >= MOVE_INTERVAL) {
        S.lastMoveSent = now;
        S.lastSentState = stateKey;
        sendMove(p);
      }
    }
    const k = 1 - Math.exp(-dt / 1000 * 12);
    for (const q of Object.values(S.players)) {
      if (q.id === S.me) continue;
      q.x += (q.tx - q.x) * k;
      q.y += (q.ty - q.y) * k;
    }
    const focus = S.players[S.me];
    if (focus) {
      let tx = focus.x, ty = focus.y;
      if (S.goal) {
        tx += (S.goal.x - focus.x) * 0.18;
        ty += (S.goal.y - focus.y) * 0.18;
      }
      const ck = 1 - Math.exp(-dt / 1000 * 6);
      S.camera.x += (tx - S.camera.x) * ck;
      S.camera.y += (ty - S.camera.y) * ck;
    }
  } else {
    const ck = 1 - Math.exp(-dt / 1000 * 3);
    S.camera.x += (480 - S.camera.x) * ck;
    S.camera.y += (328 - S.camera.y) * ck;
  }
  if (S.viewW >= WORLD.w) S.camera.x = WORLD.w / 2;
  else S.camera.x = clamp(S.camera.x, S.viewW / 2, WORLD.w - S.viewW / 2);
  if (S.viewH >= WORLD.h) S.camera.y = WORLD.h / 2;
  else S.camera.y = clamp(S.camera.y, S.viewH / 2, WORLD.h - S.viewH / 2);
  updateParticles(dt, now);
}

function frame(now) {
  if (!S.lastFrame) S.lastFrame = now;
  const dt = Math.min(now - S.lastFrame, 50);
  S.lastFrame = now;
  update(dt, now);
  render(now);
  requestAnimationFrame(frame);
}

function resize() {
  S.zoom = Math.max(2, Math.round(Math.min(innerWidth / 440, innerHeight / 280)));
  S.viewW = innerWidth / S.zoom;
  S.viewH = innerHeight / S.zoom;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  stage.width = Math.round(innerWidth * dpr);
  stage.height = Math.round(innerHeight * dpr);
}



bindUI();
bindInput();
applyPrefsToUI();
buildGround();
window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
