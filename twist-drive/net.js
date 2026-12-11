// TWIST DUO: red P2P sin servidor propio (WebRTC con PeerJS; el broker público de PeerJS solo se usa para el apretón de manos)
export const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const randomCode = () => { let s = ''; const r = new Uint8Array(4); crypto.getRandomValues(r); for (const b of r) s += CODE_CH[b % CODE_CH.length]; return s; };
export const cleanCode = s => (s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const PREFIX = 'twistdrive-v6-';
const ERR = {
  'peer-unavailable': c => 'No existe la sala ' + c + '. Revisa el código.',
  'network': () => 'No hay conexión con el servidor de emparejamiento. Revisa tu internet.',
  'server-error': () => 'El servidor de emparejamiento no responde. Prueba otra vez en un rato.',
  'socket-error': () => 'No hay conexión con el servidor de emparejamiento. Revisa tu internet.',
  'socket-closed': () => 'Se cerró la conexión con el servidor de emparejamiento.',
  'browser-incompatible': () => 'Este navegador no permite jugar online (WebRTC desactivado).',
  'webrtc': () => 'La conexión directa ha fallado: tu red puede estar bloqueando WebRTC.',
  'ssl-unavailable': () => 'El juego online necesita HTTPS.',
};
let peerLib = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerLib) return peerLib;
  peerLib = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = './vendor/peerjs.min.js?v=6';
    s.onload = () => window.Peer ? res(window.Peer) : rej(new Error('PeerJS no cargó'));
    s.onerror = () => { peerLib = null; rej(new Error('No se pudo cargar PeerJS')); };
    document.head.appendChild(s);
  });
  return peerLib;
}

// Transporte de pruebas: BroadcastChannel entre pestañas del mismo navegador (?net=local). Mismo protocolo que PeerJS.
class LocalLink {
  constructor(code, role, ev) {
    this.id = Math.random().toString(36).slice(2, 9); this.code = code; this.role = role; this.ev = ev; this.peerId = null;
    this.ch = new BroadcastChannel('twistdrive-room-' + code);
    this.ch.onmessage = e => this.rx(e.data);
  }
  rx(m) {
    if (!m || m.from === this.id) return;
    if (this.role === 'host') {
      if (m.sys === 'hello') { if (this.peerId && this.peerId !== m.from) { this.ch.postMessage({ sys: 'full', to: m.from, from: this.id }); return; } this.peerId = m.from; this.ch.postMessage({ sys: 'ack', to: m.from, from: this.id }); this.ev.open(); return; }
      if (m.sys === 'probe') { this.ch.postMessage({ sys: 'taken', to: m.from, from: this.id }); return; }
    } else {
      if (m.to !== this.id) return;
      if (m.sys === 'ack') { this.peerId = m.from; clearTimeout(this.to); this.ev.open(); return; }
      if (m.sys === 'full') { clearTimeout(this.to); this.ev.error('La sala ' + this.code + ' ya está llena.'); return; }
    }
    if (m.from !== this.peerId) return;
    if (m.sys === 'bye') { this.ev.close(); return; }
    if (m.d !== undefined) this.ev.data(m.d);
  }
  hello() { this.ch.postMessage({ sys: 'hello', from: this.id }); this.to = setTimeout(() => this.ev.error(ERR['peer-unavailable'](this.code)), 3000); }
  send(d) { this.ch.postMessage({ from: this.id, to: this.peerId, d }); }
  close() { try { this.ch.postMessage({ sys: 'bye', from: this.id }); this.ch.close(); } catch (e) { } }
}

export class Net {
  constructor(transport) {
    this.transport = transport === 'local' ? 'local' : 'peer';
    this.h = {}; this.peer = null; this.conn = null; this.link = null; this.open = false; this.role = null; this.code = '';
    this.lastRx = 0; this.hb = 0; this.closed = false; this.joinTO = 0; this.sent = 0; this.recv = 0;
  }
  on(ev, fn) { this.h[ev] = fn; return this; }
  emit(ev, ...a) { const f = this.h[ev]; if (f) try { f(...a); } catch (e) { console.warn(e); } }
  // eventos: status(texto), ready(code) sala creada, open() conectado con el otro jugador, data(msg), error(texto), lost(texto)
  _opened(conn) {
    this.open = true; this.lastRx = performance.now();
    clearTimeout(this.joinTO);
    clearInterval(this.hb);
    this.hb = setInterval(() => {
      if (!this.open) return;
      this.send({ t: 'hb' });
      if (performance.now() - this.lastRx > 6000) this._lost('Se ha perdido la conexión con tu amigo.');
    }, 1000);
    this.emit('open');
  }
  _rx(d) { this.lastRx = performance.now(); this.recv++; if (d && d.t === 'hb') return; if (d && d.t === 'bye') { this._lost('Tu amigo ha salido de la partida.'); return; } this.emit('data', d); }
  _lost(msg) { if (!this.open || this.closed) return; this.open = false; clearInterval(this.hb); this.emit('lost', msg); }
  _err(msg) { if (this.closed) return; clearTimeout(this.joinTO); this.emit('error', msg); }
  async host(tries = 0) {
    this.role = 'host'; this.code = randomCode();
    if (this.transport === 'local') {
      this.link = new LocalLink(this.code, 'host', { open: () => this._opened(), data: d => this._rx(d), close: () => this._lost('Tu amigo ha salido de la partida.'), error: m => this._err(m) });
      setTimeout(() => this.emit('ready', this.code), 50); return;
    }
    this.emit('status', 'Conectando con el servidor de emparejamiento…');
    let Peer; try { Peer = await loadPeer(); } catch (e) { this._err('No se pudo cargar el módulo de red. Recarga la página.'); return; }
    if (this.closed) return;
    const p = this.peer = new Peer(PREFIX + this.code, { debug: 0 });
    p.on('open', () => this.emit('ready', this.code));
    p.on('connection', c => {
      if (this.conn && this.conn.open) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; }
      this.conn = c; this._wire(c);
    });
    p.on('error', e => {
      if (e.type === 'unavailable-id' && tries < 4) { p.destroy(); this.host(tries + 1); return; }
      if (this.open && (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed')) return; // ya estamos en P2P: el broker da igual
      this._err((ERR[e.type] || (() => 'Error de red (' + e.type + ').'))(this.code));
    });
  }
  async join(code) {
    this.role = 'guest'; this.code = cleanCode(code);
    if (this.code.length !== 4) { this._err('El código de sala tiene 4 letras.'); return; }
    if (this.transport === 'local') {
      this.link = new LocalLink(this.code, 'guest', { open: () => this._opened(), data: d => this._rx(d), close: () => this._lost('Tu amigo ha salido de la partida.'), error: m => this._err(m) });
      this.link.hello(); return;
    }
    this.emit('status', 'Buscando la sala ' + this.code + '…');
    let Peer; try { Peer = await loadPeer(); } catch (e) { this._err('No se pudo cargar el módulo de red. Recarga la página.'); return; }
    if (this.closed) return;
    const p = this.peer = new Peer({ debug: 0 });
    p.on('open', () => {
      const c = this.conn = p.connect(PREFIX + this.code, { reliable: true, serialization: 'json' });
      this._wire(c);
      this.emit('status', 'Sala encontrada. Conectando directamente con tu amigo…');
      this.joinTO = setTimeout(() => { if (!this.open) this._err('No se pudo conectar con la sala ' + this.code + '. Puede que vuestra red bloquee WebRTC; probad con datos móviles u otra wifi.'); }, 15000);
    });
    p.on('error', e => {
      if (this.open && (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed')) return;
      this._err((ERR[e.type] || (() => 'Error de red (' + e.type + ').'))(this.code));
    });
  }
  _wire(c) {
    c.on('open', () => this._opened(c));
    c.on('data', d => { if (d && d.t === 'full') { this._err('La sala ' + this.code + ' ya está llena.'); return; } this._rx(d); });
    c.on('close', () => this._lost('Tu amigo se ha desconectado.'));
    c.on('error', () => this._lost('Se ha perdido la conexión con tu amigo.'));
  }
  send(o) {
    if (!this.open) return;
    this.sent++;
    try { if (this.link) this.link.send(o); else if (this.conn) this.conn.send(o); } catch (e) { }
  }
  close() {
    if (this.closed) return;
    try { if (this.open) this.send({ t: 'bye' }); } catch (e) { }
    this.closed = true; this.open = false; clearInterval(this.hb); clearTimeout(this.joinTO);
    const p = this.peer, c = this.conn, l = this.link;
    setTimeout(() => { try { if (c) c.close(); } catch (e) { } try { if (p) p.destroy(); } catch (e) { } try { if (l) l.close(); } catch (e) { } }, 120);
  }
}
