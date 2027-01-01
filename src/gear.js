// The training equipment as it looks. Shapes and sizes from photographs of club training grounds: a free-kick figure is one piece of moulded lime plastic, 1.86 m high,
// with a loop for a head, a chest full of holes between two solid bars and four thin legs that come together in a dark foot; poles, markers, ladder, low hurdles,
// pop-up goals and a net full of balls. Everything of one kind is a single draw call. What it does is in props.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { COL } from './props.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), MAX = { dummy: 14, pole: 34, cone: 10, disc: 48, ladder: 2, hurdle: 8, goal: 4, balls: 6, bag: 6 };
const tube = (P, r, n = P.length * 3, closed = false, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p)), closed, 'centripetal'), n, r, sides, closed), box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const join = (L) => { const g = mergeGeometries(L.map((q) => { const o = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(o.attributes)) if (!/position|normal|uv/.test(k)) o.deleteAttribute(k); return o; })); for (const q of L) q.dispose(); return g; };
const paint = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
/** the chest: honeycomb between solid edges and two solid bars, and a plain strip across the top */
const chest = () => paint(256, 320, (x) => { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(2, 2, 252, 316, 34); x.fill(); x.globalCompositeOperation = 'destination-out'; const bar = [[16, 78], [96, 160], [178, 240]]; for (let r = 0; r < 20; r++) for (let c = 0; c < 20; c++) { const y = 62 + r * 13, u = 12 + c * 15 + (r % 2) * 7.5; if (y > 300 || !bar.some(([a, b]) => u > a + 5 && u < b - 5)) continue; x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(u + Math.cos(k * 1.0472 + .5236) * 6.3, y + Math.sin(k * 1.0472 + .5236) * 6.3); x.fill(); } });
const mesh = () => paint(64, 64, (x) => { x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(0, 0, 64, 64); }, true);

function parts(ballMap) {
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: .56, ...o }), tint = std({}), dark = std({ color: '#15171b', roughness: .8 }), white = std({ color: '#f4f6f8', roughness: .5 }), net = mesh(), vest = chest();
  const netting = new THREE.MeshStandardMaterial({ map: net, alphaTest: .32, side: THREE.DoubleSide, roughness: .9 }), nylon = new THREE.MeshStandardMaterial({ map: net, color: '#23262c', alphaTest: .32, side: THREE.DoubleSide, roughness: .9 }), ball = new THREE.MeshStandardMaterial({ map: ballMap || null, roughness: .45 });
  // the figure stands across the z axis and looks down the x axis
  const loop = [[0, 1.5, .035], [0, 1.6, .034], ...Array.from({ length: 9 }, (_, i) => { const a = -1.25 + i * (2 * 1.25 + Math.PI) / 8; return [0, 1.735 + Math.sin(a) * .108, Math.cos(a) * .098]; }), [0, 1.6, -.034], [0, 1.5, -.035]];
  const leg = (a, b, c) => tube([[0, .93, a], [0, .68, b], [0, .36, c * 1.06], [0, .05, c]], .0155, 12), side = (s) => tube([[0, .92, .238 * s], [0, 1.2, .25 * s], [0, 1.44, .245 * s], [0, 1.515, .19 * s], [0, 1.52, 0]], .013, 14);
  const figure = join([tube(loop, .0165, 40), side(1), side(-1), tube([[0, .92, -.238], [0, .905, 0], [0, .92, .238]], .013, 6), leg(.215, .2, .135), leg(-.215, -.2, -.135), leg(.085, .07, .05), leg(-.085, -.07, -.05), box(.045, .05, .33, 0, .045, 0)]);
  const body = new THREE.PlaneGeometry(.49, .62); body.rotateY(Math.PI / 2); body.translate(0, 1.21, 0);
  const foot = new THREE.CylinderGeometry(.1, .1, .36, 3, 1); foot.rotateX(Math.PI / 2); foot.rotateZ(Math.PI / 2); foot.scale(1, .42, 1); foot.translate(0, .02, 0);
  const cup = (R, r, h) => new THREE.LatheGeometry([[R, 0], [R * .96, h * .12], [r * 1.04, h * .94], [r, h], [r * .7, h * .97]].map(([a, b]) => new THREE.Vector2(a, b)), 18), sph = (x, y, z, k) => { const g = new THREE.SphereGeometry(.125, 16, 12); g.rotateX(k * 1.7); g.rotateY(k * 2.9); g.translate(x, y, z); return g; };
  const W = .75, H = 1, D = .7, bar = (...P) => tube(P, .026, P.length * 5), pane = (a, b, c, d, u, v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2)); g.computeVertexNormals(); return g; };
  const heap = [[0, .12, 0], [.25, .12, .04], [.1, .12, .24], [-.17, .12, .2], [-.22, .12, -.1], [.06, .12, -.25], [.04, .32, .02], [.18, .31, .16], [-.1, .31, .08]], M = (geo, mat, o = {}) => ({ geo, mat, ...o });
  return { tex: [net, vest], kinds: {
    dummy: [M(figure, tint, { c: 1 }), M(body, std({ map: vest, alphaTest: .5, side: THREE.DoubleSide }), { c: 1 }), M(foot, dark)],
    pole: [M(join([new THREE.CylinderGeometry(.021, .021, 1.38, 8).translate(0, .91, 0)]), tint, { c: 1 }), M(join([new THREE.CylinderGeometry(.021, .014, .22, 8).translate(0, .11, 0), new THREE.CylinderGeometry(.0225, .0225, .05, 8).translate(0, 1.42, 0)]), dark)],
    cone: [M(join([new THREE.CylinderGeometry(.022, .096, .29, 16).translate(0, .16, 0), box(.27, .022, .27, 0, .011, 0)]), tint, { c: 1 }), M(new THREE.CylinderGeometry(.049, .071, .085, 16, 1, true).translate(0, .175, 0), white)],
    disc: [M(cup(.125, .055, .06), std({ side: THREE.DoubleSide }), { c: 1 })],
    ladder: [M(join(Array.from({ length: 10 }, (_, i) => box(.045, .008, .46, -2.1 + i * .467, .016, 0))), tint, { c: 1 }), M(join([box(4.34, .006, .028, 0, .012, .24), box(4.34, .006, .028, 0, .012, -.24)]), dark)],
    hurdle: [M(join([tube([[-.16, .015, .25], [.02, .02, .25], [.03, .12, .25], [.03, .225, .245], [.03, .24, .2], [.03, .24, 0], [.03, .24, -.2], [.03, .225, -.245], [.03, .12, -.25], [.02, .02, -.25], [-.16, .015, -.25]], .0135, 44)]), tint, { c: 1 })],
    goal: [M(join([bar([0, 0, -W], [0, H / 2, -W], [0, H - .02, -W]), bar([0, 0, W], [0, H / 2, W], [0, H - .02, W]), box(.05, .05, W * 2 + .05, 0, H, 0), bar([0, .02, -W], [D / 2, .02, -W], [D, .02, -W]), bar([0, .02, W], [D / 2, .02, W], [D, .02, W]), box(.04, .04, W * 2, D, .02, 0), bar([0, H, -W], [D * .55, H * .55, -W], [D, .02, -W]), bar([0, H, W], [D * .55, H * .55, W], [D, .02, W])]), white), M(join([pane([0, H, -W], [0, H, W], [D, 0, W], [D, 0, -W], 15, 12), pane([0, 0, W], [D, 0, W], [0, H, W], [0, H, W], 7, 10), pane([0, 0, -W], [D, 0, -W], [0, H, -W], [0, H, -W], 7, 10)]), netting)],
    balls: [M(join([[0, 0], [.31, .12], [.14, -.3], [-.35, .2], [-.2, -.42], [.5, -.25]].map(([x, z], i) => sph(x, .125, z, i + 1))), ball)],
    bag: [M(join(heap.map((p, i) => sph(...p, i + 1))), ball), M(new THREE.SphereGeometry(.42, 16, 9, 0, Math.PI * 2, 0, Math.PI * .5).scale(1, 1.12, 1).translate(.02, 0, .02), nylon)],
  } };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _y = new THREE.Quaternion(), _a = new THREE.Vector3(), _p = new THREE.Vector3(), _o = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
export class Gear {
  constructor(scene, ballMap) {
    this.scene = scene; this.P = null; const { kinds, tex } = parts(ballMap); this.tex = tex; this.kinds = {}; for (const k in kinds) { this.kinds[k] = kinds[k].map(({ geo, mat, c }) => { const m = new THREE.InstancedMesh(geo, mat, MAX[k]); m.count = 0; m.castShadow = k !== 'ladder'; m.receiveShadow = true; m.frustumCulled = false; m.tinted = !!c; if (c) for (let i = 0; i < MAX[k]; i++) m.setColorAt(i, _c.set('#fff')); scene.add(m); return m; }); }
    const u = this.kinds.bag[1].geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 22, u.getY(i) * 12);
  }
  /** one thing where it stands, leaning as far as it has been pushed */
  put(k, i, p) { const l = Math.hypot(p.tx, p.tz); _y.setFromAxisAngle(UP, p.a); if (l > 1e-4) { _q.setFromAxisAngle(_a.set(p.tz / l, 0, -p.tx / l), l); _y.premultiply(_q); } _m.compose(_p.set(p.x, 0, p.z), _y, _o); for (const m of this.kinds[k]) { m.setMatrixAt(i, _m); m.instanceMatrix.needsUpdate = true; } }
  update(P) {
    if (P !== this.P) { this.P = P; const n = {}; this.live = []; for (const p of P || []) { const i = n[p.k] = (n[p.k] ?? -1) + 1; if (i >= MAX[p.k]) { n[p.k]--; continue; } this.put(p.k, i, p); for (const m of this.kinds[p.k]) if (m.tinted) { m.setColorAt(i, _c.set(COL[p.c] || p.c)); m.instanceColor.needsUpdate = true; } if (p.S && p.k !== 'goal') this.live.push([p, i, false]); } for (const k in this.kinds) for (const m of this.kinds[k]) { m.count = (n[k] ?? -1) + 1; m.visible = m.count > 0; } return; }
    if (P) for (const q of this.live) if (q[0].on || q[2]) { q[2] = q[0].on; this.put(q[0].k, q[1], q[0]); }
  }
  dispose(retire) { const S = new Set(); for (const k in this.kinds) for (const m of this.kinds[k]) { this.scene.remove(m); m.geometry.dispose(); S.add(m.material); m.dispose(); } for (const m of S) retire(m); for (const t of this.tex) t.dispose(); }
}
