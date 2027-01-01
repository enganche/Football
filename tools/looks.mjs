// node tools/looks.mjs [sec=45] [lv=0,1] [src=folder of another copy of src] [goals=1] : how the men look while a match is played, without a screen.
// Dresses all 22 in their figures, as the picture does, and watches two things: a boot that is on the grass must not move over it, and nobody stands there with both arms straight out.
// goals=1: nothing but celebrations. Shares the work between threads.
import { Worker, isMainThread, parentPort, workerData as W } from 'node:worker_threads'; import { cpus } from 'node:os'; import { pathToFileURL } from 'node:url'; import { join, resolve } from 'node:path'; import { readFileSync } from 'node:fs';
import { Thumb, engine } from './duels.mjs';
const DT = 1 / 60, hyp = Math.hypot;
export async function wardrobe(src) {
  const url = (f) => src ? pathToFileURL(join(src, f)).href : new URL('../src/' + f, import.meta.url).href, had = globalThis.fetch; globalThis.fetch = async (u) => ({ ok: true, text: async () => readFileSync(new URL('../public/' + u, import.meta.url), 'utf8') });
  const M = await import(url('player-model.js')), THREE = await import('three'), { poseOf } = await import(new URL('../src/pose.js', import.meta.url).href); await M.loadPlayerAssets(); globalThis.fetch = had; return { ...M, THREE, poseOf };
}
/** one figure for every man, moved along with the match */
export function troupe({ Rig, BONE, THREE, poseOf }, m) {
  const q = {}, v = new THREE.Vector3(), all = m.teams.flatMap((T) => T.players), R = new Map(all.map((p) => [p, { r: new Rig({ map: null, hairStyle: 'crop', scale: 1 }), was: null }])), B = BONE, at = (r, b) => { v.setFromMatrixPosition(r.bones[b].matrixWorld); return [v.x, v.y, v.z]; }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = hyp(...a) || 1; return a.map((x) => x / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** each: (p, {skid: m/s of the boot that should stand, or null; tee: both arms straight out; why: what he is doing}) */
  return (each) => {
    for (const p of all) {
      const e = R.get(p), r = e.r; if (p.off) { p.anims.length = 0; e.was = null; continue; } for (const [n, o] of p.anims) r.play(n, o); p.anims.length = 0;
      r.update(DT, poseOf(q, p, m.ball, p.x, p.z, p.yaw)); r.root.position.set(p.x, p.y, p.z); r.root.rotation.set(0, p.yaw, 0); r.root.updateMatrixWorld(true);
      const a = r.act, hips = at(r, B.hips), now = [[B.footL, B.toeL], [B.footR, B.toeR]].map(([f, t]) => [at(r, f), at(r, t)]), was = e.was; e.was = now; let skid = null;
      if (was && hips[1] > .62 && p.y < .02) for (let k = 0; k < 2; k++) { const low = Math.min(now[k][0][1] - .085, now[k][1][1] - .02); if (low > .035) continue; const sp = hyp(p.vx, p.vz); if (sp > .3 && ((now[k][0][0] - was[k][0][0]) * p.vx + (now[k][0][2] - was[k][0][2]) * p.vz) / sp / DT - sp > .6) continue; /* a low boot on its way forward is not standing */ const d = Math.min(...[0, 1].map((j) => hyp(now[k][j][0] - was[k][j][0], now[k][j][2] - was[k][j][2]))) / DT; if (d < 40) skid = skid === null ? d : Math.min(skid, d); }
      const A = [['armL', 'foreL', 'handL'], ['armR', 'foreR', 'handR']].map((n) => n.map((b) => at(r, B[b]))), U = A.map(([s, el]) => unit(sub(el, s))), F = A.map(([, el, h]) => unit(sub(h, el))), ax = unit(sub(A[0][0], A[1][0])); const tee = Math.abs(U[0][1]) < .42 && Math.abs(U[1][1]) < .42 && dot(U[0], ax) > .8 && dot(U[1], ax) < -.8 && dot(U[0], F[0]) > .75 && dot(U[1], F[1]) > .75;
      each(p, { skid, tee, r, why: (a ? a.name.replace(/M$/, '') + (a.mask ? '*' : '') : '-') + ' ' + (p.over || '') }, hyp(p.vx, p.vz));
    }
  };
}
if (!isMainThread && W && W.looks) {
  const E = await engine(W.src), D = await wardrobe(W.src), out = { min: 0, tee: {}, skid: {}, men: 0 }, bin = (v) => v < .15 ? '0' : v < 1 ? '0-1' : v < 2.2 ? '1-2' : v < 3.6 ? '2-3.6' : v < 5.5 ? '3.6-5.5' : '5.5+';
  for (let n = W.at; Date.now() < W.until; n += W.of) {
    const m = new E.Match({ teams: [E.TEAMS[n % 8], E.TEAMS[(n + 1 + (n >> 3) % 7) % 8]], controllers: [n % 3 ? new Thumb() : null, null], level: W.lvs[n % W.lvs.length], minutes: 3, surface: 'normal', injuries: false }), look = troupe(D, m); if (m.phase === 'intro') m.phase = 'restart'; let gt = 0, kt = 9;
    for (let t = 0, c = 0; m.phase !== 'full' && Date.now() < W.until; t += DT) {
      if (W.goals && m.phase === 'play' && m.pt > .4) { const T = m.teams[c++ % 2], p = T.players[6 + c % 5], d = T.dir; for (const q of T.players) if (q.k) { q.x = d * (30 + q.k % 4 * 4); q.z = (q.k - 5) * 5; } p.x = d * 42; p.z = (c % 7 - 3) * 3; p.vx = d * 6; p.vz = 0; p.yaw = d > 0 ? Math.PI / 2 : -Math.PI / 2; m.ball.place(d * 53, .5, 1); m.owner = null; m.shot = { T, by: p, t: m.t }; m.goal(T, m.opp(T)); }
      m.update(DT); m.events = []; if (m.phase === 'half' && m.pt > 1) m.startSecond(); if (m.phase === 'goal' && m.pt > 7) m.afterGoal(); if (m.phase === 'dead' || m.phase === 'restart') kt = 0; else kt += DT; out.min += DT / 60;
      look((p, e, v) => { out.men += DT; const ph = m.phase === 'play' ? (p.k === 0 ? kt < 3 ? 'TM sau phát bóng' : 'thủ môn' : 'trong trận') : m.phase, key = `${ph} | ${e.why} | ${p.act ? p.act.type : ''} | ${p.stance} | ${bin(v)}`; if (e.tee) out.tee[`${ph} | ${e.why} | ${p.act ? p.act.type : ''}`] = (out.tee[`${ph} | ${e.why} | ${p.act ? p.act.type : ''}`] || 0) + DT; if (e.skid !== null) { const s = out.skid[key] || (out.skid[key] = [0, 0, 0]); s[0] += DT; if (e.skid > .45) { s[1] += DT; s[2] += e.skid * DT; } } });
    }
  } parentPort.postMessage(out);
} else if (isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const A = Object.fromEntries(process.argv.slice(2).map((q) => q.split('='))), sec = +(A.sec || 45), src = A.src ? resolve(A.src) : '', lvs = (A.lv || '0,1').split(',').map(Number), nw = Math.max(1, Math.min(+(A.nw || 6), cpus().length - 2)), S = { min: 0, men: 0, tee: {}, skid: {} };
  await Promise.all(Array.from({ length: nw }, (_, at) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { looks: 1, src, lvs, at, of: nw, goals: !!A.goals, until: Date.now() + sec * 1000 } }); w.on('error', no); w.on('message', (o) => { S.min += o.min; S.men += o.men; for (const k in o.tee) S.tee[k] = (S.tee[k] || 0) + o.tee[k]; for (const k in o.skid) { const s = S.skid[k] || (S.skid[k] = [0, 0, 0]); o.skid[k].forEach((x, i) => { s[i] += x; }); } ok(); }); })));
  const sum = (o, f = (x) => x) => Object.values(o).reduce((a, b) => a + f(b), 0), top = +(A.top || 24); console.log(`${S.min.toFixed(1)} phút trận, ${S.men.toFixed(0)} giây cầu thủ\n\nTAY CHỮ T: ${(sum(S.tee) / S.min).toFixed(2)} giây cầu thủ mỗi phút trận`); for (const [k, v] of Object.entries(S.tee).sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`  ${(v / S.min).toFixed(3).padStart(7)}  ${k}`);
  console.log(`\nTRƯỢT CHÂN (chân chạm cỏ mà đi trên 0,45 m/s): ${(100 * sum(S.skid, (s) => s[1]) / sum(S.skid, (s) => s[0])).toFixed(1)}% thời gian có chân chạm cỏ, ${(sum(S.skid, (s) => s[2]) / S.min).toFixed(1)} m mỗi phút trận\n  m/phút  tỉ lệ  tốc độ  giai đoạn | hình | hành động | thế đứng | vận tốc`); const G = {}; for (const [k, s] of Object.entries(S.skid)) { const g = G[k.split(' |')[0]] ||= [0, 0, 0]; s.forEach((x, i) => { g[i] += x; }); } const line = ([k, s]) => console.log(`  ${(s[2] / S.min).toFixed(2).padStart(6)}  ${(100 * s[1] / s[0]).toFixed(0).padStart(4)}%  ${(s[2] / (s[1] || 1)).toFixed(1).padStart(5)}  ${k}`); Object.entries(G).sort((a, b) => b[1][2] - a[1][2]).forEach(line); console.log(''); Object.entries(S.skid).sort((a, b) => b[1][2] - a[1][2]).slice(0, top).forEach(line);
}
