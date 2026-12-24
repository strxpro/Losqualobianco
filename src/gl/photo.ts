/**
 * Una foto vera che respira: l'acqua (e solo l'acqua, riconosciuta dal colore) si muove piano,
 * e quando la foto cambia un'onda la porta via. WebGL puro, un solo rettangolo: leggero anche sul telefono.
 */
const VS = "attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B;uniform vec2 sA,sB,fA,fB,R;uniform float T,M,ZA,ZB,hA,hB;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec2 cov(vec2 u,vec2 s,vec2 f,float z){float a=R.x/R.y,b=s.x/s.y;vec2 k=(a>b?vec2(1.,b/a):vec2(a/b,1.))/z;return u*k+(vec2(f.x,1.-f.y))*(1.-k);}
vec3 shot(sampler2D t,vec2 u,float hz){vec3 c=texture2D(t,u).rgb;float w=smoothstep(.03,.2,min(c.b,c.g+.06)-c.r)*smoothstep(hz+.01,hz-.05,u.y);
vec2 q=u*vec2(26.,40.);vec2 d=vec2(n(q+T*.9)-.5,n(q.yx*1.3-T*.8)-.5)*vec2(.0075,.0055)*w;vec3 k=texture2D(t,u+d).rgb;
float g=pow(1.-abs(n(q*.9+vec2(T*.6,-T*.35))+n(q*1.4-T*.5)-1.),7.);return k+g*w*.085;}
void main(){vec2 u=v;vec3 a=shot(A,cov(u,sA,fA,ZA),hA);if(M<=0.){gl_FragColor=vec4(a,1.);return;}
float e=u.x*.82+u.y*.18+(n(vec2(u.y*3.2,T*.5))-.5)*.22+(n(vec2(u.y*11.,T*1.1))-.5)*.05;float x=(M*1.5-.25)-e;
vec2 p=vec2(-.06,.0)*smoothstep(.22,0.,abs(x));vec3 b=shot(B,cov(u+p*.6,sB,fB,ZB),hB);vec3 c=mix(shot(A,cov(u+p,sA,fA,ZA),hA),b,smoothstep(-.012,.012,x));
float foam=smoothstep(.055,0.,abs(x-.01))*(.55+.45*n(u*vec2(60.,90.)+T))+smoothstep(.03,0.,abs(x-.1))*.28;gl_FragColor=vec4(mix(c,vec3(.97,1.,1.),clamp(foam,0.,1.)*step(.001,M)*step(M,.999)),1.);}`;
type Tex = { t: WebGLTexture; w: number; h: number };
/** sea: a che altezza comincia l'acqua (0 = tutta la foto, 0.5 = da metà in giù) */
export type Shot = { src: string; x?: number; y?: number; sea?: number };
export class PhotoStage {
  private gl: WebGLRenderingContext; private u: Record<string, WebGLUniformLocation | null> = {}; private tex = new Map<string, Promise<Tex>>();
  private a: { x: Tex; s: Shot; t0: number } | null = null; private b: { x: Tex; s: Shot; t0: number } | null = null;
  private m = 0; private raf = 0; private last = 0; private time = 0; private seen = true; private want = ""; private odd = false; private dead = false;
  private io: IntersectionObserver; private ro: ResizeObserver;
  constructor(private c: HTMLCanvasElement, private still = false) {
    const gl = c.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) throw new Error("webgl");
    this.gl = gl;
    const P = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(P, o); }
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error("shader");
    gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    for (const k of ["A", "B", "sA", "sB", "fA", "fB", "R", "T", "M", "ZA", "ZB", "hA", "hB"]) this.u[k] = gl.getUniformLocation(P, k);
    gl.uniform1i(this.u.A, 0); gl.uniform1i(this.u.B, 1);
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(c); this.fit();
    this.io = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }); this.io.observe(c);
  }
  private fit() { const d = Math.min(devicePixelRatio || 1, 1.6), w = Math.max(2, Math.round(this.c.clientWidth * d)), h = Math.max(2, Math.round(this.c.clientHeight * d)); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; this.gl.viewport(0, 0, w, h); if (this.a) this.draw(); } }
  load(src: string): Promise<Tex> {
    let p = this.tex.get(src);
    if (!p) {
      p = new Promise<Tex>((ok, no) => {
        const i = new Image(); i.decoding = "async";
        i.onload = () => { const gl = this.gl, t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); ok({ t, w: i.naturalWidth, h: i.naturalHeight }); };
        i.onerror = () => { this.tex.delete(src); no(new Error(src)); };
        i.src = src;
      });
      this.tex.set(src, p);
    }
    return p;
  }
  async show(s: Shot) {
    const key = s.src + s.x + s.y;
    if (this.want === key) return;
    this.want = key;
    const x = await this.load(s.src);
    if (this.want !== key || this.dead) return;
    const e = { x, s, t0: this.time };
    if (!this.a || this.still) { this.a = e; this.m = 0; this.b = null; this.draw(); if (!this.still && !this.raf) this.raf = requestAnimationFrame(this.loop); return; }
    if (this.b) { this.a = this.b; }
    this.b = e; this.m = 0.0001;
  }
  private loop = (ms: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.last ? (ms - this.last) / 1000 : 0.016); this.last = ms;
    if (!this.seen || document.hidden) return;
    this.time += dt;
    if (this.b) { this.m = Math.min(1, this.m + dt / 1.05); if (this.m >= 1) { this.a = this.b; this.b = null; this.m = 0; } }
    this.odd = !this.odd;
    if (this.b || this.odd) this.draw();          // a riposo bastano 30 fotogrammi al secondo
  };
  private draw() {
    const { gl, u, a, b } = this; if (!a) return;
    const z = (t0: number) => 1.04 + 0.075 * (1 - Math.exp(-(this.time - t0) / 9)), k = b ? this.m : 0, e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
    const put = (o: NonNullable<typeof a>, n: 0 | 1, S: string) => { gl.activeTexture(n ? gl.TEXTURE1 : gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.x.t); gl.uniform2f(u["s" + S], o.x.w, o.x.h); gl.uniform2f(u["f" + S], o.s.x ?? 0.5, o.s.y ?? 0.5); gl.uniform1f(u["Z" + S], z(o.t0)); gl.uniform1f(u["h" + S], 1 - (o.s.sea ?? -0.1)); };
    put(a, 0, "A"); put(b ?? a, 1, "B");
    gl.uniform2f(u.R, this.c.width, this.c.height); gl.uniform1f(u.T, this.time); gl.uniform1f(u.M, e);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  dispose() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); setTimeout(() => { if (!this.c.isConnected) this.gl.getExtension("WEBGL_lose_context")?.loseContext(); }, 200); }
}
