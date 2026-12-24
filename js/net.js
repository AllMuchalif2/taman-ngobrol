// PeerJS lobby and room protocol. Host relays and validates all guest actions.
import {
  $, clamp, clampInt, clean, free,
  WORLD, MAX_PLAYERS, CHAT_MAX, NAME_MAX, CHAT_MIN_GAP, TYPING_MIN_GAP,
  DIRS, EMOTES, PEER_PREFIX, ICE_SERVERS, CAT_COLORS, PLAZA
} from './config.js';
import { S, look, savePrefs, inviteUrl } from './state.js';
import {
  toast, line, setUnread, resetChatUI, closePanel, setPanel, syncLockUI,
  updateSitButton
} from './ui.js';


function validLook(v) {
  return {
    color: clampInt(v?.color, 0, CAT_COLORS.length - 1),
    pattern: clampInt(v?.pattern, 0, 3),
    acc: clampInt(v?.acc, 0, 4)
  };
}

function spawnPoint() {
  for (let i = 0; i < 24; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 88 + Math.random() * 26;
    const x = PLAZA.x + Math.cos(a) * r;
    const y = PLAZA.y + Math.sin(a) * r;
    if (free(x, y)) return {x, y};
  }
  return {x: PLAZA.x, y: PLAZA.y + 96};
}

function makePlayer(id, name, lookSpec) {
  const pos = spawnPoint();
  return {
    id, name, look: validLook(lookSpec),
    x: pos.x, y: pos.y, tx: pos.x, ty: pos.y, d: 'down', sit: false,
    say: '', until: 0, emote: '', emoteUntil: 0, typingUntil: 0
  };
}

function sanitizePlayers(src) {
  const out = {};
  for (const p of Object.values(src || {})) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string' || out[p.id]) continue;
    const x = clamp(Number(p.x) || 0, 16, WORLD.w - 16);
    const y = clamp(Number(p.y) || 0, 24, WORLD.h - 8);
    out[p.id] = {
      id: p.id, name: clean(p.name, NAME_MAX) || 'Tamu', look: validLook(p.look),
      x, y, tx: x, ty: y, d: DIRS.includes(p.d) ? p.d : 'down', sit: !!p.sit,
      say: '', until: 0, emote: '', emoteUntil: 0, typingUntil: 0
    };
  }
  return out;
}

function toAll(m) {
  for (const id in S.conns) {
    const c = S.conns[id];
    if (c.open) c.send(m);
  }
}

function emit(m) {
  toAll(m);
  applyMessage(m);
}

function applyMessage(m) {
  if (!m || typeof m !== 'object') return;
  const p = S.players[m.id];
  switch (m.t) {
    case 'add': {
      const np = m.p;
      if (!np || typeof np.id !== 'string' || S.players[np.id]) return;
      S.players[np.id] = {
        ...sanitizePlayers({[np.id]: np})[np.id]
      };
      syncPlayers();
      if (np.id !== S.me) {
        const text = S.players[np.id].name + ' bergabung';
        line(text);
        toast(text);
      }
      break;
    }
    case 'del': {
      if (!p) return;
      delete S.players[m.id];
      S.muted.delete(m.id);
      if (m.id !== S.me) {
        const text = p.name + ' keluar';
        line(text);
        toast(text);
      }
      syncPlayers();
      break;
    }
    case 'move': {
      if (!p) return;
      p.tx = clamp(Number(m.x) || p.x, 16, WORLD.w - 16);
      p.ty = clamp(Number(m.y) || p.y, 24, WORLD.h - 8);
      if (DIRS.includes(m.d)) p.d = m.d;
      p.sit = !!m.sit;
      if (m.id === S.me) updateSitButton();
      break;
    }
    case 'sit': {
      if (!p) return;
      p.sit = !!m.sit;
      if (m.id === S.me) updateSitButton();
      break;
    }
    case 'emote': {
      if (!p || !EMOTES.includes(m.kind) || m.kind === 'sit') return;
      p.emote = m.kind;
      p.emoteUntil = performance.now() + 2200;
      break;
    }
    case 'chat': {
      if (!p) return;
      const text = clean(m.text, CHAT_MAX);
      if (!text) return;
      p.say = text;
      p.until = performance.now() + 5000;
      p.typingUntil = 0;
      line(p.name + ': ' + text);
      if (m.id !== S.me && S.panel !== 'chat') setUnread(S.unread + 1);
      break;
    }
    case 'typing': {
      if (!p) return;
      p.typingUntil = m.on ? performance.now() + 2600 : 0;
      break;
    }
    case 'lock': {
      const prev = S.locked;
      S.locked = !!m.locked;
      syncLockUI();
      if (!S.isHost && prev !== S.locked) toast(S.locked ? 'Host mengunci room.' : 'Host membuka kunci room.');
      break;
    }
  }
}

function rejectGuest(conn, why) {
  try { conn.send({t: 'no', why}); } catch (e) {}
  setTimeout(() => { try { conn.close(); } catch (e) {} }, 300);
}

function fromGuest(conn, raw) {
  const id = conn.peer;
  if (!raw || typeof raw !== 'object') return;

  if (raw.t === 'join') {
    if (S.conns[id]) return;
    if (S.players[id]) { rejectGuest(conn, 'Kamu sudah bergabung di room ini.'); return; }
    if (S.locked) { rejectGuest(conn, 'Room sedang dikunci host.'); return; }
    if (Object.keys(S.players).length >= MAX_PLAYERS) {
      rejectGuest(conn, 'Room penuh, maksimal 8 pemain.');
      return;
    }
    S.conns[id] = conn;
    conn.lastChat = 0;
    conn.lastTyping = 0;
    const p = makePlayer(id, clean(raw.name, NAME_MAX) || 'Tamu', validLook(raw.look));
    conn.send({t: 'welcome', players: sanitizePlayers({...S.players, [id]: p})});
    emit({t: 'add', p});
    return;
  }

  if (!S.conns[id] || !S.players[id]) return;
  const p = S.players[id];
  const now = performance.now();

  switch (raw.t) {
    case 'move': {
      if (now - (conn.lastMove || 0) < 40) return;
      const x = Number(raw.x), y = Number(raw.y);
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const cx = clamp(x, 16, WORLD.w - 16), cy = clamp(y, 24, WORLD.h - 8);
      if (!free(cx, cy)) return;
      conn.lastMove = now;
      emit({t: 'move', id, x: cx, y: cy, d: DIRS.includes(raw.d) ? raw.d : p.d, sit: !!raw.sit});
      break;
    }
    case 'chat': {
      if (S.muted.has(id)) return;
      if (now - (conn.lastChat || 0) < CHAT_MIN_GAP) return;
      const text = clean(raw.text, CHAT_MAX);
      if (!text) return;
      conn.lastChat = now;
      emit({t: 'chat', id, text});
      break;
    }
    case 'emote': {
      if (S.muted.has(id) || !EMOTES.includes(raw.kind)) return;
      if (now - (conn.lastEmote || 0) < 220) return;
      conn.lastEmote = now;
      if (raw.kind === 'sit') emit({t: 'sit', id, sit: !p.sit});
      else emit({t: 'emote', id, kind: raw.kind});
      break;
    }
    case 'typing': {
      if (now - (conn.lastTyping || 0) < TYPING_MIN_GAP) return;
      conn.lastTyping = now;
      emit({t: 'typing', id, on: !!raw.on});
      break;
    }
  }
}

function setupHostConn(conn) {
  conn.on('data', raw => fromGuest(conn, raw));
  conn.on('close', () => {
    if (!S.conns[conn.peer]) return;
    delete S.conns[conn.peer];
    if (S.players[conn.peer]) emit({t: 'del', id: conn.peer});
  });
  conn.on('error', () => {});
}

function onGuestData(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'welcome') {
    S.players = sanitizePlayers(m.players);
    S.joining = false;
    clearTimeout(S.joinTimer);
    enterGame();
    return;
  }
  if (m.t === 'no') {
    const why = clean(m.why, 120) || 'Tidak bisa bergabung ke room.';
    if (S.joined) returnToLobby(why);
    else {
      S.joining = false;
      setLobbyBusy(false);
      destroyPeer();
      setInfo(why, true);
    }
    return;
  }
  applyMessage(m);
}

function destroyPeer() {
  clearTimeout(S.joinTimer);
  if (S.hostConn) { try { S.hostConn.close(); } catch (e) {} }
  if (S.peer) { try { S.peer.destroy(); } catch (e) {} }
  S.peer = null;
  S.hostConn = null;
  S.conns = {};
}

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(6);
  if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(buf);
  else for (let i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 256);
  return Array.from(buf, c => chars[c % chars.length]).join('');
}

function setLobbyBusy(busy) {
  $('make').disabled = busy;
  $('join').disabled = busy;
}

function setInfo(text, isError) {
  const el = $('info');
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
}

const JOIN_TIMEOUT = 26000;
const CONNECT_ATTEMPT_MS = 10000;
const MAX_CONNECT_ATTEMPTS = 2;
const HOST_OPEN_TIMEOUT = 15000;

function peerOptions() {
  return {debug: 0, config: {iceServers: ICE_SERVERS}};
}

function joinAsGuest(mySession, code, name) {
  let attempt = 0;
  let everOpened = false;

  const stop = () => {
    S.joining = false;
    setLobbyBusy(false);
    destroyPeer();
  };

  const connect = () => {
    if (mySession !== S.session || S.joined || !S.joining) return;
    attempt++;
    const prev = S.hostConn;
    S.hostConn = null;
    if (prev) {
      try { prev.close(); } catch (e) {}
    }
    let conn = null;
    try {
      conn = S.peer.connect(PEER_PREFIX + code, {reliable: true});
    } catch (e) {}
    if (!conn) {
      stop();
      setInfo('Gagal membuat koneksi ke host. Coba lagi.', true);
      return;
    }
    S.hostConn = conn;
    const attemptTimer = setTimeout(() => {
      if (mySession !== S.session || S.hostConn !== conn || !S.joining) return;
      if (!conn.open && attempt < MAX_CONNECT_ATTEMPTS) connect();
    }, CONNECT_ATTEMPT_MS);
    const retry = () => {
      clearTimeout(attemptTimer);
      if (mySession !== S.session || S.hostConn !== conn || !S.joining) return;
      if (attempt < MAX_CONNECT_ATTEMPTS) connect();
    };
    conn.on('open', () => {
      if (mySession !== S.session || S.hostConn !== conn) return;
      clearTimeout(attemptTimer);
      everOpened = true;
      setInfo('Terhubung ke host, menunggu jawaban...');
      conn.send({t: 'join', name, look: {...look}});
    });
    conn.on('data', raw => {
      if (mySession !== S.session || S.hostConn !== conn) return;
      onGuestData(raw);
    });
    conn.on('close', () => {
      if (mySession !== S.session || S.hostConn !== conn) return;
      if (S.joined) returnToLobby('Host menutup room.');
      else retry();
    });
    conn.on('error', () => {});
    conn.on('iceStateChanged', state => {
      if (state === 'failed' && !conn.open) retry();
    });
  };

  clearTimeout(S.joinTimer);
  S.joinTimer = setTimeout(() => {
    if (mySession !== S.session || S.joined || !S.joining) return;
    stop();
    setInfo(
      everOpened
        ? 'Host tidak merespons. Cek kode room dan coba lagi.'
        : 'Tidak tersambung langsung ke host. Jaringan kamu mungkin membatasi koneksi P2P, misalnya data seluler. Coba jaringan Wi-Fi yang sama atau jaringan lain.',
      true
    );
  }, JOIN_TIMEOUT);
  connect();
}

function start(host) {
  if (S.joining || S.joined) return;
  if (!window.Peer) {
    setInfo('Gagal memuat PeerJS. Cek koneksi internet lalu muat ulang halaman.', true);
    return;
  }
  const name = clean($('name').value, NAME_MAX) || 'Tamu';
  $('name').value = name;
  savePrefs();

  let code = host ? randomCode() : clean($('code').value, 6).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!host) {
    if (code.length !== 6) {
      setInfo('Kode room harus 6 huruf atau angka.', true);
      $('code').focus();
      return;
    }
    $('code').value = code;
  }

  S.isHost = host;
  S.roomCode = code;
  S.me = null;
  S.locked = false;
  S.joining = true;
  setLobbyBusy(true);
  setInfo(host ? 'Membuat room...' : 'Menyambungkan ke room...');
  S.session++;
  const mySession = S.session;

  let openTimer = 0;
  try {
    S.peer = host ? new Peer(PEER_PREFIX + code, peerOptions()) : new Peer(undefined, peerOptions());
  } catch (e) {
    S.joining = false;
    setLobbyBusy(false);
    setInfo('Tidak bisa membuat koneksi. Muat ulang halaman lalu coba lagi.', true);
    return;
  }

  openTimer = setTimeout(() => {
    if (mySession !== S.session || S.joined || !S.joining) return;
    S.joining = false;
    setLobbyBusy(false);
    destroyPeer();
    setInfo(
      host
        ? 'Gagal membuat room. Cek koneksi internet lalu coba lagi.'
        : 'Gagal tersambung ke jaringan. Cek koneksi internet lalu coba lagi.',
      true
    );
  }, HOST_OPEN_TIMEOUT);

  S.peer.on('disconnected', () => {
    if (mySession !== S.session) return;
    setTimeout(() => {
      if (mySession !== S.session || !S.peer || S.peer.destroyed) return;
      try { S.peer.reconnect(); } catch (e) {}
    }, 800);
  });

  S.peer.on('error', err => {
    if (mySession !== S.session) return;
    clearTimeout(openTimer);
    const type = err && err.type ? err.type : 'jaringan';
    const offline = type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed';
    if (!S.joined) {
      S.joining = false;
      setLobbyBusy(false);
      destroyPeer();
      setInfo(
        type === 'unavailable-id' ? 'Kode room sudah dipakai. Coba buat room lagi.' :
        type === 'peer-unavailable' ? 'Room dengan kode itu tidak ditemukan. Cek kodenya ya.' :
        offline ? 'Gagal tersambung ke jaringan. Cek koneksi internet lalu coba lagi.' :
        'Gagal tersambung (' + type + '). Cek koneksi lalu coba lagi.',
        true
      );
    } else {
      toast('Koneksi ke room terputus. Coba muat ulang halaman.');
    }
  });

  S.peer.on('open', id => {
    if (mySession !== S.session) return;
    clearTimeout(openTimer);
    S.me = id;
    if (host) {
      S.players = {};
      S.players[id] = makePlayer(id, name, {...look});
      S.joining = false;
      enterGame();
      S.peer.on('connection', conn => setupHostConn(conn));
    } else {
      setInfo('Menyambungkan langsung ke host...');
      joinAsGuest(mySession, code, name);
    }
  });
}

function enterGame() {
  S.joined = true;
  S.joining = false;
  clearTimeout(S.joinTimer);
  setLobbyBusy(false);
  setInfo('');
  $('lobby').hidden = true;
  $('game').hidden = false;
  resetChatUI();
  closePanel();
  setUnread(0);
  $('menuCode').value = S.roomCode;
  $('invite').value = S.isHost ? inviteUrl() : '';
  if (S.players[S.me]) {
    S.camera.x = S.players[S.me].x;
    S.camera.y = S.players[S.me].y;
  }
  syncPlayers();
  syncLockUI();
  updateSitButton();
  try { history.replaceState(null, '', '#' + S.roomCode); } catch (e) {}
  toast(S.isHost ? 'Room dibuat. Bagikan kodenya ke teman.' : 'Kamu bergabung di room ' + S.roomCode + '.');
}

function returnToLobby(why) {
  S.session++;
  clearTimeout(S.joinTimer);
  clearTimeout(S.typingStopTimer);
  destroyPeer();
  S.players = {};
  S.muted.clear();
  S.joined = false;
  S.joining = false;
  S.locked = false;
  S.goal = null;
  S.typingActive = false;
  S.stick.x = 0;
  S.stick.y = 0;
  S.stick.active = false;
  S.stick.pointerId = null;
  window.dispatchEvent(new Event('tmn:reset-controls'));
  for (const k in S.keys) delete S.keys[k];
  S.lastSentState = '';
  $('game').hidden = true;
  $('lobby').hidden = false;
  resetChatUI();
  closePanel();
  setLobbyBusy(false);
  setInfo(why || '', false);
  $('code').value = S.roomCode;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  toast(why || 'Kamu keluar dari room.');
}

function leaveRoom() {
  if (!S.joined) return;
  if (S.isHost) {
    const guests = Math.max(0, Object.keys(S.players).length - 1);
    toAll({t: 'no', why: 'Host menutup room.'});
    returnToLobby(guests ? 'Room ditutup.' : 'Kamu keluar dari room.');
  } else {
    returnToLobby('Kamu keluar dari room.');
  }
}

function sendMove(p) {
  if (S.isHost) emit({t: 'move', id: S.me, x: p.x, y: p.y, d: p.d, sit: p.sit});
  else if (S.hostConn && S.hostConn.open) S.hostConn.send({t: 'move', x: p.x, y: p.y, d: p.d, sit: p.sit});
}

function toggleSit() {
  const p = S.players[S.me];
  if (!S.joined || !p) return;
  S.goal = null;
  if (S.isHost) emit({t: 'sit', id: S.me, sit: !p.sit});
  else if (S.hostConn && S.hostConn.open) S.hostConn.send({t: 'emote', kind: 'sit'});
}

function sendEmote(kind) {
  if (!S.joined || !EMOTES.includes(kind)) return;
  if (kind === 'sit') { toggleSit(); return; }
  if (S.isHost) emit({t: 'emote', id: S.me, kind});
  else if (S.hostConn && S.hostConn.open) S.hostConn.send({t: 'emote', kind});
}

function sendChat(text) {
  const msg = clean(text, CHAT_MAX);
  if (!msg || !S.joined) return;
  if (S.isHost) emit({t: 'chat', id: S.me, text: msg});
  else if (S.hostConn && S.hostConn.open) S.hostConn.send({t: 'chat', text: msg});
  else toast('Belum tersambung ke host.');
}

function sendTyping(on) {
  if (!S.joined) return;
  const now = performance.now();
  if (on) {
    if (S.typingActive && now - S.lastTypingSent < 600) return;
    S.typingActive = true;
    S.lastTypingSent = now;
  } else {
    if (!S.typingActive) return;
    S.typingActive = false;
  }
  if (S.isHost) toAll({t: 'typing', id: S.me, on});
  else if (S.hostConn && S.hostConn.open) S.hostConn.send({t: 'typing', on});
}

function copyInvite(text, okMsg, failMsg, fieldId) {
  const done = ok => {
    if (ok) {
      toast(okMsg || 'Tersalin.');
      return;
    }
    toast(failMsg || 'Tidak bisa menyalin otomatis.');
    if (S.isHost && fieldId && $(fieldId)) {
      setPanel('menu');
      const field = $(fieldId);
      field.value = text;
      field.focus();
      field.select();
    }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true), () => done(legacyCopy(text)));
  } else {
    done(legacyCopy(text));
  }
}

function legacyCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) {}
  ta.remove();
  return ok;
}


function kickPlayer(id) {
  const c = S.conns[id];
  const p = S.players[id];
  if (!c || !p) return;
  try { c.send({t: 'no', why: 'Kamu dikeluarkan host.'}); } catch (e) {}
  delete S.conns[id];
  emit({t: 'del', id});
  setTimeout(() => { try { c.close(); } catch (e) {} }, 200);
}

function renderPlayers() {
  const box = $('players');
  box.textContent = '';
  const list = Object.values(S.players).sort((a, b) =>
    (a.id === S.me ? -1 : 0) - (b.id === S.me ? -1 : 0) || a.name.localeCompare(b.name));
  for (const p of list) {
    const row = document.createElement('div');
    row.className = 'player-row';
    const nm = document.createElement('span');
    nm.className = 'pname';
    nm.textContent = p.name + (p.id === S.me ? ' (kamu)' : '');
    row.appendChild(nm);
    if (S.isHost && p.id !== S.me) {
      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.textContent = S.muted.has(p.id) ? 'Bunyikan' : 'Bisukan';
      muteBtn.setAttribute('aria-label', (S.muted.has(p.id) ? 'Bunyikan ' : 'Bisukan ') + p.name);
      muteBtn.addEventListener('click', () => {
        if (S.muted.has(p.id)) {
          S.muted.delete(p.id);
          toast(p.name + ' bisa chat lagi.');
        } else {
          S.muted.add(p.id);
          toast(p.name + ' dibisukan.');
        }
        renderPlayers();
      });
      row.appendChild(muteBtn);

      const kickBtn = document.createElement('button');
      kickBtn.type = 'button';
      kickBtn.textContent = 'Keluarkan';
      kickBtn.setAttribute('aria-label', 'Keluarkan ' + p.name + ' dari room');
      kickBtn.addEventListener('click', () => kickPlayer(p.id));
      row.appendChild(kickBtn);
    }
    box.appendChild(row);
  }
}

function syncPlayers() {
  const n = Object.keys(S.players).length;
  $('count2').textContent = n + '/' + MAX_PLAYERS;
  renderPlayers();
}



export {
  start, leaveRoom, sendMove, sendChat, sendEmote, sendTyping,
  copyInvite, emit, destroyPeer
};
