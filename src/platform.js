// What used to come from the page host: a live room for online play and shared lists. Both now talk to the Vite server (server/game-server.js).
// Everything here may be missing (a plain static copy of the game): callers get null and the game carries on offline.
const KEY = 'chinmuoi.uid', later = (ms, v) => new Promise((ok) => setTimeout(ok, ms, v));
/** a random name tag for this browser, so that a player can replace his own entry in a shared list */
export function uid() { let id = null; try { id = localStorage.getItem(KEY); if (!id) { id = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(36).padStart(2, '0')).join(''); localStorage.setItem(KEY, id); } } catch {} return id; }

class Room {
  constructor(link, name) { this.link = link; this.name = name; this.P = new Map(); this.L = []; this.D = []; }
  peers() { return [...this.P].map(([peer, presence]) => ({ peer, presence, sameTab: peer === this.link.id })); }
  onPeers(cb, dead) { this.L.push(cb); if (dead) this.D.push(dead); }
  /** merge into what the others see of me; null removes a key */
  presence(d) { const me = this.P.get(this.link.id); if (me) for (const k in d) if (d[k] === null) delete me[k]; else me[k] = d[k]; return this.link.send({ t: 'p', r: this.name, d }) ? Promise.resolve() : Promise.reject(new Error('offline')); }
  leave() { this.link.rooms.delete(this.name); this.link.send({ t: 'out', r: this.name }); return Promise.resolve(); }
  tell() { for (const f of this.L) f(); } lost() { this.P.clear(); for (const f of this.D) f(); }
}
class Link {
  constructor() { this.rooms = new Map(); this.id = null; this.C = []; this.dead = []; this.wait = new Map(); this.up = false; this.tries = 0; }
  send(m) { if (!this.ws || this.ws.readyState !== 1) return false; if (m.t === 'p' && m.d.s && this.ws.bufferedAmount > 128 * 1024) return true; this.ws.send(JSON.stringify(m)); return true; }
  open() {
    return new Promise((ok) => {
      let ws; try { const u = new URL('/room', location.href); u.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'; ws = this.ws = new WebSocket(u); } catch { return ok(false); }
      ws.onmessage = (e) => {
        let m; try { m = JSON.parse(e.data); } catch { return; }
        if (m.t === 'hi') { this.id = m.id; this.up = true; this.tries = 0; for (const f of this.C) f(true); ok(true); return; } const R = this.rooms.get(m.r); if (!R) return;
        if (m.t === 'all') { R.P = new Map(m.L); const w = this.wait.get(m.r); if (w) { this.wait.delete(m.r); w(R); } R.tell(); }
        else if (m.t === 'in') { R.P.set(m.id, m.d); R.tell(); } else if (m.t === 'out') { R.P.delete(m.id); R.tell(); }
        else if (m.t === 'p') { const p = R.P.get(m.id); if (!p) return; let news = false; for (const k in m.d) { if (k !== 's' && k !== 'i') news = true; if (m.d[k] === null) delete p[k]; else p[k] = m.d[k]; } if (news) R.tell(); }
      };
      ws.onclose = () => { ok(false); if (!this.up) return; this.up = false; for (const R of [...this.rooms.values()]) if (R !== this.lobby) R.lost(); this.rooms.clear(); for (const f of this.C) f(false); this.back(); }; ws.onerror = () => {};
    });
  }
  /** the server went away: try again quietly, then tell the lobby it is over */
  async back() { while (this.tries++ < 6) { await later(600 * this.tries); if (await this.open()) { this.lobby.P.clear(); this.rooms.set('lobby', this.lobby); this.send({ t: 'in', r: 'lobby' }); return; } } for (const f of this.dead) f(); }
  join(name) { if (!okName(name)) return Promise.reject(new Error('name')); const R = new Room(this, name); this.rooms.set(name, R); if (!this.send({ t: 'in', r: name })) return Promise.reject(new Error('offline')); return Promise.race([new Promise((ok) => this.wait.set(name, ok)), later(5000).then(() => { throw new Error('timeout'); })]); }
}
const okName = (n) => /^[a-z0-9-]{1,24}$/.test(n);
/** the meeting point every open page shares, or null when there is no game server */
export async function room() {
  if (typeof WebSocket === 'undefined') return null; const L = new Link(); if (!await Promise.race([L.open(), later(4000, false)])) return null; L.lobby = await L.join('lobby').catch(() => null); if (!L.lobby) return null; const B = L.lobby;
  return { peers: () => B.peers(), presence: (d) => B.presence(d), onPeers: (cb, dead) => B.onPeers(cb, dead), onConnection: (cb, dead) => { L.C.push(cb); if (dead) L.dead.push(dead); cb(L.up); }, join: (n) => L.join(n) };
}

const url = (c, id) => `/api/board/${c}${id ? '/' + id : ''}`;
async function ask(u, o) { const r = await fetch(u, o); if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) throw new Error('board ' + r.status); return r.json(); }
/** shared lists. Filters and order are worked out here: the lists are short. */
export const board = {
  list: (coll) => ask(url(coll)), put: (coll, d) => ask(url(coll, uid()), { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(d) }), drop: (coll) => ask(url(coll, uid()), { method: 'DELETE' }),
  query(coll) { const F = []; let O = null, N = 1e9; const q = { where(k, op, v) { F.push([k, v]); return q; }, orderBy(k, dir) { O = [k, dir === 'desc' ? -1 : 1]; return q; }, limit(n) { N = n; return q; }, async get() { let L = (await board.list(coll)).filter((r) => F.every(([k, v]) => r.d[k] === v)); if (O) L.sort((a, b) => (a.d[O[0]] > b.d[O[0]] ? 1 : a.d[O[0]] < b.d[O[0]] ? -1 : 0) * O[1]); return L.slice(0, N); } }; return q; },
};
