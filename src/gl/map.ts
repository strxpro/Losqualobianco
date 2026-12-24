import * as THREE from "three";
import { BASE, MAP, project, STOPS } from "@/lib/geo";
import { NOISE } from "./noise";

/** Plastico dell'arcipelago: quote e coste reali, mare colorato per distanza dalla riva, rotte che evitano la terra. */
const WU = 10, DU = (WU * MAP.h) / MAP.w, EX = (WU / (MAP.w * MAP.metersPerPx)) * 3.1;
const GW = 256, GH = Math.round((GW * MAP.h) / MAP.w), CELL = (MAP.w * MAP.metersPerPx) / GW;
type P = [number, number];

const VERT = `uniform sampler2D uM; varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec2 t=texture2D(uM,uv).rg; float h=t.r*t.r*400.; vec3 p=position; p.y=h*${EX.toFixed(8)}-step(t.g,.5)*.004; vP=p; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const FRAG = /* glsl */ `
precision highp float; uniform sampler2D uM; uniform float uT; uniform vec3 uBg; varying vec2 vU; varying vec3 vP; ${NOISE}
const vec2 PX=vec2(${(1 / MAP.w).toFixed(8)},${(1 / MAP.h).toFixed(8)});
float H(vec2 u){ float r=texture2D(uM,u).r; return r*r*400.; }
void main(){
  vec3 t=texture2D(uM,vU).rgb; float g=t.g*2.-1.004; float sd=sign(g)*g*g*220.;          // pixel dalla costa (>0 terra)
  float land=smoothstep(-.35,.35,sd); vec3 L=normalize(vec3(-.62,.55,.42));
  vec2 e=PX*1.25; float hx=H(vU+vec2(e.x,0.))-H(vU-vec2(e.x,0.)), hy=H(vU+vec2(0.,e.y))-H(vU-vec2(0.,e.y));
  vec3 n=normalize(vec3(-hx*.020,1.,hy*.020)); float d=max(dot(n,L),0.);
  float h=H(vU), sh=1.; for(int i=1;i<9;i++){ float k=float(i)*2.4; vec2 q=vU+vec2(L.x,-L.z)*PX*k; sh=min(sh,1.-clamp((H(q)-h-k*9.5)/26.,0.,1.)); }
  vec3 rock=mix(vec3(.86,.80,.75),vec3(.965,.955,.94),smoothstep(.5,5.,sd)); rock=mix(rock,vec3(.80,.835,.80),smoothstep(24.,130.,h)*.45);
  vec3 lc=rock*(.36+.92*d*mix(.45,1.,sh))*mix(.72,1.,t.b); float ct=abs(fract(h/50.+.5)-.5)*50.; lc*=1.-.10*smoothstep(2.6,.6,ct)*step(20.,h);
  float w=max(-sd,0.), nz=(no(vU*vec2(52.,42.))-.5)*w*.34; w+=nz;
  vec3 sc=mix(vec3(.42,.84,.84),vec3(.045,.56,.67),smoothstep(0.,7.,w)); sc=mix(sc,vec3(.020,.30,.44),smoothstep(5.,26.,w)); sc=mix(sc,uBg,smoothstep(18.,92.,w));
  float iso=0.; iso+=smoothstep(.55,.0,abs(w-9.)); iso+=smoothstep(.65,.0,abs(w-22.))*.7; iso+=smoothstep(.8,.0,abs(w-44.))*.45; sc+=vec3(.35,.62,.68)*iso*.17;
  vec2 q=vU*vec2(150.,122.); float gl=pow(1.-abs(no(q+uT*.35)+no(q*1.7-uT*.28)-1.),12.); sc+=vec3(.5,.8,.85)*gl*.10;
  float foam=smoothstep(1.5+sin(uT*.8+vU.x*60.)*.5,.1,max(-sd,0.)); sc=mix(sc,vec3(.95,.99,1.),foam*.65);
  vec3 c=mix(sc,lc,land);
  vec2 b=min(vU,1.-vU); float edge=smoothstep(0.,.085,min(b.x,b.y*.9)); c=mix(uBg,c,edge);
  gl_FragColor=vec4(c,1.);
}`;

export type Leg = { nm: number };
export class ArchiMap {
  private r: THREE.WebGLRenderer;
  private s = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  private m: THREE.ShaderMaterial;
  private grid: Uint8Array | null = null;   // 0 terra, altrimenti distanza dalla costa in celle (max 255)
  private route: THREE.Mesh | null = null;
  private rm: THREE.ShaderMaterial;
  private boat = new THREE.Group();
  private curve: THREE.CatmullRomCurve3 | null = null;
  private legs = new Map<string, { pts: P[]; m: number }>();
  private az = 0.12; private po = 0.86; private taz = 0.12; private tpo = 0.86; private dist = 13; private s0 = 0; private grow = 1;
  private w = 1; private h = 1; private left = 0;
  private v = new THREE.Vector3();
  ready: Promise<void>;

  constructor(canvas: HTMLCanvasElement) {
    const small = Math.min(innerWidth, innerHeight) < 700;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.r.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5));
    const bg = new THREE.Color(0.014, 0.075, 0.125);
    this.r.setClearColor(bg, 1);
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = THREE.LinearFilter;
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uM: { value: tex }, uT: { value: 0 }, uBg: { value: bg } } });
    const g = new THREE.PlaneGeometry(WU, DU, small ? 230 : 380, small ? 187 : 310).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, this.m);
    mesh.frustumCulled = false; mesh.visible = false;
    this.s.add(mesh);
    this.rm = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uN: { value: 40 }, uG: { value: 0 } },
      vertexShader: "varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "precision highp float; varying vec2 vU; uniform float uT,uN,uG; void main(){ if(vU.x>uG) discard; float a=smoothstep(.34,.40,abs(fract(vU.x*uN-uT*.55)-.5)); gl_FragColor=vec4(1.,.80,.0,1.-a); if(gl_FragColor.a<.05) discard; }",
    });
    this.makeBoat();
    this.ready = new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => {
        tex.image = im; tex.needsUpdate = true; mesh.visible = true;
        const c = document.createElement("canvas"); c.width = GW; c.height = GH;
        const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(im, 0, 0, GW, GH);
        const d = x.getImageData(0, 0, GW, GH).data; this.grid = new Uint8Array(GW * GH);
        for (let i = 0; i < GW * GH; i++) { const q = (d[i * 4 + 1] / 255) * 2 - 1.004, sd = q * q * 220 * (GW / MAP.w); this.grid[i] = q > -0.03 ? 0 : Math.min(255, Math.max(1, Math.round(sd * 8))); }
        ok();
      };
      im.onerror = () => no(new Error("mappa"));
      im.src = "/3d/arcipelago.webp";
    });
  }

  private makeBoat() {
    const sh = new THREE.Shape(); sh.moveTo(-0.5, -0.17); sh.lineTo(0.16, -0.17); sh.quadraticCurveTo(0.42, -0.12, 0.5, 0); sh.quadraticCurveTo(0.42, 0.12, 0.16, 0.17); sh.lineTo(-0.5, 0.17); sh.closePath();
    const basic = (c: number) => new THREE.MeshBasicMaterial({ color: c });
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-Math.PI / 2), basic(0xffffff));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.2).translate(-0.08, 0.165, 0), basic(0xb9c6cf));
    const con = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.17, 0.14).translate(-0.02, 0.24, 0), basic(0x1d4a80));
    const eng = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.12).translate(-0.56, 0.12, 0), basic(0x1b2a36));
    const wg = new THREE.PlaneGeometry(1.7, 0.62, 1, 1).rotateX(-Math.PI / 2).translate(-1.35, 0.015, 0);
    const wake = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "precision mediump float; varying vec2 u; void main(){ float k=1.-u.x; float s=abs(u.y-.5)*2.; float a=smoothstep(.22,.0,abs(s-k*.85))*(1.-k)+smoothstep(.35,0.,s)*(1.-k)*.6; gl_FragColor=vec4(1.,1.,1.,a*.8);}" }));
    this.boat.add(hull, deck, con, eng, wake); this.boat.scale.setScalar(0.24); this.boat.visible = false; this.s.add(this.boat);
  }

  resize(w: number, h: number, left = 0) {
    this.w = w; this.h = h; this.left = left; this.r.setSize(w, h, false); this.cam.aspect = w / h;
    const a = (w - left) / h; if (a < 1 && this.tpo > 0.8) this.tpo = this.po = 0.52; this.dist = Math.max(9.8, 14.6 / Math.max(0.515, Math.min(1.5, a)));
    this.cam.setViewOffset(w, h, -left / 2, a < 1 ? -h * 0.03 : 0, w, h); this.cam.updateProjectionMatrix();
  }
  drag(dx: number, dy: number) { this.taz = Math.max(-0.95, Math.min(0.95, this.taz - dx * 0.0045)); this.tpo = Math.max(0.34, Math.min(1.16, this.tpo - dy * 0.0035)); }

  // ── rotta: A* sul mare, poi si tira il filo
  private cell(p: P): P { return [Math.round(p[0] * (GW - 1)), Math.round(p[1] * (GH - 1))]; }
  private snap(c: P): P { const g = this.grid!; for (let r = 0; r < 14; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { if (Math.max(Math.abs(x), Math.abs(y)) !== r) continue; const X = c[0] + x, Y = c[1] + y; if (X > 0 && Y > 0 && X < GW - 1 && Y < GH - 1 && g[Y * GW + X] > 0 && this.open.has(Y * GW + X)) return [X, Y]; } return c; }
  private _open: Set<number> | null = null;
  /** solo il mare raggiungibile da Conca Verde (niente stagni) */
  private get open() { if (this._open) return this._open; const g = this.grid!, st = [120 * GW + 130], seen = new Set<number>(st); while (st.length) { const i = st.pop()!, x = i % GW, y = (i / GW) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = Y * GW + X; if (X > 0 && Y > 0 && X < GW - 1 && Y < GH - 1 && g[k] > 0 && !seen.has(k)) { seen.add(k); st.push(k); } } } return (this._open = seen); }
  private see(a: P, b: P) { const g = this.grid!, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let i = 1; i < n; i++) { const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), y = Math.round(a[1] + ((b[1] - a[1]) * i) / n); if (g[y * GW + x] < 5) return false; } return true; }
  private path(a: P, b: P): P[] {
    const g = this.grid!, N = GW * GH, S = a[1] * GW + a[0], E = b[1] * GW + b[0], cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap: [number, number][] = [[0, S]];
    cost[S] = 0;
    const push = (v: [number, number]) => { let i = heap.push(v) - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) {
      const [, i] = pop(); if (i === E) break; const x = i % GW, y = (i / GW) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy, k = Y * GW + X; if (X < 1 || Y < 1 || X >= GW - 1 || Y >= GH - 1 || !g[k]) continue; const c = cost[i] + Math.hypot(dx, dy) * (g[k] < 24 ? 2.2 : 1); if (c < cost[k]) { cost[k] = c; from[k] = i; push([c + Math.hypot(X - b[0], Y - b[1]), k]); } }
    }
    const raw: P[] = []; for (let i = E; i !== -1 && raw.length < 4000; i = from[i]) raw.push([i % GW, (i / GW) | 0]); raw.reverse();
    const out: P[] = [raw[0]]; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !this.see(raw[i], raw[j])) j--; out.push(raw[j]); i = j; } return out;
  }
  private leg(a: string, b: string) {
    const k = a < b ? a + ">" + b : b + ">" + a; let l = this.legs.get(k);
    if (!l) { const [p, q] = (a < b ? [a, b] : [b, a]).map((id) => { const s = id === "base" ? BASE : STOPS.find((x) => x.id === id)!; return this.snap(this.cell(project(s.lon, s.lat))); }); const pts = this.path(p, q); let m = 0; for (let i = 1; i < pts.length; i++) m += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * CELL; l = { pts, m }; this.legs.set(k, l); }
    return { pts: a < b ? l.pts : [...l.pts].reverse(), m: l.m };
  }
  private world(c: P, y = 0.03) { return new THREE.Vector3((c[0] / (GW - 1) - 0.5) * WU, y, (c[1] / (GH - 1) - 0.5) * DU); }

  /** Restituisce le miglia nautiche totali, andata e ritorno a Conca Verde. */
  setRoute(ids: string[]): number {
    if (this.route) { this.s.remove(this.route); this.route.geometry.dispose(); this.route = null; }
    this.curve = null; this.boat.visible = false;
    if (!ids.length || !this.grid) return 0;
    const seq = ["base", ...ids, "base"], pts: P[] = []; let m = 0;
    for (let i = 1; i < seq.length; i++) { const l = this.leg(seq[i - 1], seq[i]); m += l.m; pts.push(...(i > 1 ? l.pts.slice(1) : l.pts)); }
    // andata e ritorno identici: scosta di un filo il ritorno, così si leggono entrambi
    const w = pts.map((p) => this.world(p)); if (ids.length === 1) { const k = w.length >> 1; for (let i = k + 1; i < w.length - 1; i++) w[i].x += 0.05; }
    const c = new THREE.CatmullRomCurve3(w, false, "centripetal", 0.5), len = c.getLength();
    this.curve = c; this.route = new THREE.Mesh(new THREE.TubeGeometry(c, Math.min(900, Math.ceil(len * 26)), 0.021, 5), this.rm); this.route.renderOrder = 2; this.s.add(this.route);
    this.rm.uniforms.uN.value = Math.max(8, Math.round(len * 5.2)); this.grow = 0; this.s0 = 0; this.boat.visible = true;
    return m / 1852;
  }

  /** Posizione a schermo di una coordinata reale. */
  screen(lon: number, lat: number): [number, number] {
    const [u, v] = project(lon, lat); this.v.set((u - 0.5) * WU, 0.05, (v - 0.5) * DU).project(this.cam);
    return [(this.v.x * 0.5 + 0.5) * this.w, (-this.v.y * 0.5 + 0.5) * this.h];
  }

  frame(t: number, dt: number) {
    this.az += (this.taz - this.az) * Math.min(1, dt * 7); this.po += (this.tpo - this.po) * Math.min(1, dt * 7);
    const T = new THREE.Vector3(0.75, 0, 0.55), D = this.dist, a = this.az + Math.sin(t * 0.12) * 0.025;
    this.cam.position.set(T.x + Math.sin(a) * Math.sin(this.po) * D, Math.cos(this.po) * D, T.z + Math.cos(a) * Math.sin(this.po) * D); this.cam.lookAt(T);
    this.m.uniforms.uT.value = this.rm.uniforms.uT.value = t;
    this.grow = Math.min(1, this.grow + dt * 0.75); this.rm.uniforms.uG.value = this.grow;
    if (this.curve) {
      this.s0 = (this.s0 + (dt * 0.55) / this.curve.getLength()) % 1;
      const k = Math.min(this.s0, this.grow), p = this.curve.getPointAt(k), q = this.curve.getTangentAt(k);
      this.boat.position.copy(p); this.boat.position.y = 0.012 + Math.sin(t * 5) * 0.004; this.boat.rotation.y = Math.atan2(-q.z, q.x);
    }
    this.r.render(this.s, this.cam);
  }
  dispose() { this.r.dispose(); this.m.dispose(); this.rm.dispose(); this.s.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); }
}
