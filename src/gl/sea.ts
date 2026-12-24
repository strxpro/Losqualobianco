import * as THREE from "three";
import { NOISE } from "./noise";
import { loadShark, sharkMaterial } from "./shark";

/**
 * Lo sfondo vivo del sito: un solo canvas fisso dietro la pagina.
 *  – ogni sezione dichiara data-zone="paper" oppure data-zone="sea:<foto>:<ombra>"
 *  – fra carta e mare il confine è una battigia animata (schiuma, sabbia bagnata)
 *  – fra due foto il passaggio è un morph liquido guidato dallo scroll
 */
export type Mood = { swell: number; grey: number; night: number; dir: number };
export const CALM: Mood = { swell: 0, grey: 0, night: 0, dir: 0 };
export type Zone = { top: number; tex: string | null; shade: number };

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform float uT,uPx,uEdge,uMorph,uScroll,uDay,uSharkOn,uIn; uniform vec3 uMood; uniform vec2 uFlow,uWind;
uniform sampler2D uA,uB,uG,uS; uniform vec2 uAp,uBp; uniform vec2 uZA,uZB; uniform vec4 uRip[6];
${NOISE}
vec2 cover(vec2 f,vec2 pan,float ta){ vec2 r=uRes; float sa=r.x/r.y; vec2 s=sa>ta?vec2(1.,ta/sa):vec2(sa/ta,1.); s*=.93; vec2 u=(f/r-.5)*s; vec2 lim=(1.-s)*.5; return .5+u+clamp(pan,-1.,1.)*lim; }
vec3 water(sampler2D t,vec2 f,vec2 pan,float ta,float shade,vec2 extra){
  vec2 p=f/(uPx*420.);
  vec2 d=vec2(no(p*2.1+vec2(uT*.11,uT*.05)),no(p*2.3-vec2(uT*.07,uT*.09)+7.))-.5;
  vec2 e=vec2(no(p*8.+uT*.32),no(p*8.4-uT*.28+3.))-.5;
  float sw=uMood.x;
  vec2 q=d*(.010+.010*sw)+e*(.0032+.0050*sw)+extra; float sp=0.;
  // vento: creste che corrono nella direzione vera, più alte quanto più è alta l'onda prevista
  float cr=0.; if(sw>.01){ vec2 z=f/uPx; float al=dot(z,uWind), ac=dot(z,vec2(-uWind.y,uWind.x)); float w1=no(vec2(ac*.011,al*.006)+uFlow.x*.05)*7., w2=no(vec2(ac*.026+4.,al*.013)-uFlow.x*.08)*6.; float a1=al*.058-uFlow.x*1.7+w1, a2=al*.125-uFlow.x*2.5+w2; cr=(1.-abs(sin(a1)))*(.45+.55*no(z*.02+3.))*1.15+(1.-abs(sin(a2)))*.45-.62; q+=uWind*cr*.0075*sw; }
  for(int i=0;i<6;i++){ vec4 r=uRip[i]; if(r.w<=0.) continue; vec2 v=(f-r.xy)/uRes.y; float l=length(v),x=l-r.z*.26; float w=sin(x*92.)*exp(-abs(x)*26.)*exp(-r.z*1.5)*r.w; q+=normalize(v+1e-5)*w*.010; sp+=max(w,0.); }
  vec3 c=texture2D(t,cover(f,pan,ta)+q).rgb;
  float a=no(p*3.4+vec2(uT*.20,-uT*.13)+d*2.), b=no(p*5.1-vec2(uT*.16,uT*.10)-d*2.); float k=pow(1.-abs(a+b-1.),10.);
  float wet=smoothstep(.02,.22,c.b-c.r);
  c+=vec3(.55,.92,.95)*k*.16*wet*(1.-shade)*(1.-uMood.y*.7);
  if(sw>.01){ c*=1.+cr*.26*min(sw,1.2); c+=vec3(.42,.62,.66)*pow(max(cr+.12,0.),3.)*.55*min(sw,1.2); float bro=no(p*19.+uWind*uFlow.x*.3)*.6+no(p*44.-uFlow.x*.2)*.4; float cap=smoothstep(.34,.62,cr+(no(p*4.2+uWind*uFlow.x*.16)-.5)*.75)*smoothstep(.62,1.15,sw); c=mix(c,vec3(.94,.975,.99),cap*smoothstep(.36,.62,bro)*.85); }
  if(uMood.y>.01){ float l=dot(c,vec3(.25,.6,.15)); c=mix(c,vec3(l)*vec3(.70,.90,1.02),uMood.y*.62)*(1.-uMood.y*.24); }
  if(uMood.z>.01) c=mix(c,c*vec3(.20,.33,.52)+vec3(.0,.012,.035),uMood.z); c+=vec3(.8,1.,1.)*sp*.20*wet;
  if(uSharkOn>.001){ vec2 su=f/uRes+q*2.4; float s=0.; for(int i=0;i<5;i++){ vec2 o=vec2(mod(float(i),3.)-1.,float(i)*.5-1.)*.0035; s+=texture2D(uS,su+o).r; } s/=5.; c=mix(c,vec3(.004,.05,.085),s*.70*uSharkOn*wet); }
  c=mix(c,vec3(.012,.050,.088),shade);
  return c;
}
vec3 paper(vec2 f){ vec2 u=vec2(f.x,-(uRes.y-f.y)-uScroll*uPx)/(uPx*vec2(1024.,768.)); float g=texture2D(uG,u).r; vec3 c=vec3(.953,.965,.973); vec2 p=vec2(f.x,(uRes.y-f.y)+uScroll*uPx*.6)/(uPx*520.); float k=pow(1.-abs(no(p*1.6+uT*.05)+no(p*2.3-uT*.04)-1.),6.); return c*(1.+(g-.5)*.022)+vec3(.012,.020,.022)*(k-.25); }
void main(){
  vec2 f=gl_FragCoord.xy; float Y=(uRes.y-f.y)/uPx, X=f.x/uPx; vec3 col;
  bool pa=uZA.x<.5, pb=uZB.x<.5;
  if(pa==pb){
    if(pa) col=paper(f);
    else { float n=fb(f/(uPx*300.)+vec2(0.,uT*.03)); float m=uMorph*1.5-n*.62+(.5-Y*uPx/uRes.y)*-.42-.12; float w=smoothstep(0.,.20,m);
      vec2 g=vec2(n-.5)*.10; vec3 A=vec3(0),B=vec3(0);
      if(w<.999) A=water(uA,f,uAp,uAp.y>9.?1.3333:1.3333,uZA.y,g*w);
      if(w>.001) B=water(uB,f,uBp,1.3333,uZB.y,-g*(1.-w));
      col=mix(A,B,w); float rim=smoothstep(.0,.08,m)*smoothstep(.22,.10,m)*step(.001,uMorph)*step(uMorph,.999); col+=vec3(.62,.93,.95)*rim*.30; }
  } else {
    float lap=sin(uT*.55)*.5+.5; float n=fb(vec2(X*.0062,uT*.10)), n2=no(vec2(X*.021,uT*.22+4.));
    float dir=pa?1.:-1.;                                   // +1: carta sopra, mare sotto
    float e=uEdge+(n-.5)*92.+(n2-.5)*20.+dir*(6.-lap*26.);
    float s=(Y-e)*dir;                                      // >0 nel mare
    if(s>0.){
      vec3 w=pa?water(uB,f,uBp,1.3333,uZB.y,vec2(0)):water(uA,f,uAp,1.3333,uZA.y,vec2(0));
      float sh=exp(-s/95.); w=mix(w,vec3(.52,.87,.885),sh*.72); w=mix(w,paper(f),exp(-s/20.)*.55);
      float l=fb(vec2(X*.045,Y*.06-uT*.12*dir)), l2=fb(vec2(X*.03+9.,Y*.05+uT*.1*dir));
      float f1=smoothstep(20.+l*26.,2.,s), f2=smoothstep(9.,0.,abs(s-(46.+l2*34.+lap*16.)))*smoothstep(.36,.66,l);
      float f3=smoothstep(6.,0.,abs(s-(98.+l*44.)))*smoothstep(.46,.72,l2)*.6;
      col=mix(w,vec3(.985,.995,1.),clamp(f1*(.60+.5*l)+f2*.75+f3,0.,1.));
    } else { float g=-s; col=paper(f); float wetL=smoothstep(64.+n2*26.,8.,g); col=mix(col,col*vec3(.835,.880,.895),wetL*.62); col=mix(col,vec3(1.),smoothstep(5.,0.,abs(g-(30.+n2*24.)))*smoothstep(.45,.7,no(vec2(X*.05,3.)))*.55); }
  }
  float lum=dot(col,vec3(.3,.6,.1)); vec3 warm=mix(col*vec3(1.13,.965,.80)+vec3(.045,.018,0.),col,.0); if(!(pa&&pb)) col=mix(col,warm,uDay*.75*smoothstep(1.02,.55,lum));
  col+=(h21(f+uT)-.5)*.010;
  gl_FragColor=vec4(col,1.);
}`;

export class Sea {
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private m: THREE.ShaderMaterial;
  private tex = new Map<string, THREE.Texture>();
  private blank = new THREE.DataTexture(new Uint8Array([20, 120, 150, 255]), 1, 1);
  private rips: THREE.Vector4[] = Array.from({ length: 6 }, () => new THREE.Vector4());
  private ri = 0;
  private last = 0;
  private lastRip = 0;
  private rt: THREE.WebGLRenderTarget | null = null;
  private sScene: THREE.Scene | null = null;
  private sCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -5, 5);
  private sMesh: THREE.Mesh | null = null;
  private sp = { x: -1.2, y: 0.1, a: 0, v: 0 };
  private ptr = { x: 0, y: 0, on: false, t: 0 };
  private w = 1;
  private h = 1;
  zones: Zone[] = [];
  /** Com'è il mare da mostrare: onda (0–1,5), grigio, notte e direzione verso cui soffia il vento (radianti, 0 = destra). */
  want: Mood = CALM;
  small: boolean;
  shark = false;
  calm = false;   // solo carta a schermo

  constructor(canvas: HTMLCanvasElement) {
    this.small = Math.min(window.innerWidth, window.innerHeight) < 700;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", stencil: false, depth: false });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.blank.needsUpdate = true;
    const g = this.load("granito", true);
    this.m = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: FRAG,
      uniforms: {
        uRes: { value: new THREE.Vector2() }, uT: { value: 0 }, uPx: { value: 1 }, uEdge: { value: 1e5 }, uMorph: { value: 0 }, uScroll: { value: 0 }, uDay: { value: 0 },
        uSharkOn: { value: 0 }, uIn: { value: 1 }, uMood: { value: new THREE.Vector3() }, uFlow: { value: new THREE.Vector2() }, uWind: { value: new THREE.Vector2(1, 0) }, uA: { value: this.blank }, uB: { value: this.blank }, uG: { value: g }, uS: { value: this.blank },
        uAp: { value: new THREE.Vector2() }, uBp: { value: new THREE.Vector2() }, uZA: { value: new THREE.Vector2(1, 0) }, uZB: { value: new THREE.Vector2(1, 0) }, uRip: { value: this.rips },
      },
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m);
    q.frustumCulled = false;
    this.scene.add(q);
    this.resize();
  }

  load(name: string, repeat = false): THREE.Texture {
    const key = repeat ? name : this.small ? name + "-m" : name;
    let t = this.tex.get(key);
    if (!t) {
      t = new THREE.TextureLoader().load(`/sea/${key}.webp`);
      t.colorSpace = THREE.NoColorSpace;
      t.generateMipmaps = repeat;
      t.minFilter = repeat ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
      if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      this.tex.set(key, t);
    }
    return t;
  }
  async ready(name: string) {
    const t = this.load(name);
    const t0 = performance.now();
    while (!t.image && performance.now() - t0 < 6000) await new Promise((r) => setTimeout(r, 40));
  }

  resize() {
    this.w = window.innerWidth;
    this.h = this.r.domElement.clientHeight || window.innerHeight;
    const px = Math.min(window.devicePixelRatio || 1, this.small ? 1.35 : 1.5);
    this.r.setPixelRatio(px);
    this.r.setSize(this.w, this.h, false);
    this.m.uniforms.uRes.value.set(Math.floor(this.w * px), Math.floor(this.h * px));
    this.m.uniforms.uPx.value = px;
    this.sCam.left = -this.w / this.h;
    this.sCam.right = this.w / this.h;
    this.sCam.updateProjectionMatrix();
  }

  async addShark() {
    const g = await loadShark();
    const mat = sharkMaterial();
    mat.fragmentShader = "precision highp float; void main(){ gl_FragColor=vec4(1.); }";
    this.sMesh = new THREE.Mesh(g, mat);
    this.sMesh.frustumCulled = false;
    this.sScene = new THREE.Scene();
    this.sScene.add(this.sMesh);
    this.rt = new THREE.WebGLRenderTarget(384, Math.round((384 * this.h) / this.w), { depthBuffer: false });
    this.m.uniforms.uS.value = this.rt.texture;
    this.shark = true;
  }

  pointer(x: number, y: number, now: number) {
    const dx = x - this.ptr.x, dy = y - this.ptr.y;
    this.ptr = { x, y, on: true, t: now };
    if (now - this.lastRip > 0.13 && dx * dx + dy * dy > 40) {
      this.lastRip = now;
      this.ripple(x, y, 0.55);
    }
  }
  ripple(x: number, y: number, k = 1) {
    const px = this.m.uniforms.uPx.value as number;
    this.rips[this.ri].set(x * px, (this.h - y) * px, 0.001, k);
    this.ri = (this.ri + 1) % 6;
  }

  frame(t: number, scroll: number, day: number, still = false) {
    const u = this.m.uniforms, dt = Math.min(0.05, t - this.last);
    this.last = t;
    u.uT.value = still ? 12 : t;
    u.uScroll.value = scroll;
    u.uDay.value = day;
    const M = u.uMood.value as THREE.Vector3, W = u.uWind.value as THREE.Vector2, k = still ? 1 : 1 - Math.exp(-dt * 2.4), w = this.want;
    M.set(M.x + (w.swell - M.x) * k, M.y + (w.grey - M.y) * k, M.z + (w.night - M.z) * k);
    W.set(W.x + (Math.cos(w.dir) - W.x) * k * 0.6, W.y + (Math.sin(w.dir) - W.y) * k * 0.6); if (W.lengthSq() < 0.05) W.set(Math.cos(w.dir), Math.sin(w.dir)); W.normalize();
    u.uFlow.value.x = still ? 0 : (u.uFlow.value.x + dt * (0.5 + M.x * 0.9)) % 2000;
    for (const r of this.rips) if (r.w > 0) { r.z += dt; if (r.z > 3.2) r.w = 0; }
    const Z = this.zones;
    if (Z.length) {
      let i = 0;
      while (i < Z.length - 1 && Z[i + 1].top <= scroll) i++;
      const a = Z[i], b = Z[i + 1];
      const edge = b ? b.top - scroll : 1e5;
      const inView = b && edge < this.h + 140;
      const near = Z[i - 1] && scroll - a.top < 120 && !inView;   // la battigia resta visibile ancora un attimo
      const A = near ? Z[i - 1] : a, B = near ? a : inView ? b! : a;
      const E = near ? a.top - scroll : inView ? edge : 1e5;
      const pan = (z: Zone, n: Zone | undefined) => 1 - 2 * Math.min(1, Math.max(0, (scroll + this.h - z.top) / ((n ? n.top : z.top + this.h * 1.2) - z.top + this.h)));
      const idx = Z.indexOf(A), idB = Z.indexOf(B);
      this.calm = !A.tex && !B.tex;
      u.uZA.value.set(A.tex ? 1 : 0, A.shade);
      u.uZB.value.set(B.tex ? 1 : 0, B.shade);
      if (A.tex) { u.uA.value = this.load(A.tex); u.uAp.value.set(0.2, pan(A, Z[idx + 1])); if (A.tex === "a7" && idx === 0) u.uAp.value.set(this.w < this.h ? -0.62 : 0.2, this.w < this.h ? -0.4 : -1); }
      if (B.tex) { u.uB.value = this.load(B.tex); u.uBp.value.set(-0.2, pan(B, Z[idB + 1])); }
      if (Z[i + 1]?.tex) this.load(Z[i + 1].tex!);
      if (Z[i + 2]?.tex) this.load(Z[i + 2].tex!);
      u.uEdge.value = E;
      u.uMorph.value = A !== B && A.tex && B.tex ? Math.min(1, Math.max(0, 1 - E / this.h)) : 0;
      const on = this.shark && !still && i === 0 && scroll < this.h ? 1 : 0;
      u.uSharkOn.value += (on - u.uSharkOn.value) * 0.05;
      if (u.uSharkOn.value > 0.01 && this.sMesh && this.rt && this.sScene) this.swim(t, dt);
    }
    this.r.render(this.scene, this.cam);
  }

  /** L'ombra dello squalo sotto la superficie: segue con calma il puntatore. */
  private swim(t: number, dt: number) {
    const asp = this.w / this.h, s = this.sp, m = this.sMesh!;
    const idle = !this.ptr.on || t - this.ptr.t > 4;
    const tx = idle ? Math.cos(t * 0.13) * asp * 0.72 : (this.ptr.x / this.w * 2 - 1) * asp;
    const ty = idle ? Math.sin(t * 0.26) * 0.42 - 0.1 : 1 - (this.ptr.y / this.h) * 2;
    const want = Math.atan2(ty - s.y, tx - s.x);
    const d = Math.atan2(Math.sin(want - s.a), Math.cos(want - s.a));
    s.a += Math.max(-0.75, Math.min(0.75, d)) * dt * 1.15;
    const dist = Math.hypot(tx - s.x, ty - s.y);
    s.v += ((0.1 + Math.min(0.2, dist * 0.16)) - s.v) * dt * 1.5;
    s.x += Math.cos(s.a) * s.v * dt;
    s.y += Math.sin(s.a) * s.v * dt;
    const L = this.small ? 0.62 : 0.5;
    m.scale.setScalar(L);
    m.position.set(s.x, s.y, 0);
    m.rotation.set(0, 0, 0);
    // vista dall'alto: dorso verso la camera, naso lungo la direzione di marcia
    m.quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), s.a + Math.PI));
    const mu = (m.material as THREE.ShaderMaterial).uniforms;
    mu.uT.value = t * (2.2 + s.v * 9);
    mu.uSwim.value = 1.1;
    this.r.setRenderTarget(this.rt);
    this.r.setClearColor(0x000000, 1);
    this.r.clear();
    this.r.render(this.sScene!, this.sCam);
    this.r.setRenderTarget(null);
  }

  dispose() {
    this.tex.forEach((t) => t.dispose());
    this.rt?.dispose();
    this.m.dispose();
    this.r.dispose();
  }
}
