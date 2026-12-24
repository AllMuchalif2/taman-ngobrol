// Keyboard, stage pointer, and virtual analog controls, plus chat focus shortcuts.
import { $, clamp, WORLD } from './config.js';
import { S, stage } from './state.js';
import { closePanel, setPanel } from './ui.js';
import { sendEmote } from './net.js';

const DIR_KEYS = {
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down'
};
const ACTION_KEYS = { '1': 'jump', '2': 'heart', '3': 'sleep', '4': 'sit' };

function isEditing() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function onKeyDown(e) {
  if (e.key === 'Escape') {
    if (S.panel) closePanel();
    else if (isEditing()) document.activeElement.blur();
    return;
  }
  const tag = document.activeElement ? document.activeElement.tagName : '';
  const editing = isEditing();
  if (!editing && S.joined && (e.key === '/' || (e.key === 'Enter' && tag !== 'BUTTON' && tag !== 'A'))) {
    e.preventDefault();
    setPanel('chat');
    $('msg').focus();
    return;
  }
  if (!S.joined || editing) return;
  if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const action = ACTION_KEYS[e.key];
    if (action) {
      e.preventDefault();
      sendEmote(action);
      return;
    }
  }
  if ((e.key === ' ' || e.code === 'Space') && !e.repeat && tag !== 'BUTTON' && tag !== 'A') {
    e.preventDefault();
    sendEmote('sit');
    return;
  }
  const dir = DIR_KEYS[e.key.toLowerCase()];
  if (dir) {
    S.keys[dir] = 1;
    if (e.key.startsWith('Arrow')) e.preventDefault();
  }
}

function onKeyUp(e) {
  const dir = DIR_KEYS[(e.key || '').toLowerCase()];
  if (dir) delete S.keys[dir];
}

function onStagePointer(e) {
  if (!S.joined) return;
  const p = S.players[S.me];
  if (!p) return;
  if (S.panel) {
    closePanel();
    return;
  }
  const wx = S.camera.x - S.viewW / 2 + e.clientX / S.zoom;
  const wy = S.camera.y - S.viewH / 2 + e.clientY / S.zoom;
  S.goal = {
    x: clamp(wx, 16, WORLD.w - 16),
    y: clamp(wy, 24, WORLD.h - 8),
    at: performance.now()
  };
  if (isEditing()) document.activeElement.blur();
}

function bindAnalog() {
  const analog = $('analog');
  const knob = $('analogStick');
  if (!analog || !knob) return;

  const reset = () => {
    S.stick.x = 0;
    S.stick.y = 0;
    S.stick.active = false;
    S.stick.pointerId = null;
    knob.style.transform = 'translate(0px, 0px)';
  };

  const move = e => {
    const r = analog.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const max = r.width * 0.32;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = dx / len * max;
      dy = dy / len * max;
    }
    if (len < r.width * 0.08) {
      S.stick.x = 0;
      S.stick.y = 0;
    } else {
      S.stick.x = clamp(dx / max, -1, 1);
      S.stick.y = clamp(dy / max, -1, 1);
    }
    knob.style.transform = 'translate(' + Math.round(dx) + 'px, ' + Math.round(dy) + 'px)';
  };

  analog.addEventListener('pointerdown', e => {
    if (!S.joined) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (S.panel) closePanel();
    S.goal = null;
    S.stick.active = true;
    S.stick.pointerId = e.pointerId;
    try { analog.setPointerCapture(e.pointerId); } catch (err) {}
    if (isEditing()) document.activeElement.blur();
    move(e);
  });
  analog.addEventListener('pointermove', e => {
    if (!S.stick.active || e.pointerId !== S.stick.pointerId) return;
    e.preventDefault();
    move(e);
  });
  const end = e => {
    if (e.pointerId === S.stick.pointerId) reset();
  };
  analog.addEventListener('pointerup', end);
  analog.addEventListener('pointercancel', end);
  analog.addEventListener('lostpointercapture', () => { if (S.stick.active) reset(); });
  window.addEventListener('blur', reset);
  window.addEventListener('tmn:reset-controls', reset);
}

export function bindInput() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { for (const k in S.keys) delete S.keys[k]; });
  stage.addEventListener('pointerdown', onStagePointer);
  bindAnalog();
}
