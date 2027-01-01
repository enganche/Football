// Supporters with light and shade instead of cut-out figures. Same seats, same movement; only the picture on each card changes.
import * as THREE from 'three';

const N = 16, W = 64, H = 96, lcg = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
let sheet = null;
/** sixteen people. Red: shirt, green: skin, blue: hair and trousers, each already shaded; eight sitting, eight on their feet with the arms up */
function people() {
  if (sheet) return sheet; const S = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = N * W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); }), [cloth, skin, dark] = S, R = lcg(1987), all = (f, on) => S.forEach((c) => { c.fillStyle = c === on ? '#fff' : '#000'; c.strokeStyle = c.fillStyle; f(c); });
  const tone = (on, x0, y0, x1, y1, L) => { const g = on.createLinearGradient(x0, y0, x1, y1); L.forEach(([p, v]) => g.addColorStop(p, `rgb(${v},${v},${v})`)); return g; }, part = (on, fill, path) => S.forEach((c) => { c.fillStyle = c === on ? fill : '#000'; c.beginPath(); path(c); c.fill(); }), limb = (on, v, w, P) => S.forEach((c) => { c.strokeStyle = c === on ? `rgb(${v},${v},${v})` : '#000'; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); });
  for (let i = 0; i < N; i++) { const x = i * W + 32, up = i >= N / 2, k = i % 8, wide = 15 + R() * 4, hy = up ? 24 : 27, sh = hy + 13, tilt = (R() - .5) * 4; S.forEach((c) => { c.save(); c.beginPath(); c.rect(i * W + 1, 0, W - 2, H); c.clip(); });
    // legs: knees towards us when sitting
    if (up) for (const s of [-1, 1]) limb(dark, 92, 11, [[x + s * 6, 70], [x + s * 7, 96]]); else for (const s of [-1, 1]) { limb(dark, 70, 12, [[x + s * 7, 76], [x + s * 9, 96]]); limb(dark, 128, 11, [[x + s * 7, 74], [x + s * 10, 80]]); }
    const body = tone(cloth, 0, sh - 3, 0, 80, [[0, 255], [.25, 214], [.7, 158], [1, 104]]); part(cloth, body, (c) => c.roundRect(x - wide, sh - 1, wide * 2, 78 - sh, [9, 9, 5, 5]));
    for (let q = 0; q < 4; q++) limb(cloth, q % 2 ? 120 : 190, 2, [[x - wide + 5 + R() * (wide * 2 - 10), sh + 12 + R() * 8], [x - wide + 5 + R() * (wide * 2 - 10), sh + 24 + R() * 12]]);
    part(cloth, 'rgb(96,96,96)', (c) => c.rect(x - wide, sh + 10, 2.5, 30)); part(cloth, 'rgb(96,96,96)', (c) => c.rect(x + wide - 2.5, sh + 10, 2.5, 30));
    part(skin, 'rgb(120,120,120)', (c) => c.rect(x - 4, hy + 6, 8, 8)); // neck, in the shade of the chin
    // arms
    const A = up ? [[[-1, 20, 16], [1, 20, 16]], [[-1, 14, 5], [1, 14, 5]], [[-1, 22, 26], [1, 17, 8]], [[-1, 12, 4], [1, 12, 4]], [[-1, 23, 20], [1, 10, 3]], [[-1, 18, 8], [1, 22, 30]], [[-1, 9, 10], [1, 9, 10]], [[-1, 16, 4], [1, 24, 22]]][k] : null;
    for (const s of [-1, 1]) { if (up) { const [, ex, ey] = A[s < 0 ? 0 : 1], mx = x + s * (wide + 3), my = (sh + ey) / 2 + 3; limb(cloth, 205, 8, [[x + s * (wide - 3), sh + 5], [mx, my]]); limb(skin, 226, 5.5, [[mx, my], [x + s * ex, ey]]); part(skin, 'rgb(246,246,246)', (c) => c.arc(x + s * ex, ey - 1, 3.6, 0, 7)); }
      else { const hug = k % 4 === 1, clap = k % 4 === 2, hx = clap ? x + s * 2 : hug ? x - s * 8 : x + s * 8, hyy = clap ? sh + 14 : hug ? sh + 22 : 74, e = [x + s * (wide + 1), sh + 24]; limb(cloth, s < 0 ? 184 : 158, 8, [[x + s * (wide - 2), sh + 6], e]); limb(k % 3 ? skin : cloth, 196, 5.5, [e, [hx, hyy]]); part(skin, 'rgb(222,222,222)', (c) => c.arc(hx, hyy, 3.6, 0, 7)); } }
    if (k === 3 || (up && k === 1)) { const y = up ? 6 : sh + 3; if (up) limb(cloth, 250, 7, [[x - 22, y + 1], [x + 22, y]]); else { limb(cloth, 235, 6, [[x - 9, y], [x, y + 5], [x + 9, y]]); limb(cloth, 210, 6, [[x + 5, y + 3], [x + 6, y + 22]]); } } // scarf
    // head: lit from above, the eyes only as shade
    const f = tone(skin, 0, hy - 10, 0, hy + 10, [[0, 255], [.45, 236], [.52, 168], [.62, 226], [1, 150]]); part(skin, f, (c) => c.ellipse(x + tilt * .3, hy, 7.6, 9.4, tilt * .03, 0, 7));
    const hair = k % 8; if (hair !== 5) { const v = hair === 2 ? 210 : 120; part(dark, tone(dark, 0, hy - 12, 0, hy, [[0, v + 30], [1, v * .55]]), (c) => { c.ellipse(x + tilt * .3, hy - 3, 8.6, 8.4, 0, Math.PI * 1.02, -.02 * Math.PI); }); if (hair === 1 || hair === 6) for (const s of [-1, 1]) limb(dark, 84, 4.5, [[x + s * 7.6, hy - 3], [x + s * 8.4, hy + 9]]); }
    if (hair === 4) part(cloth, 'rgb(232,232,232)', (c) => { c.ellipse(x, hy - 4, 8.8, 6.4, 0, Math.PI, 0); c.rect(x - 9, hy - 5, 18, 2.4); }); // cap in club colours
    S.forEach((c) => c.restore()); }
  const G = S.map((c) => c.getImageData(0, 0, N * W, H).data), B = new Uint8Array(N * W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < N * W; x++) { const i = (y * N * W + x) * 4, o = ((H - 1 - y) * N * W + x) * 4; for (let k = 0; k < 3; k++) { B[o + k] = G[k][i]; } B[o + 3] = Math.max(G[0][i + 3], G[1][i + 3], G[2][i + 3]); }
  return sheet = B;
}
const VS = `attribute vec4 aO;attribute float aS;varying vec2 vU;varying float vD,vH;flat varying float vS,vA,vI,vJ;uniform float uT,uE;
void main(){float i=clamp(floor((position.x+1.17)/.78),0.,2.),r=fract(aS*7.13+i*.37);vec3 p=position;p.x+=sin(uT*(1.3+r)+r*30.)*.04*(.4+uE)*(.3+uv.y);p.y+=abs(sin(uT*(4.5+r*3.)+r*40.))*uE*(.35+r*.65)*.55*step(.3,position.y);
float c=cos(aO.w),s=sin(aO.w);vec3 w=vec3(p.x*c,p.y,-p.x*s)+aO.xyz;vU=vec2((position.x+1.17)/.78,uv.y);vS=aS;vI=i;vJ=step(fract(aS*3.7+i*.61),clamp(uE*1.15-.06,0.,.92));vA=step(52.,aO.x)*step(aO.z,-8.);vH=aO.y;vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`;
const FS = `uniform sampler2D uM;uniform float uL,uT,uNight,uAA;uniform vec3 uF,uP[8],uQ[8];varying vec2 vU;varying float vD,vH;flat varying float vS,vA,vI,vJ;float h(float n){return fract(sin(n*91.17)*4373.3);}
void main(){float i=floor(min(vU.x,2.999)),k=h(vS*31.+i*7.3);if(k>.92)discard;float fx=fract(vU.x);if(h(vS*3.+i)>.5)fx=1.-fx;
float n=floor(h(vS*17.+i*3.1)*7.999)+vJ*8.;vec2 g=vec2((n+.5+(fx-.5)*.86)/16.,vU.y);vec2 dx=vec2(dFdx(vU.x)*.0538,dFdx(vU.y)),dy=vec2(dFdy(vU.x)*.0538,dFdy(vU.y));vec4 t=textureGrad(uM,g,dx,dy);
float sz=length(vec2(dx.x*1024.,dx.y*96.)),cut=clamp(.5-sz*.035,.22,.5),al=clamp((t.a-cut)/max(fwidth(t.a),.08)+.5,0.,1.);if(al<mix(.5,.05,uAA))discard;t.rgb/=max(t.a,.2);
int q=int(floor(k/.92*7.99));vec3 v=mix(uP[q],uQ[q],vA);float a=h(vS*5.+i),b=h(vS*11.+i*2.3),l=dot(v,vec3(.3,.6,.1));v=mix(vec3(l),v,.80)*(.62+.42*a);
if(b>.80)v=mix(v,b>.94?vec3(.30,.25,.19):b>.87?vec3(.045,.06,.10):vec3(.34,.36,.38),.85);
vec3 sk=b<.34?vec3(.60,.36,.24):b<.62?vec3(.42,.225,.135):b<.84?vec3(.20,.10,.058):vec3(.085,.042,.026);vec3 hr=a<.55?vec3(.022,.017,.014):a<.8?vec3(.075,.042,.024):vec3(.20,.16,.13);if(vU.y<.28)hr=mix(vec3(.05,.065,.10),vec3(.035),step(.5,a));
vec3 c=(t.r*v+t.g*sk+t.b*hr*1.6)*uL*(.30+.72*smoothstep(.0,.62,vU.y));c*=mix(1.06,.66,smoothstep(3.,24.,vH));c*=.86+.28*h(floor(vS*40.)+3.);
if(uNight>0.){float w=h(vS*53.+i*9.);if(w>.972&&vJ<.5){float on=smoothstep(.55,.75,sin(uT*(.10+w*.13)+w*900.));vec2 d=(vec2(fx,vU.y)-vec2(.5,.52))*vec2(.78,1.12)/.055;c+=vec3(.75,.85,1.)*on*uNight*exp(-dot(d,d))*2.2;}}
c=mix(c,uF,clamp((vD-95.)/300.,0.,1.)*.8);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
/** u: the live numbers of the old crowd (time, excitement, palette), so both pictures move alike */
export function supporters(u, night, aa) {
  const t = new THREE.DataTexture(people(), N * W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return new THREE.ShaderMaterial({ uniforms: { uT: u.uT, uE: u.uE, uL: u.uL, uF: u.uF, uP: u.uP, uQ: u.uQ, uM: { value: t }, uNight: { value: night ? 1 : 0 }, uAA: { value: aa ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS, alphaToCoverage: !!aa });
}
