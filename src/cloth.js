// Shirts with folds, skin that is not plastic, and the stadium mirrored in boots, ball and posts. Only used when the picture setting asks for it.
import * as THREE from 'three';

const lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, cl = (v, a, b) => v < a ? a : v > b ? b : v, ramp = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const C = (h, k) => new THREE.Color(h).multiplyScalar(k);
/** what surrounds a player, as light: sky, stands, grass and the ring of lamps. T: an entry of TIMES in stadium.js */
export function air(T, night, wet) {
  const k = T.hi / Math.PI, lamp = C(T.sun, night ? 1.5 : T.lamps > .5 ? .35 : 0); return { uSky: { value: C(night ? T.sky[1] : T.hemi[0], night ? 1 : k * 1.5) }, uMid: { value: C(T.hemi[0], k * (night ? .22 : .34)) }, uGnd: { value: C(T.hemi[1], k * (night ? 1.1 : 1)) }, uRing: { value: lamp }, uWet: { value: wet ? 1 : 0 } };
}
/** the menu stage has lamps in front and darkness behind */
export const stageAir = () => ({ uSky: { value: C('#93a5c4', .22) }, uMid: { value: C('#2a3342', .30) }, uGnd: { value: C('#171b22', .25) }, uRing: { value: C('#ffffff', .55) }, uWet: { value: 0 } });
const AROUND = `uniform vec3 uSky,uMid,uGnd,uRing;uniform float uWet;
vec3 around(vec3 r,float k){float s=.08+k*.5,d=(r.y-.50)/(.10+k*.45);vec3 c=mix(uMid,uSky,smoothstep(.25-s,.25+s,r.y));return mix(uGnd,c,smoothstep(-s,s*.6,r.y))+uRing*exp(-d*d)*.10/(.10+k*.45);}
`;
const MIRROR = `vec3 kN=inverseTransformDirection(normal,viewMatrix);float kV=saturate(dot(normal,geometryViewDir));
reflectedLight.indirectSpecular+=around(inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix),material.roughness)*(material.specularColor*material.dfg.x+material.specularF90*material.dfg.y)*kO;
`;

// ------------------------------------------------------------------ one relief and one gloss picture for every kit, in the layout of paintPlayer(). Gloss: red skin, green roughness, blue hair
let M = null;
function maps() {
  if (M) return M; const S = 512, H = new Float32Array(S * S), G = new Uint8Array(S * S * 4), R = lcg(4711), LN = 64, lat = new Float32Array(LN * LN).map(() => R());
  const n = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const g = (p, q) => lat[((q % LN + LN) % LN) * LN + (p % LN + LN) % LN], a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1); return (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v; };
  const crease = (x, y) => { const d = n(x, y) * 2 - 1; return 1 - Math.sqrt(d * d + .09); }; // long round folds: a sharp crest looks like a crumpled bag
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = i * 2 + 1, y = j * 2 + 1; let h = 0, r = .84, skin = 0, hair = 0;
    if (y < 384) { const X = x % 512, b = x > 511 ? 40 : 0, c = X - 256, side = c < 0 ? -1 : 1, ax = Math.abs(c) - 128, ay = y - 140, d = Math.hypot(ax, ay), a = Math.atan2(ay, -ax), low = ramp(190, 330, y), q = ramp(150, 200, y); // c: across the chest, d and a: around the armpit
      h = crease(a * 3.4 + b + side * 7, d / 150 + b) * 4.6 * Math.exp(-d * d / 20000) * ramp(6, 40, d) + crease((X + y * .22 * side) / 46 + b, y / 190 + b) * 3.4 * q + crease(X / 120 + b, y / 21 + Math.sin(X / 60) * .5 + b) * 2.6 * low + n(X / 13 + b, y / 15) * .7; if (Math.abs(c) < 44 && y < 50) h *= .3; if (y > 374) h += 1.6; }
    else if (y < 600 && x < 512) { const X = x % 256, k = x > 255 ? 23 : 0; h = crease((X + (y - 384) * .25) / 40 + k, (y - 384) / 130 + k) * 4.6 + crease(X / 90 + k, y / 26 + k) * 1.6 * (1 - ramp(400, 470, y)) + n(X / 14 + k, y / 14) * .7; if (y > 586) h += 1.5; r = .76; }
    else if (x < 260 && y < 864) { skin = 1; r = .68; h = n(x / 9, y / 9) * .25; } else if (x >= 256 && x < 386 && y < 770) { skin = 1; r = .68; h = n(x / 11, y / 11) * .25; }
    else if (x >= 386 && x < 516 && y < 920) { h = Math.sin(x * .78) * .55 + crease(x / 70, y / 19) * 1.5 * (ramp(820, 905, y) + .25); r = .88; }
    else if (x < 262 && y >= 864) { h = (y > 905 && y < 950 ? Math.sin((x + y) * .55) * .35 : 0) + n(x / 30, y / 30) * 1.2; r = .34; }
    else if (x < 346 && y >= 776 && y < 866) r = .10;
    else if (x >= 512 && y < 696) { const a = Math.abs((x - 520) / 490 * 6.2832 - 3.1416), cut = a > 1.6 ? 1.72 - (a - 1.6) * .055 : a > .8 ? 1.766 - (a - .8) * .075 : 1.782, cap = ramp(-.003, .003, 1.832 - (y - 390) / 900 - cut); skin = 1 - cap * .8; hair = cap; r = .66 + cap * .30; h = n(x / 10, y / 10) * .2 + cap * n(x / 2.2, y / 2.2) * .5; } else if (x >= 512) { h = n(x / 3.2, y / 46) * 2.2 + n(x / 9 + 9, y / 60) * 2; r = .90; hair = 1; }
    H[j * S + i] = h; const o = ((S - 1 - j) * S + i) * 4; G[o] = skin * 255; G[o + 1] = r * 255; G[o + 2] = hair * 255; G[o + 3] = 255; }
  const N = new Uint8Array(S * S * 4); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const a = H[j * S + i], c = (v, w) => Math.abs(v - w) > 3.2 ? 0 : v - w, dx = (c(H[j * S + Math.min(S - 1, i + 1)], a) + c(a, H[j * S + Math.max(0, i - 1)])) / 4, dy = (c(H[Math.min(S - 1, j + 1) * S + i], a) + c(a, H[Math.max(0, j - 1) * S + i])) / 4, l = 1 / Math.hypot(dx, dy, 1), o = ((S - 1 - j) * S + i) * 4; N[o] = (-dx * l * .5 + .5) * 255; N[o + 1] = (dy * l * .5 + .5) * 255; N[o + 2] = (l * .5 + .5) * 255; N[o + 3] = 255; }
  const T = (d) => { const t = new THREE.DataTexture(d, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }; return M = { n: T(N), g: T(G) };
}

/** Kits made from a drawn template have their sleeves unrolled beside the shirt, and each point of the arm finds its place there from the angle round the arm.
 *  Without this the outside of the sleeve, where the badges sit, is the very edge of the front picture and smears. The numbers are those of the mesh: the cuff runs (445,132) to (393,177). */
export function unroll(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef SLEEVE\nvarying float vArm,vLeg;\n#endif').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef SLEEVE\nvArm=(position.z-.018)/.074;vLeg=(position.z-.03)/.125;\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n#ifdef SLEEVE\nvarying float vArm,vLeg;float ramp5(float y,vec4 a,vec4 b,vec2 c){return y<a.z?mix(a.y,a.w,clamp((y-a.x)/(a.z-a.x),0.,1.)):y<b.x?mix(a.w,b.y,(y-a.z)/(b.x-a.z)):y<b.z?mix(b.y,b.w,(y-b.x)/(b.z-b.x)):b.w;}\n#endif').replace('#include <map_fragment>', `#ifdef SLEEVE
{vec2 uv=vMapUv,a=vec2(uv.x,1.-uv.y)*1024.,gx=dFdx(uv),gy=dFdy(uv);float ax=dFdx(vArm),ay=dFdy(vArm),bk=step(512.,a.x),X=a.x-bk*512.-256.,sd=sign(X),x=abs(X);
if(a.y<186.&&x>89.+max(0.,a.y-45.)*.147){vec2 p=vec2(x-189.,a.y-132.);float d=-dot(p,vec2(.655,.756)),b=dot(p,vec2(-.756,.654))-max(0.,d-104.)*.62,W=70.+2.*sin(3.1416*clamp(d/107.,0.,1.)),e=1.-2.*(b+1.)/W,g=atan(vArm,e);
g=bk>.5?min(g,0.):max(g,0.);if(bk>.5&&vArm>0.)g=e>0.?0.:-3.1416;if(bk<.5&&vArm<0.)g=e>0.?0.:3.1416;
float left=abs(bk-step(0.,sd)),q=1./max(.2,e*e+vArm*vArm);vec2 px=vec2(gx.x*sd,-gx.y)*1024.,py=vec2(gy.x*sd,-gy.y)*1024.,C=vec2(-.655,-.756),E=vec2(1.512,-1.308)/W;
uv=vec2(mix(526.,382.,left)+d*.88,285.+g*30.24)/1024.;uv.y=1.-uv.y;
gx=vec2(dot(px,C)*.88,-(e*ax-vArm*dot(px,E))*q*30.24)/1024.;gy=vec2(dot(py,C)*.88,-(e*ay-vArm*dot(py,E))*q*30.24)/1024.;}
else if(a.y>384.&&a.y<600.&&a.x<512.){float y=a.y-384.,fr=step(a.x,256.),Z=mod(a.x,256.),l=step(Z,128.),h=ramp5(y,vec4(39.,69.,76.,78.),vec4(129.,95.,176.,103.),vec2(0.)),o=(l>.5?Z:256.-Z)-128.+h,e=clamp(1.-2.*o/h,-1.,1.),pa=acos(e)/3.1416,za=atan(max(0.,fr>.5?vLeg:-vLeg),e)/3.1416,r=mix(za,pa,smoothstep(.10,.19,pa));
if(r<.2){float H=(143.+27.*y/216.)*.9,lf=abs(fr-l),sg=fr*2.-1.,q=H/3.1416/max(.25,e*e+vLeg*vLeg),sx=l*2.-1.;vec2 de=vec2(gx.x,gy.x)*1024.*sx*-2./h,dz=vec2(dFdx(vLeg),dFdy(vLeg));
uv=vec2((lf>.5?36.:108.)+sg*clamp(r*H,0.,35.),192.+y*.88)/1024.;uv.y=1.-uv.y;gx=vec2((e*dz.x-vLeg*de.x)*q/1024.,gx.y*.88);gy=vec2((e*dz.y-vLeg*de.y)*q/1024.,gy.y*.88);}}
diffuseColor*=textureGrad(map,uv,gx,gy);}
#else
#include <map_fragment>
#endif`);
}
/** he moves by himself, so the smear of a turning camera must leave him alone: cine.js reads this from the alpha of the picture */
const MOVES = '#include <opaque_fragment>\ngl_FragColor.rgb=min(max(gl_FragColor.rgb,0.),vec3(30.)); // folded skin behind a bent knee can give a dot that is no number at all\n#ifdef MOVES\ngl_FragColor.a=0.;\n#endif';
function rich(s) {
  unroll(s);
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', MOVES); const u = this.userData.air; if (!u || !this.roughnessMap) return; Object.assign(s.uniforms, u, { uDr: { value: this.userData.cover } });
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + AROUND + 'uniform vec2 uDr;').replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float kS=texelRoughness.r;{vec2 k=vec2(vMapUv.x,1.-vMapUv.y)*1024.;float a=step(k.x,260.)*step(600.,k.y)*step(k.y,864.),g=step(772.,k.y)*a;a-=g;float t=a*uDr.x+g*uDr.y;kS*=1.-t;roughnessFactor=mix(roughnessFactor,.78,t);}roughnessFactor*=1.-uWet*mix(.18,.34,kS);diffuseColor.rgb*=1.-uWet*.12*(1.-kS);`)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(!(dot(normal,normal)>.25))normal=vec3(0.,0.,1.);')
    .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n{float m=mix(mix(1.,.62,kS),.16,texelRoughness.b);material.specularColor*=m;material.specularColorBlended*=m;material.specularF90*=mix(m,.45,kS);}')
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{float kO=vColor.r;${MIRROR}
float e=1.-kV;e*=e*e;reflectedLight.indirectDiffuse+=(1.-kS)*e*(diffuseColor.rgb*.8+.05)*around(kN,1.)*1.5*kO;
#if NUM_DIR_LIGHTS>0
for(int i=0;i<NUM_DIR_LIGHTS;i++){float w=dot(normal,directionalLights[i].direction);reflectedLight.directDiffuse+=kS*diffuseColor.rgb*directionalLights[i].color*vec3(.13,.045,.022)*RECIPROCAL_PI*smoothstep(-.30,.08,w)*(1.-smoothstep(.08,.45,w))*(1.-texelRoughness.b)*kO;}
#endif
}`);
}
function shiny(s) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', MOVES); const u = this.userData.air; if (!u) return; Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + AROUND).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n{float kO=1.;${MIRROR}}`); }
function swap(m, on, moves, a, hook) { const key = (on ? 1 : 0) | (moves ? 2 : 0); if ((m.userData.rich || 0) === key) return false; m.userData.rich = key; m.userData.air = on ? a : null; m.defines = { ...m.defines }; delete m.defines.MOVES; delete m.defines.RICH; if (on) m.defines.RICH = ''; if (moves) m.defines.MOVES = ''; if (key) m.onBeforeCompile = hook; else if (m.defines.SLEEVE !== undefined) m.onBeforeCompile = unroll; else delete m.onBeforeCompile; m.needsUpdate = true; return true; }
/** material of a player. cover: [long sleeves, gloves], where the skin of the arms is not skin */
export function dress(m, q, a, cover = [0, 0]) {
  m.userData.cover = m.userData.cover || new THREE.Vector2(+!!cover[0], +!!cover[1]); if (!swap(m, q.pbr, q.drag, a, rich)) return; const t = q.pbr ? maps() : null;
  m.normalMap = t && t.n; m.roughnessMap = t && t.g; m.roughness = t ? 1 : .78; m.normalScale.setScalar(t ? .62 : 1);
}
/** ball and posts */
export const polish = (m, q, a, moves) => swap(m, q.pbr, q.drag && moves, a, shiny);
