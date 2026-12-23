import * as THREE from "three";
import gsap from "gsap";
import { LOGO_ARC, LOGO_H, LOGO_SHARK, LOGO_TEXT, LOGO_W } from "@/lib/logo";
import { NOISE } from "./noise";
import { loadShark, sharkMaterial } from "./shark";

/**
 * Preloader: il logo aspetta sulla carta bianca (l'arco del logo è la barra di caricamento),
 * lo squalo entra da sinistra, lo inghiotte e il suo corpo "pulisce" lo schermo scoprendo il mare.
 */
const BG = /* glsl */ `
precision highp float; uniform vec2 uRes; uniform float uT,uAsp,uWipe,uOut; uniform vec4 uSh; uniform float uShL;
${NOISE}
void main(){
  vec2 u=gl_FragCoord.xy/uRes*2.-1.; vec2 p=vec2(u.x*uAsp,u.y);
  float n=fb(p*1.7+vec2(uT*.25,0.)), e=uWipe+(n-.5)*.62+(no(vec2(p.y*5.,uT))-.5)*.10;
  float k=p.x-e;                                     // >0 ancora carta
  float a=smoothstep(-.012,.012,k);
  vec3 c=vec3(.949,.962,.968);
  float ca=pow(1.-abs(no(p*2.2+uT*.16)+no(p*3.1-uT*.13)-1.),7.); c+=vec3(-.055,-.004,.012)*ca*.55;
  vec2 q=p-uSh.xy; float x=clamp(q.x,-uShL*.52,uShL*.42); float r=mix(.03,.115,smoothstep(-.52,.12,x/uShL))*mix(1.,.45,smoothstep(.12,.42,x/uShL))*uShL;
  float s=smoothstep(r*1.55,-r*.35,length(q-vec2(x,0.))); c*=mix(vec3(1.),vec3(.66,.77,.82),s*uSh.w);
  float foam=smoothstep(.17,.0,k)*smoothstep(.30,.62,fb(p*7.+uT*.4)+.10*step(k,.03)); c=mix(c,vec3(1.),foam*.9);
  c=mix(c,vec3(.55,.87,.89),smoothstep(.10,.0,k)*.35*(1.-foam));
  gl_FragColor=vec4(c*a,a)*uOut;
}`;
const LOGO_V = "varying vec2 vU; varying vec2 vP; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }";
const LOGO_F = /* glsl */ `
precision highp float; varying vec2 vU,vP; uniform sampler2D uM; uniform float uP,uEat,uT,uS; ${NOISE}
void main(){
  vec2 u=vU; float m=texture2D(uM,u).r, arc=texture2D(uM,u).g;
  vec2 q=vec2(u.x*${LOGO_W}.,(1.-u.y)*${LOGO_H}.)-vec2(1130.,880.); float an=degrees(atan(-q.y,q.x)); if(an<-90.) an+=360.;
  float pr=(152.-an)/168.; arc*=mix(.16,1.,smoothstep(uP+.004,uP-.004,pr));
  float tooth=abs(fract(vP.y/uS*7.)-.5)*uS*.09; float cut=vP.x-(uEat-tooth-(no(vec2(vP.y*9./uS,1.))-.5)*uS*.06);
  float a=max(m,arc)*smoothstep(-.004,.006,cut); if(a<.01) discard;
  gl_FragColor=vec4(vec3(.114,.29,.502)*a,a);
}`;

function logoTexture() {
  const c = document.createElement("canvas"), S = 1024;
  c.width = S;
  c.height = Math.round((S * LOGO_H) / LOGO_W);
  const x = c.getContext("2d")!;
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, c.height);
  x.scale(S / LOGO_W, S / LOGO_W);
  x.fillStyle = "#f00";
  x.fill(new Path2D(LOGO_SHARK), "evenodd");
  x.fill(new Path2D(LOGO_TEXT), "evenodd");
  x.fillStyle = "#0f0";
  x.fill(new Path2D(LOGO_ARC), "evenodd");
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

export type Intro = { step(dt: number): void; progress(p: number): void; play(onReveal: () => void): Promise<void>; dispose(): void };

export async function createIntro(canvas: HTMLCanvasElement, logoPx: number, opts?: { manual?: boolean }): Promise<Intro> {
  const W = window.innerWidth, H = canvas.clientHeight || window.innerHeight, asp = W / H;
  const small = Math.min(W, H) < 700;
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  r.outputColorSpace = THREE.LinearSRGBColorSpace;
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75));
  r.setSize(W, H, false);
  r.autoClear = false;
  const geo = await loadShark();
  const FOV = 28, D = 1 / Math.tan((FOV * Math.PI) / 360);
  const cam = new THREE.PerspectiveCamera(FOV, asp, 0.1, 40);
  cam.position.z = D;
  const bgS = new THREE.Scene(), bgC = new THREE.Camera(), sc = new THREE.Scene();
  const size = new THREE.Vector2();
  r.getDrawingBufferSize(size);
  const L = Math.max(4.4 * asp, 5);
  const bg = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
    vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: BG,
    uniforms: { uRes: { value: size }, uT: { value: 0 }, uAsp: { value: asp }, uWipe: { value: -asp - 1.5 }, uOut: { value: 1 }, uSh: { value: new THREE.Vector4(-99, 0, 0, 0) }, uShL: { value: L } },
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bg);
  q.frustumCulled = false;
  bgS.add(q);

  const lw = (logoPx / H) * 2, lh = (lw * LOGO_H) / LOGO_W;
  const lm = new THREE.ShaderMaterial({
    vertexShader: LOGO_V, fragmentShader: LOGO_F, transparent: true, premultipliedAlpha: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uM: { value: logoTexture() }, uP: { value: 0 }, uEat: { value: -99 }, uT: { value: 0 }, uS: { value: lh } },
  });
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(lw, lh, 1, 1), lm);
  sc.add(logo);

  const mat = sharkMaterial();
  const shark = new THREE.Mesh(geo, mat);
  shark.frustumCulled = false;
  shark.visible = false;
  shark.scale.setScalar(L);
  sc.add(shark);

  // bolle
  const N = small ? 90 : 170;
  const bp = new Float32Array(N * 3).fill(99), bs = new Float32Array(N), bv: { x: number; y: number; l: number }[] = Array.from({ length: N }, () => ({ x: 0, y: 0, l: 0 }));
  const bg2 = new THREE.BufferGeometry();
  bg2.setAttribute("position", new THREE.BufferAttribute(bp, 3));
  bg2.setAttribute("aS", new THREE.BufferAttribute(bs, 1));
  const bm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `attribute float aS; varying float vS; void main(){ vS=aS; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*${(size.y * 0.055).toFixed(1)}; }`,
    fragmentShader: "precision highp float; varying float vS; void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.) discard; float ring=smoothstep(1.,.86,r)*smoothstep(.52,.98,r); float hi=smoothstep(.34,.0,length(p-vec2(-.35,-.4))); gl_FragColor=vec4(mix(vec3(.30,.66,.76),vec3(1.),hi),ring*.62+hi*.8+.07); }",
  });
  const bub = new THREE.Points(bg2, bm);
  bub.frustumCulled = false;
  sc.add(bub);
  let bi = 0;
  const emit = (x: number, y: number, n: number, k: number) => {
    for (let i = 0; i < n; i++) {
      bi = (bi + 1) % N;
      bp.set([x + (Math.random() - 0.5) * 0.4 * k, y + (Math.random() - 0.5) * 0.45 * k, Math.random() * 0.9 - 0.1], bi * 3);
      bs[bi] = 0.25 + Math.random() ** 3 * 1.25;
      bv[bi] = { x: (Math.random() - 0.35) * 1.5 * k, y: 0.15 + Math.random() * 0.8, l: 0.7 + Math.random() * 0.9 };
    }
  };

  const S = { mx: -asp - 1.4, my: -0.07, yaw: 0.62, pitch: 0.05, roll: -0.1, open: 0.12, lift: 0, fade: 0.75, wipe: -asp - 1.5, shade: 0, sw: 1, sp: 5, shake: 0, eat: -99 };
  const MOUTH = new THREE.Vector3(-0.40, -0.045, 0);
  const clock = new THREE.Clock();
  let ph = 0, raf = 0, dead = false;
  const eul = new THREE.Euler(), v = new THREE.Vector3();
  let time = 0;
  const step = (dt: number) => {
    const t = (time += dt);
    ph += dt * S.sp;
    bg.uniforms.uT.value = lm.uniforms.uT.value = t;
    bg.uniforms.uWipe.value = S.wipe;
    lm.uniforms.uEat.value = S.eat;
    logo.position.y = Math.sin(t * 1.3) * 0.008;
    if (shark.visible) {
      eul.set(S.roll, Math.PI - S.yaw, S.pitch, "YZX");
      shark.rotation.copy(eul);
      // la bocca resta agganciata al logo anche quando il muso si alza
      const cl = Math.cos(S.lift), sl = Math.sin(-S.lift), dx = MOUTH.x + 0.2, dy = MOUTH.y - 0.01 - 0.022 * S.open;
      v.set(-0.2 + dx * cl - dy * sl, 0.01 + dx * sl + dy * cl, 0).multiplyScalar(L).applyEuler(eul);
      shark.position.set(S.mx - v.x, S.my - v.y, -v.z);
      const u = mat.uniforms;
      u.uT.value = ph; u.uOpen.value = S.open; u.uLift.value = S.lift; u.uSwim.value = S.sw; u.uFade.value = S.fade;
      (bg.uniforms.uSh.value as THREE.Vector4).set(shark.position.x, shark.position.y - 0.52, 0, S.shade);
    }
    for (let i = 0; i < N; i++) { const b = bv[i]; if (b.l <= 0) { bp[i * 3] = 99; continue; } b.l -= dt; b.x *= 0.97; bp[i * 3] += b.x * dt; bp[i * 3 + 1] += b.y * dt; if (b.l < 0.25) bs[i] *= 0.9; }
    bg2.attributes.position.needsUpdate = bg2.attributes.aS.needsUpdate = true;
    cam.position.set((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake, D);
    r.clear();
    r.render(bgS, bgC);
    r.render(sc, cam);
  };
  const draw = () => {
    if (dead) return;
    raf = requestAnimationFrame(draw);
    step(Math.min(0.04, clock.getDelta()));
  };
  if (!opts?.manual) draw();

  const api: Intro = {
    step,
    progress(p) { gsap.to(lm.uniforms.uP, { value: p * 1.02, duration: 0.5, ease: "power2.out", overwrite: true }); },
    play(onReveal) {
      return new Promise((done) => {
        shark.visible = true;
        const edge = lw / 2 + 0.06, out = asp + L * 1.02;
        let revealed = false;
        const tl = gsap.timeline({ onComplete: done });
        tl.to(S, { mx: -lw / 2 - 0.10 * L * 0.55, duration: 1.45, ease: "power2.out" }, 0)
          .to(S, { fade: 0, duration: 1.0, ease: "power1.out" }, 0)
          .to(S, { shade: 1, duration: 1.1, ease: "power1.inOut" }, 0.1)
          .to(S, { yaw: 0.40, pitch: 0.03, roll: 0.02, duration: 1.5, ease: "sine.inOut" }, 0)
          .to(S, { open: 1, lift: 0.34, duration: 0.62, ease: "power2.inOut" }, 0.62)
          .to(S, { sp: 9, duration: 0.5 }, 0.9)
          .to(S, { mx: edge, duration: 0.42, ease: "power2.in" }, 1.30)
          .add(() => emit(-lw / 4, 0, small ? 14 : 26, 0.8), 1.42)
          .to(S, { open: 0, lift: 0.02, duration: 0.13, ease: "power3.in" }, 1.66)
          .add(() => emit(edge, -0.02, small ? 40 : 80, 1.5), 1.76)
          .fromTo(S, { shake: 0.05 }, { shake: 0, duration: 0.42, ease: "power2.out", immediateRender: false }, 1.76)
          .to(S, { mx: out, duration: 1.62, ease: "power2.in" }, 1.74)
          .to(S, { yaw: 0.10, roll: 0.06, duration: 1.3, ease: "sine.inOut" }, 1.8)
          .to(S, { open: 0.10, duration: 0.5 }, 2.0);
        tl.eventCallback("onUpdate", () => {
          const front = S.mx;
          S.eat = S.mx - 0.035 * L;
          if (tl.time() > 1.74) S.eat = 99;
          S.wipe = Math.max(-asp - 1.5, front - 0.50 * L);
          if (!revealed && S.wipe > -asp - 0.35) { revealed = true; onReveal(); }
          if (S.wipe > -asp && Math.random() < 0.5) emit(S.wipe + 0.1, Math.random() * 1.6 - 0.8, 1, 0.5);
        });
      });
    },
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      mat.dispose(); lm.dispose(); bg.dispose(); bm.dispose(); bg2.dispose();
      r.dispose();
      r.forceContextLoss();
    },
  };
  return api;
}
