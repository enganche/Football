// Saves: one versioned record per mode, kept in this browser, with a spare of the previous save.
import { board as shared, uid } from './platform.js';
const PRE = 'chinmuoi.save.', NAMES = ['mgr', 'pro', 'comp', 'club', 'misc'], mem = {}, last = {}; let NET = false;
const get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
/** step-by-step upgrades: MIGRATE[n] turns version n into n + 1 */
const MIGRATE = {}, VERSION = 1; const valid = (r) => { if (!r || typeof r !== 'object' || !r.t || r.d === undefined) return null; let v = r.v || 1; if (v > VERSION) return null; while (v < VERSION) { r = { ...r, d: MIGRATE[v](r.d) }; v++; } return { ...r, v }; };
for (const n of NAMES) { const r = valid(get(PRE + n)) || valid(get(PRE + n + '.bak')); mem[n] = r ? r.d : null; last[n] = r ? r.t : 0; }
export const save = {
  get: (n) => mem[n], online: () => NET,
  set(n, d) { mem[n] = d; const s = JSON.stringify({ v: VERSION, t: last[n] = Math.max(Date.now(), last[n] + 1), d }); const old = get(PRE + n); if (old && old.d) put(PRE + n + '.bak', JSON.stringify(old)); put(PRE + n, s); },
  /** shared lists on the game server: friends' squads and the daily board. Each player writes only his own entry. */
  async board(coll, make) { if (!NET) return null; try { const me = uid(); return (await make(shared.query(coll)).get()).map((r) => ({ id: r.id, me: r.id === me, ...r.d })); } catch (e) { console.warn('board', e && e.message); return null; } },
  async publish(coll, d) { if (!NET) return false; try { await shared.put(coll, d); return true; } catch (e) { console.warn('board', e && e.message); return false; } },
  async withdraw(coll) { try { await shared.drop(coll); return true; } catch { return false; } },
  /** is there a game server behind this page? Without one the game simply plays offline */
  async connect() { try { await shared.list('daily'); NET = true; } catch { NET = false; } },
};
