// Picture settings: ready-made levels, single switches on top of them, and the light pass that some switches need.
import * as THREE from 'three';
import { Cine } from './cine.js';
const RES = [.8, 1, 1.5, 2, 3], SHADOW = [0, 1024, 2048, 4096], CROWD = [0, .35, .6, 1], BODY = [{ tex: 256, hi: 0, hiMax: 0 }, { tex: 512, hi: 12, hiMax: 3 }, { tex: 1024, hi: 24, hiMax: 9 }, { tex: 1024, hi: 70, hiMax: 24 }];
/** everything a strong machine can add. The four levels people already use leave all of it off, so their picture stays as it was */
const NO = { pbr: 0, turf: 0, flood: 0, ao: 0, stand: 0, tint: 0, sharp: 0, dof: 0, drag: 0 };
export const NEW = Object.keys(NO);
export const PRE = {
  low: { res: 1, aa: 0, shadow: 0, body: 0, crowd: 1, glow: 0, film: 0, wave: 0, paper: 0, led: 0, ...NO },
  mid: { res: 2, aa: 1, shadow: 1, body: 1, crowd: 2, glow: 0, film: 0, wave: 1, paper: 1, led: 1, ...NO },
  high: { res: 3, aa: 1, shadow: 2, body: 2, crowd: 3, glow: 1, film: 1, wave: 1, paper: 1, led: 1, ...NO },
  ultra: { res: 4, aa: 1, shadow: 3, body: 3, crowd: 3, glow: 1, film: 1, wave: 1, paper: 1, led: 1, ...NO },
  max: { res: 4, aa: 1, shadow: 3, body: 3, crowd: 3, glow: 1, film: 1, wave: 1, paper: 1, led: 1, pbr: 1, turf: 2, flood: 1, ao: 1, stand: 1, tint: 1, sharp: 1, dof: 1, drag: 1 },
};
export const LV = { auto: 'Tự động', low: 'Thấp', mid: 'Trung bình', high: 'Cao', ultra: 'Rất cao', max: 'Điện ảnh', custom: 'Tùy chỉnh' };
const four = ['Thấp', 'Vừa', 'Cao', 'Rất cao'];
/** id: [name, choices (none = on/off), what it does] */
export const ITEM = {
  res: ['Độ phân giải', ['Rất thấp', 'Thấp', 'Vừa', 'Cao', 'Nét nhất'], 'Số điểm ảnh được vẽ. Ảnh hưởng tới độ mượt nhiều nhất, nên hạ mục này trước khi máy bị giật.'],
  aa: ['Khử răng cưa', null, 'Làm mịn các cạnh chéo như vạch sân, lưới và cột dọc.'],
  shadow: ['Bóng đổ', ['Tắt', ...four.slice(0, 3)], 'Bóng của cầu thủ và mái khán đài trên mặt cỏ. Khi tắt, mỗi cầu thủ còn một vệt tối dưới chân.'],
  body: ['Chi tiết cầu thủ', four, 'Độ nét của áo, khuôn mặt và số cầu thủ được dựng bằng lưới chi tiết.'],
  crowd: ['Khán giả', ['Không', 'Thưa', 'Vừa', 'Đông'], 'Số người ngồi trên khán đài.'],
  glow: ['Quầng sáng đèn', null, 'Ánh sáng tỏa quanh dàn đèn, bảng điện tử và mái sân. Rõ nhất vào buổi tối.'],
  film: ['Màu truyền hình', null, 'Tăng tương phản, màu đậm hơn và tối nhẹ ở bốn góc như hình phát sóng.'],
  wave: ['Khán giả chuyển động', null, 'Khán giả nhún nhảy và bật dậy khi có bàn thắng.'],
  paper: ['Pháo giấy', null, 'Giấy màu tung từ khán đài sau bàn thắng.'],
  led: ['Bảng quảng cáo chạy', null, 'Bảng điện tử quanh sân cuộn chữ.'],
  pbr: ['Chất liệu da và áo', null, 'Áo có nếp gấp và độ bóng của vải, da bắt sáng tự nhiên, giày, bóng và cột dọc phản chiếu sân.'],
  turf: ['Cỏ nổi khối', ['Tắt', 'Mặt cỏ', 'Từng ngọn'], 'Mặt cỏ có vân lá, mảng đậm nhạt và vạch sơn lẫn trong cỏ. Mức Từng ngọn dựng lá cỏ đứng khi máy quay xuống sát sân.'],
  flood: ['Đèn bốn góc sân', null, 'Trận buổi tối: mỗi cầu thủ có bốn bóng mờ tỏa ra bốn phía như dưới dàn đèn thật. Cần bật Bóng đổ.'],
  ao: ['Bóng tiếp xúc', null, 'Vùng tối nhẹ dưới chân, trong nếp áo và ở chỗ các vật chạm nhau, để cầu thủ đứng hẳn trên cỏ.'],
  stand: ['Khán đài có chiều sâu', null, 'Khán giả có sáng tối và dáng ngồi riêng. Khán đài dịu màu hơn mặt sân nên cầu thủ nổi bật.'],
  tint: ['Tông màu', ['Gốc', 'Tự nhiên', 'Đậm'], 'Tự nhiên: cỏ bớt chói, màu gần với hình phát sóng. Đậm: tương phản mạnh, vùng tối ngả lạnh và vùng sáng ngả ấm.'],
  sharp: ['Tăng nét', ['Tắt', 'Vừa', 'Mạnh'], 'Làm rõ cạnh và chi tiết nhỏ. Mức Mạnh hợp với màn hình lớn.'],
  dof: ['Xóa phông cảnh gần', null, 'Làm mờ hậu cảnh khi chiếu lại, ăn mừng và giới thiệu đội. Không dùng trong lúc bạn điều khiển.'],
  drag: ['Nhòe khi lia máy', null, 'Hậu cảnh nhòe theo hướng lia máy khi chiếu lại, cầu thủ và bóng vẫn rõ. Không dùng trong lúc bạn điều khiển.'],
  shake: ['Rung máy quay', null, 'Khung hình giật nhẹ khi sút mạnh và khi bóng trúng cột. Tắt nếu thấy chóng mặt.'],
  cap: ['Giới hạn khung hình', ['Không', '60', '30'], 'Mức 30 giúp máy mát và đỡ tốn pin.'],
  adapt: ['Tự giảm độ phân giải', null, 'Hạ độ phân giải trong lúc đá nếu hình bị giật, rồi tăng lại khi máy rảnh. Nếu vẫn giật thì tạm tắt bớt hiệu ứng cao cấp.'],
};
export const FREE = ['shake', 'cap', 'adapt']; // personal taste, not part of a level
export const sameAs = (g) => Object.keys(PRE).find((k) => Object.keys(PRE.low).every((i) => PRE[k][i] === g[i])) || 'custom';
/** a first guess from the graphics chip; the match lowers it further when it runs slowly */
export function guess(r, coarse) {
  let n = ''; try { const gl = r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); n = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch {}
  if (/swiftshader|llvmpipe|software|basic render/i.test(n) || /adreno[^\d]*([345]\d\d|610)\b|mali-(t|4|g31|g51|g52)|powervr.*(sgx|rogue|ge\d)|videocore/i.test(n)) return 'low'; if (coarse) return 'mid'; return /intel(?!.*arc)|radeon\(tm\) graphics|vega \d\b/i.test(n) ? 'mid' : 'high';
}
/** how much of the new part this machine gets: 0 nothing (a weak chip, or one that cannot draw to light textures), 1 allowed but slow when all is on, 2 fine */
export const room = (level, post) => level === 'low' || !post.ok ? 0 : level === 'mid' ? 1 : 2;
/** what a match that stutters lets go of, dearest first */
export const SHED = [['flood', 'ao', 'drag'], ['turf', 'pbr', 'dof'], ['stand', 'tint', 'sharp']];
/** the numbers the stadium, the players and the camera work with. off: new parts that stay dark for now */
export function numbers(g, s, off = []) { const dpr = devicePixelRatio || 1; return { ...BODY[g.body], shadow: SHADOW[g.shadow], crowd: CROWD[g.crowd], pr: Math.min(dpr * (g.res ? 1 : .75), RES[g.res]), aa: !!g.aa, glow: !!g.glow, film: !!g.film, wave: !!g.wave, paper: !!g.paper, led: !!g.led, ...Object.fromEntries(NEW.map((k) => [k, off.includes(k) ? 0 : g[k] | 0])), shake: s.shake !== false }; }

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', pass = (u, f, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o }), T = (v = null) => ({ value: v });
/** Draws the scene to a texture, spreads its bright parts, then grades it onto the canvas. */
export class Post {
  constructor(r) {
    this.r = r; this.ok = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'); this.ctxAA = !!r.getContext().getContextAttributes().antialias; this.w = this.h = 0; this.v = new THREE.Vector2(); this.sc = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    this.bright = pass({ t: T(), p: T(new THREE.Vector2()), e: T(1) }, 'varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float e;vec3 b(vec2 o){vec3 c=min(texture2D(t,v+o*p).rgb*e,vec3(5.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(.92,1.5,l);}void main(){gl_FragColor=vec4((b(vec2(-1.,-1.))+b(vec2(1.,-1.))+b(vec2(-1.,1.))+b(vec2(1.,1.)))*.25,1.);}');
    this.down = pass({ t: T(), p: T(new THREE.Vector2()) }, 'varying vec2 v;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,v).rgb*4.;c+=texture2D(t,v+p*vec2(-1.,-1.)).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p).rgb;gl_FragColor=vec4(c/8.,1.);}');
    this.up = pass({ t: T(), p: T(new THREE.Vector2()), k: T(1) }, 'varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,v+p*vec2(-2.,0.)).rgb+texture2D(t,v+p*vec2(2.,0.)).rgb+texture2D(t,v+p*vec2(0.,2.)).rgb+texture2D(t,v+p*vec2(0.,-2.)).rgb+2.*(texture2D(t,v+p*vec2(-1.,1.)).rgb+texture2D(t,v+p).rgb+texture2D(t,v+p*vec2(1.,-1.)).rgb+texture2D(t,v-p).rgb);gl_FragColor=vec4(c/12.*k,1.);}', { blending: THREE.AdditiveBlending, transparent: true });
    this.out = pass({ t: T(), b: T(), g: T(0), f: T(0) }, 'varying vec2 v;uniform sampler2D t,b;uniform float g,f;void main(){vec3 c=texture2D(t,v).rgb;if(g>0.)c+=texture2D(b,v).rgb*g;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\nif(f>0.){vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.3,.59,.11));q=mix(vec3(l),q,1.+.05*f);q=mix(q,q*q*(3.-2.*q),.17*f);vec2 d=v-.5;q*=1.-f*.42*smoothstep(.16,.62,dot(d,d));gl_FragColor.rgb=q;}gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}', { toneMapped: true });
  }
  size(aa) {
    const v = this.r.getDrawingBufferSize(this.v), n = aa ? 4 : 0; if (v.x === this.w && v.y === this.h && this.n === n) return; this.free(); this.w = v.x; this.h = v.y; this.n = n; const O = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(v.x, v.y, { type: THREE.HalfFloatType, samples: n }); this.L = [4, 8, 16, 32].map((k) => new THREE.WebGLRenderTarget(Math.max(1, v.x / k | 0), Math.max(1, v.y / k | 0), O));
  }
  /** the bright parts of a picture, spread over four ever smaller copies; the sum ends up in L[0] */
  bloom(t, w, h, L) {
    const B = this.bright.uniforms; B.t.value = t; B.p.value.set(1 / w, 1 / h); B.e.value = this.r.toneMappingExposure; this.blit(this.bright, L[0]);
    for (let i = 1; i < 4; i++) { const u = this.down.uniforms; u.t.value = L[i - 1].texture; u.p.value.set(1 / L[i - 1].width, 1 / L[i - 1].height); this.blit(this.down, L[i]); }
    for (let i = 3; i > 0; i--) { const u = this.up.uniforms; u.t.value = L[i].texture; u.p.value.set(1 / L[i].width, 1 / L[i].height); this.blit(this.up, L[i - 1], false); }
  }
  free() { if (this.main) { this.main.dispose(); this.L.forEach((t) => t.dispose()); this.main = null; this.w = 0; } }
  /** ask the graphics card for every shader of a scene ahead of time; resolves when they are ready */
  /** the extra picture costs a weak machine more than smooth edges the canvas already has, so it is only made when something needs it */
  extra(q) { return this.ok && (q.glow || q.film || (q.aa && !this.ctxAA)); }
  ready(scene, cam, q) { const r = this.r; if (this.cinema(q)) { this.cine.size(q); r.setRenderTarget(this.cine.main); } else if (this.extra(q)) { this.size(q.aa); r.setRenderTarget(this.main); } const p = r.compileAsync(scene, cam); r.setRenderTarget(null); return p; }
  blit(m, to, clear = true) { const r = this.r; this.q.material = m; r.setRenderTarget(to); r.autoClear = clear; r.render(this.sc, this.cam); }
  /** do these settings ask for one of the passes in cine.js? */
  cinema(q) { const y = this.ok && Cine.wants(q); if (y) { this.free(); this.cine = this.cine || new Cine(this); } else if (this.cine) this.cine.free(); return y; }
  /** q: the numbers above; amount: how strongly lamps bleed at this time of day; x: what cine.js wants to know about the shot */
  render(scene, cam, q, amount, x) {
    if (this.cinema(q)) return this.cine.render(scene, cam, q, amount, x);
    const r = this.r; if (!this.extra(q)) { this.free(); r.render(scene, cam); return; }
    this.size(q.aa); const ac = r.autoClear, sh = r.shadowMap.autoUpdate, L = this.L; r.setRenderTarget(this.main); r.autoClear = true; r.render(scene, cam); r.shadowMap.autoUpdate = false;
    if (q.glow) this.bloom(this.main.texture, this.w, this.h, L);
    const u = this.out.uniforms; u.t.value = this.main.texture; u.b.value = L[0].texture; u.g.value = q.glow ? amount : 0; u.f.value = q.film ? 1 : 0; this.blit(this.out, null); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
}
