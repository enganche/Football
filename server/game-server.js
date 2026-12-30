// The little server behind online play and the shared boards. It runs inside Vite, both `npm run dev` and `npm run preview`.
//   ws  /room        one socket per tab: who is in which room and what each one last said ("presence")
//   http /api/board  shared lists (daily challenge, friends' squads), kept in .data/boards.json
import { WebSocketServer } from 'ws';
import { mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve } from 'node:path';

const COLLS = new Set(['squads', 'daily']), MAX_DOC = 32 * 1024, MAX_DOCS = 500, MAX_MSG = 64 * 1024, MAX_ROOMS = 4;
const okRoom = (r) => typeof r === 'string' && /^[a-z0-9-]{1,24}$/.test(r), okId = (s) => typeof s === 'string' && /^[a-z0-9][\w-]{5,39}$/i.test(s);
const plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
/** a page on another site must not be able to talk to the game through the visitor's browser */
const sameSite = (req) => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };

function boards(root) {
  const dir = resolve(root, '.data'), file = resolve(dir, 'boards.json'); let D = {}, timer = null;
  try { D = JSON.parse(readFileSync(file, 'utf8')) || {}; } catch {}
  const store = () => { clearTimeout(timer); timer = setTimeout(() => { try { mkdirSync(dir, { recursive: true }); writeFileSync(file + '.tmp', JSON.stringify(D)); renameSync(file + '.tmp', file); } catch (e) { console.warn('[chin-muoi] boards not saved:', e.message); } }, 400); };
  return (req, res, next) => {
    const m = /^\/api\/board\/(\w+)(?:\/([\w-]+))?\/?(?:\?.*)?$/.exec(req.url || ''); if (!m) return next();
    const send = (code, body) => { res.statusCode = code; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(body)); };
    const [, coll, id] = m; if (!COLLS.has(coll)) return send(404, { error: 'no such list' }); if (!sameSite(req)) return send(403, { error: 'other site' }); const C = Object.hasOwn(D, coll) ? D[coll] : (D[coll] = {});
    if (req.method === 'GET' && !id) return send(200, Object.entries(C).map(([k, d]) => ({ id: k, d })));
    if (!okId(id)) return send(400, { error: 'bad id' });
    if (req.method === 'DELETE') { delete C[id]; store(); return send(200, { ok: true }); }
    if (req.method !== 'PUT') return send(405, { error: 'method' });
    let s = '', big = false; req.setEncoding('utf8'); req.on('data', (c) => { if (big) return; s += c; if (s.length > MAX_DOC) { big = true; send(413, { error: 'too large' }); } });
    req.on('end', () => { if (big) return; let d; try { d = JSON.parse(s); } catch { return send(400, { error: 'not json' }); } if (!plain(d)) return send(400, { error: 'not an object' }); if (!Object.hasOwn(C, id) && Object.keys(C).length >= MAX_DOCS) return send(409, { error: 'list is full' }); C[id] = d; store(); send(200, { ok: true }); });
  };
}

function rooms(http) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_MSG }), R = new Map(); let n = 0;
  http.on('upgrade', (req, sock, head) => { let path = ''; try { path = new URL(req.url, 'http://x').pathname; } catch {} if (path !== '/room') return; if (!sameSite(req)) return sock.destroy(); wss.handleUpgrade(req, sock, head, (ws) => join(ws)); });
  const cast = (room, msg, not) => { const s = JSON.stringify(msg); for (const [, c] of room) if (c.ws !== not && c.ws.readyState === 1) { if (msg.t === 'p' && c.ws.bufferedAmount > 256 * 1024) continue; c.ws.send(s); } };
  function join(ws) {
    const id = 'p' + (++n).toString(36) + Math.random().toString(36).slice(2, 8), mine = new Set(); ws.alive = true; ws.on('pong', () => { ws.alive = true; }); ws.send(JSON.stringify({ t: 'hi', id }));
    const out = (r) => { const room = R.get(r); mine.delete(r); if (!room || !room.delete(id)) return; if (!room.size) R.delete(r); else cast(room, { t: 'out', r, id }); };
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; } if (!plain(m) || !okRoom(m.r)) return;
      if (m.t === 'in') { if (mine.size >= MAX_ROOMS && !mine.has(m.r)) return; let room = R.get(m.r); if (!room) R.set(m.r, room = new Map()); if (!room.has(id)) { room.set(id, { ws, d: {} }); mine.add(m.r); cast(room, { t: 'in', r: m.r, id, d: {} }, ws); } ws.send(JSON.stringify({ t: 'all', r: m.r, L: [...room].map(([k, c]) => [k, c.d]) })); return; }
      const room = R.get(m.r), me = room && room.get(id); if (!me) return;
      if (m.t === 'out') out(m.r); else if (m.t === 'p' && plain(m.d)) { for (const k of Object.keys(m.d).slice(0, 24)) if (k === '__proto__') continue; else if (m.d[k] === null) delete me.d[k]; else me.d[k] = m.d[k]; cast(room, { t: 'p', r: m.r, id, d: m.d }, ws); }
    });
    ws.on('close', () => { for (const r of [...mine]) out(r); }); ws.on('error', () => {});
  }
  const beat = setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 15000); beat.unref(); http.on('close', () => { clearInterval(beat); wss.close(); });
}

export function gameServer() {
  const attach = (server) => { server.middlewares.use(boards(server.config.root)); if (server.httpServer) rooms(server.httpServer); };
  return { name: 'chin-muoi-server', configureServer: attach, configurePreviewServer: attach };
}
