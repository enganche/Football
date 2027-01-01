// Grass with blades: a relief of thousands of leaves for every distance, and standing layers of them when the camera is down on the pitch.
import * as THREE from 'three';

const AROUND = (MARK) => `varying vec3 vW;uniform sampler2D uN,uD;uniform float uK;uniform vec3 uA,uB,uS,uSd,uSc;uniform float uW,uG,uNear,uWet,uGain;uniform vec2 uR;
${MARK}
/** b: leaves here, c: tufts; h: 0 at the root, 1 at the tip */
vec3 lawn(vec2 P,float f,vec4 b,vec4 c,float h,out float L){
 float n1=texture2D(uN,P*.021).r,n2=texture2D(uN,P*.13).g,n3=texture2D(uN,P*.9*uG).b,near=clamp(1.-f*16.,0.,1.),mid=clamp(1.-f*4.,0.,1.);
 float inb=step(abs(P.x),55.5)*step(abs(P.y),37.);vec3 mw=mow(P+vec2((c.a-.5)*.05,0.),max(f,.05));vec2 vd=normalize(cameraPosition.xz-P+vec2(.001));float kd=mix(.45,1.,pow(abs(dot(vd,mw.yz)),.7));
 vec3 g=mix(uA,uB,.5+.38*mw.x*kd*inb);float l=dot(g,vec3(.25,.65,.10));g=mix(g,l*vec3(.52,1.24,.26),.55)*uGain;
 g*=.90+.20*n1;g*=.90+.20*n2;g*=1.+(c.a-.5)*.34*mid+(c.r-.42)*.30*mid+(n3-.5)*.22*mid;
 float dry=clamp((b.a-.62)*2.2,0.,1.)*near*.55+smoothstep(.55,.9,c.a*n2*1.7)*.30*mid;g=mix(g,l*vec3(1.30,1.22,.42),dry);
 g*=mix(1.,mix(.46,1.36,h),near);
 float worn=(exp(-pow(length((vec2(abs(P.x),P.y)-vec2(50.2,0.))*vec2(.55,.42)),2.))*.9+exp(-pow(length((vec2(abs(P.x),P.y)-vec2(41.5,0.))*.9),2.))*.6+exp(-pow((abs(P.y)-33.)*.9,2.))*.16)*(.4+n2)*uW+smoothstep(.62,.9,n1*n2*2.)*.22*uW*uW;
 g=mix(g,vec3(.19,.165,.075)*(.7+.6*b.r),clamp(worn*(1.25-h*.5*near),0.,.62));
 L=lines(P+(b.gb-.5)*.030*near,f)*mix(.93,.52+.55*smoothstep(.10,.55,h),near);g=mix(g,vec3(.80,.83,.79)*mix(1.,.80+.28*h,near),L);
 vec2 o=abs(P)-uR;if(max(o.x,o.y)>0.){g=mix(uS,uS*.82,n2)*(.92+.16*n3);L=1.;}
 return g*(1.-.07*uWet);}
/** light that shines through the leaves, when looking towards the sun */
vec3 through(vec3 g,vec3 w,float L){float t=max(dot(normalize(w-cameraPosition),uSd),0.);return g*uSc*t*t*t*(1.-L);}
/** how far the leaves still stand up: by the width of a dot across the line of sight, so they do not vanish at a flat angle */
float tall(vec2 P){return clamp(1.5-min(length(dFdx(P)),length(dFdy(P)))*230.,0.,1.);}
vec2 turn(vec2 p){return vec2(p.x*.829-p.y*.559,p.x*.559+p.y*.829);}
`;

let D = null;
/** one square metre of leaves: height, lean in two directions, age of the leaf */
function leaves() {
  if (D) return D; const S = 512, H = new Float32Array(S * S), A = new Float32Array(S * S).fill(.4), B = new Uint8Array(S * S * 4); let s = 90210; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, W = S - 1;
  for (let i = 0; i < 17000; i++) { let x = R() * S, y = R() * S, a = R() * 6.2832; const L = 7 + R() * 15, top = .45 + R() * .55, w = .8 + R() * .9, age = R(), bend = (R() - .5) * .10; for (let t = 0; t <= L; t += .7) { const u = t / L, h = top * Math.sqrt(u), r = w * (1 - u * .75); for (let q = Math.floor(y - r); q <= y + r; q++) for (let p = Math.floor(x - r); p <= x + r; p++) { const d = Math.hypot(p - x, q - y); if (d > r + .3) continue; const k = (q & W) * S + (p & W), v = h * (1 - .22 * d / (r + .3)); if (v > H[k]) { H[k] = v; A[k] = age; } } a += bend; x += Math.cos(a) * .7; y += Math.sin(a) * .7; } }
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = j * S + i, dx = H[j * S + (i + 1 & W)] - H[j * S + (i - 1 & W)], dy = H[(j + 1 & W) * S + i] - H[(j - 1 & W) * S + i]; B[k * 4] = H[k] * 255; B[k * 4 + 1] = Math.max(0, Math.min(255, 127.5 + dx * 150)); B[k * 4 + 2] = Math.max(0, Math.min(255, 127.5 + dy * 150)); B[k * 4 + 3] = A[k] * 255; }
  return D = { S, B };
}
const N = 15; // standing layers
export class Turf {
  /** g: {noise, fine, tone, wet, R}, mark: the shader that knows lines and mowing, sun: {dir, color}, a: surroundings (cloth.js) */
  constructor(g, mark, sun, aa) {
    const { S, B } = leaves(), t = this.tex = new THREE.DataTexture(B, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const T = g.tone, U = this.u = { uK: { value: g.fine ? 2 : 1 }, uA: { value: new THREE.Color(...T.a) }, uB: { value: new THREE.Color(...T.b) }, uW: { value: T.wear }, uG: { value: T.grain }, uR: { value: new THREE.Vector2(g.R[0], g.R[1]) }, uS: { value: new THREE.Color(g.R[2]) }, uSd: { value: sun.dir }, uSc: { value: sun.glow }, uNear: { value: 0 }, uGain: { value: sun.gain }, uWet: { value: g.wet ? 1 : 0 }, uC: { value: new THREE.Vector2() }, uH: { value: .024 }, uA2: { value: aa ? 1 : 0 } }, chunk = AROUND(mark);
    const own = () => ({ ...U, uN: { value: g.noise }, uD: { value: t } }), m = this.mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, metalness: 0 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + chunk).replace('#include <color_fragment>', `#include <color_fragment>
vec2 P=vW.xz;float f=max(length(fwidth(P))*.75,.004),L;vec4 kB=texture2D(uD,P*1.02),kC=texture2D(uD,turn(P)*.17);float kD=clamp(1.-f*16.,0.,1.);
diffuseColor.rgb=lawn(P,f,kB,kC,kB.r/.85,L);float gr=1.-abs(normalize(vW-cameraPosition).y);diffuseColor.rgb*=mix(.90,1.08,gr);diffuseColor.rgb*=1.-.35*uNear*tall(P);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.90,.97,L),mix(.50,.62,kC.r),uWet);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec2 k=(kB.gb-.5)*1.25*kD+(kC.gb-.5)*.55*clamp(1.-f*3.,0.,1.);normal=normalize((viewMatrix*vec4(-k.x,1.,-k.y,0.)).xyz);}`)
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=through(diffuseColor.rgb,vW,L);');
    };
    const G = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); q.rotateX(-Math.PI / 2); G.index = q.index; for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, q.attributes[k]); G.setAttribute('aL', new THREE.InstancedBufferAttribute(new Float32Array(N).map((_, i) => 1 - i / N), 1)); G.instanceCount = N; // the highest first: whatever it covers need not be worked out below
    const sm = this.leaf = new THREE.MeshLambertMaterial({ color: '#ffffff', alphaToCoverage: !!aa }); sm.defines = { LEAF: '' };
    sm.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, own()); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying float vL;attribute float aL;uniform vec2 uC;uniform float uH;').replace('#include <begin_vertex>', 'vec3 transformed=vec3(position.x*SIZE+uC.x,aL*uH,position.z*SIZE+uC.y);vW=transformed;vL=aL;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL;uniform float uA2;\n' + chunk).replace('#include <color_fragment>', `#include <color_fragment>
vec2 P=vW.xz;float f=max(length(fwidth(P))*.75,.0005),L,k=tall(P);if(k<=vL*.9)discard;
vec2 o=abs(P)-uR;if(max(o.x,o.y)>0.)discard;vec4 kB=texture2D(uD,P*1.02),kC=texture2D(uD,turn(P)*.17);float h=kB.r*(.62+.75*kC.a)*k,w=max(fwidth(h),.02),al=clamp((h-vL*.92)/w+.5,0.,1.);if(al<mix(.5,.04,uA2))discard;
f=.004;diffuseColor=vec4(lawn(P,f,kB,kC,.10+.60*min(1.,vL/max(k,.15)),L),al);diffuseColor.rgb*=mix(vec3(1.40,1.22,1.50),vec3(1.33,1.17,1.45),smoothstep(.35,1.,k)); // measured: as bright as the flat grass around it`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 k=(kB.gb-.5)*.9;normal=normalize((viewMatrix*vec4(-k.x,1.,-k.y,0.)).xyz);}')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse+=through(diffuseColor.rgb,vW,L)*(.3+vL);');
    }; sm.defines.SIZE = '34.';
    const b = this.blades = new THREE.Mesh(G, sm); b.frustumCulled = false; b.receiveShadow = true; b.visible = false; b.renderOrder = -2; b.matrixAutoUpdate = false;
  }
  /** standing leaves cost a lot and are only a shimmer from far away: they are there when a leaf is wider than a dot of the picture */
  see(cam, on, rows) {
    const e = cam.matrixWorld.elements, dx = -e[8], dy = -e[9], dz = -e[10], t = Math.tan(cam.fov * Math.PI / 360), y = Math.max(.3, cam.position.y), low = Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, -dy))) + cam.fov * Math.PI / 360), d = low > .02 ? y / Math.sin(low) : 99, near = on && 2 * d * t / rows < .0068; this.blades.visible = near; this.u.uNear.value = near ? 1 : 0; if (!near) return; const h = Math.hypot(dx, dz) || 1, r = Math.sqrt(Math.max(0, d * d - y * y)) + 11; this.u.uC.value.set(cam.position.x + dx / h * r, cam.position.z + dz / h * r);
  }
  /** soft edges of the leaves need the many-sample picture */
  smooth(aa) { aa = !!aa; if (this.leaf.alphaToCoverage === aa) return; this.leaf.alphaToCoverage = aa; this.leaf.needsUpdate = true; this.u.uA2.value = aa ? 1 : 0; }
  dispose() { this.tex.dispose(); this.blades.geometry.dispose(); }
}
