// DOM helpers: toasts, chat log, floating panels, and player styles.
import { $, clean, NAME_MAX } from './config.js';
import { S, look, saved, minimap, inviteUrl } from './state.js';

const PANELS = {
  chat: ['chatPanel', 'chatBtn'],
  players: ['playersPanel', 'playersBtn'],
  menu: ['menuPanel', 'menuBtn']
};

function toast(text) {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(() => el.remove(), 2400);
}

function resetChatUI() {
  const hist = $('hist');
  hist.textContent = '';
  const empty = document.createElement('p');
  empty.id = 'line-empty';
  empty.className = 'muted';
  empty.textContent = 'Belum ada pesan. Mulai dari sapaan singkat.';
  hist.appendChild(empty);
  $('msg').value = '';
}

function line(text) {
  const hist = $('hist');
  const empty = $('line-empty');
  if (empty) empty.remove();
  const el = document.createElement('div');
  el.className = 'line';
  el.textContent = text;
  hist.appendChild(el);
  while (hist.children.length > 100) hist.firstElementChild.remove();
  if (S.panel === 'chat') hist.scrollTop = hist.scrollHeight;
}

function setUnread(n) {
  S.unread = Math.max(0, n);
  const b = $('unread');
  b.textContent = String(S.unread);
  b.hidden = S.unread === 0;
  $('chatBtn').setAttribute('aria-label', S.unread ? 'Obrolan, ' + S.unread + ' pesan belum dibaca' : 'Obrolan');
}

function updateSitButton() {
  const p = S.players[S.me];
  $('sitBtn').setAttribute('aria-pressed', String(!!(p && p.sit)));
}

function syncLockUI() {
  const b = $('lockBtn');
  const label = $('lockText');
  const icon = $('lockIcon');
  if (label) label.textContent = S.locked ? 'Buka kunci room' : 'Kunci room';
  if (icon) icon.className = 'fa-solid ' + (S.locked ? 'fa-lock-open' : 'fa-lock');
  b.setAttribute('aria-pressed', String(S.locked));
}

function syncMenuUI() {
  $('hostRules').hidden = !S.isHost;
  $('invite').value = S.isHost ? inviteUrl() : '';
  $('menuCode').value = S.roomCode;
  syncLockUI();
}

function setPanel(name) {
  const next = PANELS[name] ? name : '';
  S.panel = next;
  for (const key in PANELS) {
    const open = next === key;
    const panel = $(PANELS[key][0]);
    panel.hidden = !open;
    panel.inert = !open;
    $(PANELS[key][1]).setAttribute('aria-expanded', String(open));
  }
  document.body.classList.toggle('panel-open', !!next);
  if (next === 'chat') {
    setUnread(0);
    const hist = $('hist');
    hist.scrollTop = hist.scrollHeight;
  }
  if (next === 'menu') syncMenuUI();
}

function togglePanel(name) {
  setPanel(S.panel === name ? '' : name);
}

function closePanel() {
  setPanel('');
}

function applyPrefsToUI() {
  $('name').value = clean(saved.name, NAME_MAX);
  for (const key of Object.keys(look)) {
    const r = document.querySelector('input[name="' + key + '"][value="' + look[key] + '"]');
    if (r) r.checked = true;
  }
  $('code').value = clean(location.hash.slice(1), 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
  minimap.hidden = !S.mapVisible;
  $('mapBtn').setAttribute('aria-pressed', String(S.mapVisible));
  closePanel();
  syncLockUI();
}

export {
  toast, resetChatUI, line, setUnread, updateSitButton, syncLockUI, syncMenuUI,
  closePanel, togglePanel, setPanel, applyPrefsToUI
};
