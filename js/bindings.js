// Wires DOM controls to network actions, preferences, and input helpers.
import { $, clean, CHAT_MAX } from './config.js';
import { S, look, savePrefs, inviteUrl, minimap, narrowQuery, saved } from './state.js';
import { toast, togglePanel, closePanel } from './ui.js';
import { start, leaveRoom, sendChat, sendEmote, sendTyping, copyInvite, emit, destroyPeer } from './net.js';

function bindUI() {
  const form = $('lobbyForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (clean($('code').value, 6)) start(false);
    else start(true);
  });
  $('make').addEventListener('click', () => start(true));
  $('join').addEventListener('click', () => start(false));
  $('code').addEventListener('input', e => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  });
  $('name').addEventListener('change', savePrefs);
  for (const r of document.querySelectorAll('input[name="color"],input[name="pattern"],input[name="acc"]')) {
    r.addEventListener('change', e => {
      if (e.target.name in look) look[e.target.name] = Number(e.target.value);
      savePrefs();
    });
  }

  for (const name of ['menu', 'chat', 'players']) {
    $(name + 'Btn').addEventListener('click', () => togglePanel(name));
    $(name + 'Close').addEventListener('click', closePanel);
  }
  $('copyInvite').addEventListener('click', () =>
    copyInvite(inviteUrl(), 'Tautan undangan tersalin.', 'Tautan siap disalin dari menu.', 'invite'));
  $('copyCode').addEventListener('click', () =>
    copyInvite(S.roomCode, 'Kode room tersalin.', 'Kode room siap disalin dari menu.', 'menuCode'));
  $('leaveBtn').addEventListener('click', leaveRoom);
  $('lockBtn').addEventListener('click', () => {
    if (!S.isHost) return;
    emit({ t: 'lock', locked: !S.locked });
    toast(S.locked ? 'Room dikunci. Tamu baru tidak bisa bergabung.' : 'Kunci room dibuka.');
  });
  $('mapBtn').addEventListener('click', () => {
    S.mapVisible = !S.mapVisible;
    minimap.hidden = !S.mapVisible;
    $('mapBtn').setAttribute('aria-pressed', String(S.mapVisible));
    savePrefs();
  });

  const syncNarrow = () => {
    closePanel();
    S.mapVisible = narrowQuery.matches ? false : saved.mapVisible !== false;
    minimap.hidden = !S.mapVisible;
    $('mapBtn').setAttribute('aria-pressed', String(S.mapVisible));
  };
  if (narrowQuery.addEventListener) narrowQuery.addEventListener('change', syncNarrow);
  else if (narrowQuery.addListener) narrowQuery.addListener(syncNarrow);

  $('chatForm').addEventListener('submit', e => {
    e.preventDefault();
    const input = $('msg');
    const text = clean(input.value, CHAT_MAX);
    if (!text) return;
    sendChat(text);
    input.value = '';
    clearTimeout(S.typingStopTimer);
    sendTyping(false);
    if (window.matchMedia && window.matchMedia('(hover:hover)').matches) input.focus();
  });
  $('msg').addEventListener('input', () => {
    if (!S.joined) return;
    if ($('msg').value.trim()) {
      sendTyping(true);
      clearTimeout(S.typingStopTimer);
      S.typingStopTimer = setTimeout(() => sendTyping(false), 1500);
    } else {
      clearTimeout(S.typingStopTimer);
      sendTyping(false);
    }
  });
  $('msg').addEventListener('blur', () => {
    clearTimeout(S.typingStopTimer);
    sendTyping(false);
  });
  for (const btn of document.querySelectorAll('.emote')) {
    btn.addEventListener('click', () => sendEmote(btn.dataset.emote));
  }
  window.addEventListener('hashchange', () => {
    if (S.joined || S.joining) return;
    const c = clean(location.hash.slice(1), 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (c) $('code').value = c;
  });
  window.addEventListener('pagehide', () => { destroyPeer(); });
}

export { bindUI };
