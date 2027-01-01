// Picture passes for strong machines: contact shade, stadium air, background blur, camera drag, sharpening and colour.
// Post (gfx.js) hands a frame over only when one of them is switched on; the four older levels never come through here.
import * as THREE from 'three';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', U = (v = null) => ({ value: v }), V2 = () => U(new THREE.Vector2()), V3 = (...a) => U(new THREE.Vector3(...a));
const pass = (u, f, o) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false, ...o });
/** from the depth picture back to metres: dist() along the view, at() in front of the camera. K: 1/scale and offset of the projection, nf: near and far */
const DEPTH = `varying vec2 v;uniform highp sampler2D d;uniform vec4 K;uniform vec2 nf;
float dist(vec2 q){return nf.x*nf.y/(nf.y-texture2D(d,q).r*(nf.y-nf.x));}
vec3 at(vec2 q){float z=dist(q);return vec3((q*2.-1.+K.zw)*K.xy*z,-z);}
`;
const AO = DEPTH + `uniform vec2 p;uniform float R,asp,cy;uniform vec3 up; // leaves of grass do not shade the ground they stand on: up to 4 cm everything is one flat floor
void main(){vec3 P=at(v);float z=-P.z;if(z>170.){gl_FragColor=vec4(1.);return;}
 vec3 l=at(v-vec2(p.x,0.)),r=at(v+vec2(p.x,0.)),b=at(v-vec2(0.,p.y)),t=at(v+vec2(0.,p.y));
 vec3 N=normalize(cross(abs(l.z-P.z)<abs(r.z-P.z)?P-l:r-P,abs(b.z-P.z)<abs(t.z-P.z)?P-b:t-P));bool flr=dot(P,up)+cy<.04;if(flr)N=up;
 float rad=min(R*.5/(z*K.y),.09);vec2 g=mod(floor(gl_FragCoord.xy),4.);float n=mod(g.x*5.+g.y*11.+g.x*g.y*3.,16.)/16.,a=n*6.2832,s=0.;
 for(int i=0;i<12;i++){float k=(float(i)+.35+n*.6)/12.;a+=2.39996;vec3 D=at(v+vec2(cos(a)*asp,sin(a))*rad*k)-P;float q=dot(D,D);if(flr&&dot(P+D,up)+cy<.05)continue;s+=max(0.,1.-q/(R*R))*max(0.,dot(D,N)-.010-z*.00035)/(sqrt(q)+.03);}
 float e=clamp(z/170.,0.,1.)*255.;gl_FragColor=vec4(clamp(1.-s*.20,0.,1.),floor(e)/255.,fract(e),1.);}`;
/** sixteen neighbours cancel the 4x4 pattern of the pass above; neighbours at another depth do not count */
const SOFT = `varying vec2 v;uniform sampler2D t;uniform vec2 p;float z(vec4 c){return(floor(c.g*255.+.5)+c.b)/255.*170.;}
void main(){vec4 c=texture2D(t,v);float o=z(c),s=0.,n=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec4 q=texture2D(t,v+(vec2(float(i),float(j))-1.5)*p);float w=max(.001,1.-abs(z(q)-o)/(.12+o*.012));s+=q.r*w;n+=w;}gl_FragColor=vec4(s/n,c.gb,1.);}`;
/** how far out of focus: 0 sharp, 1 fully soft. F: metres to what the camera looks at */
const COC = 'uniform float F;float coc(float z){return clamp(max((z-F*1.12-1.2)/z*1.3,(F*.42-z)/z*.8),0.,1.);}';
/** four dots become one; a sharp one in front does not colour the soft ones behind it */
const HALF = DEPTH + COC + 'uniform sampler2D t;uniform vec2 p;void main(){vec3 s=vec3(0.);float n=0.,a=0.;for(int i=0;i<4;i++){vec2 q=v+(vec2(float(i%2),float(i/2))-.5)*p;float c=coc(dist(q)),w=c*c+.0005;s+=min(texture2D(t,q).rgb,vec3(3.))*w;n+=w;a=max(a,c);}gl_FragColor=vec4(s/n,a);}';
const LENS = `varying vec2 v;uniform sampler2D t;uniform vec2 p;uniform float m;void main(){vec4 c=texture2D(t,v);float R=c.a*m,n=1.,a=0.;vec3 s=c.rgb;if(R>.6)for(int i=1;i<26;i++){float r=sqrt(float(i)/25.)*R;a+=2.39996;vec4 q=texture2D(t,v+vec2(cos(a),sin(a))*r*p);float w=clamp(q.a*m-r+1.,0.,1.)*smoothstep(0.,.08,q.a)*(1.+.4*max(q.r,max(q.g,q.b)));s+=q.rgb*w;n+=w;}gl_FragColor=vec4(s/n,c.a);}`;
/** closes the gaps between the dots of the lens */
const KNIT = `varying vec2 v;uniform sampler2D t;uniform vec2 p;void main(){vec4 c=texture2D(t,v);vec3 s=c.rgb*4.;float n=4.;for(int i=0;i<9;i++){if(i==4)continue;vec2 o=vec2(float(i%3)-1.,float(i/3)-1.);vec4 q=texture2D(t,v+o*p*1.15);float w=(3.-dot(o,o))*clamp(q.a*6.-.3,0.,1.);s+=q.rgb*w;n+=w;}gl_FragColor=vec4(s/n,c.a);}`;
/** the last pass. Every part sits behind its own switch, so what is off costs nothing */
const OUT = DEPTH + `uniform sampler2D t,b,a,s;uniform vec2 p,ap;uniform mat4 W,O;uniform vec3 hz,cool,warm;uniform float g,f,sh,cut;uniform vec4 tn;
#ifdef DOF
${COC}
#endif
vec3 sq(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){vec4 m=texture2D(t,v);vec3 c=m.rgb;float z=dist(v);vec3 w=(W*vec4(at(v),1.)).xyz;float still=1.;
#ifdef DRAG
 {vec4 o=O*vec4(w,1.);vec2 k=(v-(o.xy/o.w*.5+.5))*cut;float L=length(k/p);if(m.a>.3&&L>1.){k*=min(1.,34./L);still=0.;float n=1.,j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));for(int i=0;i<9;i++){vec4 q=texture2D(t,v-k*((float(i)+j)/9.-.5));float y=smoothstep(.3,.9,q.a);c+=q.rgb*y;n+=y;}c/=n;}}
#endif
#ifdef DOF
 float q0=coc(z);still*=1.-smoothstep(.02,.2,q0);
#endif
#ifdef SHARP
 if(still>0.){vec3 n=sq(texture2D(t,v+vec2(0.,p.y)).rgb),e=sq(texture2D(t,v+vec2(p.x,0.)).rgb),u=sq(texture2D(t,v-vec2(0.,p.y)).rgb),l=sq(texture2D(t,v-vec2(p.x,0.)).rgb),x=sq(c),lo=min(x,min(min(n,e),min(u,l))),hi=max(x,max(max(n,e),max(u,l))),y=clamp(x+(x*4.-n-e-u-l)*sh*still,mix(x,lo,.6),mix(x,hi,.6));c*=(y+.0005)/(x+.0005);}
#endif
#ifdef AO
 {vec2 h=v/ap-.5,i=floor(h),r=h-i;float n=0.,o=0.;for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec2 u=vec2(float(x),float(y));vec4 q=texture2D(a,(i+u+.5)*ap);float e=(floor(q.g*255.+.5)+q.b)/255.*170.,k=(mix(1.-r.x,r.x,u.x)*mix(1.-r.y,r.y,u.y)+.02)*max(.002,1.-abs(e-min(z,170.))/(.10+z*.010));o+=q.r*k;n+=k;}
 o/=n;float l=dot(c,vec3(.3,.6,.1));o=mix(o,1.,clamp((z-95.)/60.,0.,1.));c*=mix(o*o,o,smoothstep(.05,.8,l));}
#endif
#ifdef DOF
 c=mix(c,texture2D(s,v).rgb,smoothstep(.03,.22,q0));
#endif
#ifdef AIR
 {float h=smoothstep(0.,34.,max(abs(w.x)-58.,abs(w.z)-40.)),l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l),.36*h)*(1.-.08*h);c=mix(c,hz,(.10+.10*smoothstep(4.,40.,w.y))*h);}
#endif
#ifdef GLOW
 c+=texture2D(b,v).rgb*g;
#endif
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 vec3 q=gl_FragColor.rgb;float l=dot(q,vec3(.3,.59,.11));
#ifdef TINT
 {float e=clamp((q.g-max(q.r,q.b))*3.4,0.,1.);q=mix(q,vec3(l)*vec3(1.10,1.04,.62),e*tn.x);q=mix(vec3(l),q,tn.y);q+=mix(cool,warm,smoothstep(.10,.75,l))*(1.-l*.6);q=clamp(q,0.,1.);q=mix(q,q*q*(3.-2.*q),tn.z);l=dot(q,vec3(.3,.59,.11));}
#endif
 if(f>0.){q=mix(vec3(l),q,1.05);q=mix(q,q*q*(3.-2.*q),tn.w);vec2 r=v-.5;q*=1.-.42*smoothstep(.16,.62,dot(r,r));}
 gl_FragColor.rgb=q+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}`;
/** colour of the picture: [green held back, saturation, contrast, contrast of the older film look on top], shadows, highlights */
const TINT = [null, { k: [.30, 1, .06, .12], cool: [-.004, 0, .006], warm: [.008, .004, -.006] }, { k: [.44, .97, .16, .12], cool: [-.014, .002, .020], warm: [.022, .008, -.020] }];
const SHARP = [0, .16, .30];

export class Cine {
  /** post: lends its bloom passes and the full-screen square */
  constructor(post) {
    this.p = post; this.r = post.r; this.w = this.h = 0; this.was = new THREE.Matrix4(); this.now = new THREE.Matrix4(); this.pos = new THREE.Vector3(1e6, 0, 0); this.dir = new THREE.Vector3(); this.tmp = new THREE.Vector3(); this.K = new THREE.Vector4(); this.nf = new THREE.Vector2(); this.out = new Map();
    const D = () => ({ d: U(), K: U(this.K), nf: U(this.nf) }); this.D = D; this.ao = pass({ ...D(), p: V2(), R: U(.62), asp: U(1), cy: U(0), up: V3() }, AO); this.soft = pass({ t: U(), p: V2() }, SOFT); this.half = pass({ ...D(), t: U(), p: V2(), F: U(10) }, HALF); this.lens = pass({ t: U(), p: V2(), m: U(7) }, LENS); this.knit = pass({ t: U(), p: V2() }, KNIT);
  }
  /** is there anything here for these settings? */
  static wants(q) { return !!(q.ao || q.stand || q.tint || q.sharp || q.dof || q.drag); }
  size(q) {
    const v = this.r.getDrawingBufferSize(this.v || (this.v = new THREE.Vector2())), key = [v.x, v.y, q.aa, q.ao, q.dof, q.glow].join(); if (key === this.key) return; this.free(); this.key = key; this.w = v.x; this.h = v.y;
    const T = (k, o) => new THREE.WebGLRenderTarget(Math.max(1, v.x / k | 0), Math.max(1, v.y / k | 0), { depthBuffer: false, ...o }), HF = { type: THREE.HalfFloatType }, NR = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.main = T(1, { ...HF, depthBuffer: true, samples: q.aa ? 4 : 0, depthTexture: new THREE.DepthTexture(v.x, v.y, THREE.UnsignedIntType) }); this.L = q.glow ? [4, 8, 16, 32].map((k) => T(k, HF)) : []; this.A = q.ao ? [T(2, NR), T(2, NR)] : []; this.B = q.dof ? [T(2, HF), T(2, HF)] : [];
  }
  free() { if (!this.main) return; for (const t of [this.main, ...this.L, ...this.A, ...this.B]) t.dispose(); this.main.depthTexture.dispose(); this.main = null; this.key = ''; }
  /** the last pass for this set of switches, built once */
  last(q, x) {
    const on = { AO: q.ao, AIR: q.stand, GLOW: q.glow, SHARP: q.sharp, TINT: q.tint, DOF: q.dof && x.cine, DRAG: q.drag && x.cine }, D = Object.keys(on).filter((k) => on[k]), id = D.join(); let m = this.out.get(id); if (m) return m;
    m = pass({ ...this.D(), t: U(), b: U(), a: U(), s: U(), p: V2(), ap: V2(), W: U(new THREE.Matrix4()), O: U(this.was), hz: U(new THREE.Color()), cool: V3(), warm: V3(), g: U(0), f: U(0), sh: U(0), cut: U(.5), tn: U(new THREE.Vector4()), F: U(10) }, OUT, { toneMapped: true, defines: Object.fromEntries(D.map((k) => [k, ''])) }); this.out.set(id, m); return m;
  }
  /** x: {cine: a camera close to the play that the player does not steer by, focus: metres to what it looks at, fog: colour of the air, lamps} */
  render(scene, cam, q, amount, x = {}) {
    const r = this.r, P = this.p; this.size(q); const M = this.main, tx = M.texture, dt = M.depthTexture, W = this.w, H = this.h, ac = r.autoClear, sh = r.shadowMap.autoUpdate; r.setRenderTarget(M); r.autoClear = true; r.render(scene, cam); r.shadowMap.autoUpdate = false;
    const e = cam.projectionMatrix.elements; this.K.set(1 / e[0], 1 / e[5], e[8], e[9]); this.nf.set(cam.near, cam.far);
    if (q.ao) { const u = this.ao.uniforms, [a, b] = this.A; u.d.value = dt; u.p.value.set(1 / W, 1 / H); u.asp.value = H / W; u.cy.value = cam.matrixWorld.elements[13]; u.up.value.set(cam.matrixWorld.elements[1], cam.matrixWorld.elements[5], cam.matrixWorld.elements[9]); P.blit(this.ao, a); this.soft.uniforms.t.value = a.texture; this.soft.uniforms.p.value.set(1 / a.width, 1 / a.height); P.blit(this.soft, b); }
    if (q.glow) P.bloom(tx, W, H, this.L);
    const F = Math.max(1.5, x.focus || 12); if (q.dof && x.cine) { const u = this.half.uniforms, [a, b] = this.B; u.d.value = dt; u.t.value = tx; u.p.value.set(1 / W, 1 / H); u.F.value = F; P.blit(this.half, a); this.lens.uniforms.t.value = a.texture; this.lens.uniforms.p.value.set(1 / a.width, 1 / a.height); this.lens.uniforms.m.value = Math.min(11, H / 150); P.blit(this.lens, b); this.knit.uniforms.t.value = b.texture; this.knit.uniforms.p.value.set(1 / a.width, 1 / a.height); P.blit(this.knit, a); }
    // where everything stood a frame ago; after a cut there is nothing to drag along
    this.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const d = cam.getWorldDirection(this.tmp); if (this.pos.distanceToSquared(cam.position) > 6 || d.dot(this.dir) < .985) this.was.copy(this.now); this.pos.copy(cam.position); this.dir.copy(d);
    const m = this.last(q, x), u = m.uniforms, n = TINT[q.tint]; u.d.value = dt; u.t.value = tx; u.p.value.set(1 / W, 1 / H); u.W.value.copy(cam.matrixWorld); u.f.value = q.film ? 1 : 0; u.g.value = amount * (q.stand ? .72 : 1); u.b.value = q.glow ? this.L[0].texture : null; u.F.value = F; u.sh.value = SHARP[q.sharp || 0]; u.tn.value.set(0, 1, 0, .17);
    if (q.ao) { u.a.value = this.A[1].texture; u.ap.value.set(1 / this.A[1].width, 1 / this.A[1].height); } if (q.dof && x.cine) u.s.value = this.B[0].texture; if (q.stand && x.fog) u.hz.value.copy(x.fog); if (n) { u.tn.value.set(...n.k); u.cool.value.set(...n.cool); u.warm.value.set(...n.warm); }
    P.blit(m, null); this.was.copy(this.now); r.autoClear = ac; r.shadowMap.autoUpdate = sh;
  }
}
