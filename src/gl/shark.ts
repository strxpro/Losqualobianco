import * as THREE from "three";

/**
 * Lo squalo: modello originale (assets-src/squalo.glb è la versione apribile in Blender).
 * Formato .bin: header u32×4 · i16×4 (xyz + peso mandibola) · i8×3 normali · u8×2 (ao, materiale) · u16 indici.
 * Naso verso −X, dorso +Y, lunghezza 1.
 */
const HINGE = [-0.342, -0.0265];
export const JAW_MAX = 0.6283;

let cache: Promise<THREE.BufferGeometry> | null = null;
export function loadShark(): Promise<THREE.BufferGeometry> {
  cache ??= fetch("/3d/squalo.bin")
    .then((r) => {
      if (!r.ok) throw new Error("squalo.bin " + r.status);
      return r.arrayBuffer();
    })
    .then((b) => {
      const [, nv, nf] = new Uint32Array(b, 0, 4);
      const pad = (n: number) => n + ((4 - (n % 4)) % 4);
      let o = 16;
      const pos = new Int16Array(b, o, nv * 4);
      o += nv * 8;
      const nor = new Int8Array(b, o, nv * 3);
      o += pad(nv * 3);
      const aux = new Uint8Array(b, o, nv * 2);
      o += pad(nv * 2);
      const idx = new Uint16Array(b, o, nf * 3);
      const g = new THREE.BufferGeometry();
      const P = new Float32Array(nv * 3), J = new Float32Array(nv), N = new Float32Array(nv * 3), A = new Float32Array(nv * 2);
      for (let i = 0; i < nv; i++) {
        for (let k = 0; k < 3; k++) {
          P[i * 3 + k] = (pos[i * 4 + k] / 32767) * 0.6;
          N[i * 3 + k] = nor[i * 3 + k] / 127;
        }
        J[i] = pos[i * 4 + 3] / 32767;
        A[i * 2] = aux[i * 2] / 255;
        A[i * 2 + 1] = aux[i * 2 + 1];
      }
      g.setAttribute("position", new THREE.BufferAttribute(P, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      g.setAttribute("aJaw", new THREE.BufferAttribute(J, 1));
      g.setAttribute("aAux", new THREE.BufferAttribute(A, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.7);
      return g;
    })
    .catch((e) => {
      cache = null;
      throw e;
    });
  return cache;
}

const VERT = /* glsl */ `
attribute float aJaw; attribute vec2 aAux;
uniform float uT,uOpen,uLift,uSwim;
varying vec3 vN,vO,vW; varying vec2 vAux;
void rot(inout vec2 p, inout vec2 n, vec2 c, float a){ float s=sin(a),k=cos(a); mat2 m=mat2(k,s,-s,k); p=c+m*(p-c); n=m*n; }
void main(){
  vec3 p=position,n=normal; vO=p; vAux=aAux;
  rot(p.xy,n.xy,vec2(${HINGE[0]},${HINGE[1]}),-(1.-uOpen)*${JAW_MAX}*.96*aJaw);
  float h=smoothstep(-.14,-.36,p.x); rot(p.xy,n.xy,vec2(-.20,.01),-uLift*h);
  float s=clamp(p.x+.5,0.,1.), a=uSwim*(.010+.085*s*s), k=5.4;
  float ph=k*p.x-uT; p.z+=a*sin(ph)-uSwim*.012*sin(-uT-2.);
  float d=a*k*cos(ph)+uSwim*.17*s*sin(ph); n=normalize(vec3(n.x-n.z*d,n.y,n.z));
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*n);
  gl_Position=projectionMatrix*viewMatrix*w;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform float uT,uFade; uniform vec3 uFog;
varying vec3 vN,vO,vW; varying vec2 vAux;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float ca(vec2 p,float t){ p*=1.9; float a=no(p+vec2(t*.6,t*.2)),b=no(p*1.7-vec2(t*.3,t*.5)); float r=1.-abs(a+b-1.); return pow(r,6.); }
void main(){
  vec3 N=normalize(vN),V=normalize(cameraPosition-vW); if(!gl_FrontFacing) N=-N;
  float ao=vAux.x, m=vAux.y;
  // controombra: dorso ardesia, ventre bianco, confine frastagliato come nello squalo vero
  float line=mix(-.028,.004,smoothstep(-.36,-.10,vO.x)); line=mix(line,-.006,smoothstep(.12,.42,vO.x));
  float rag=(no(vO.xz*vec2(30.,12.)+vO.xy*34.)-.5)*.017+(no(vO.xy*88.)-.5)*.008+(no(vO.xy*230.)-.5)*.0035;
  float back=smoothstep(-.0050,.0060,vO.y-line+rag);
  float fin=smoothstep(.115,.15,abs(vO.z)); back=max(back,fin*step(0.,normalize(vO+vec3(0,.07,0)).y+.55));
  vec2 mq=vO.xy*17.+vO.z*9.; float mot=no(mq)*.42+no(mq*2.3+4.)*.26+no(mq*5.1+9.)*.18+no(mq*17.)*.14;
  vec3 top=mix(vec3(.175,.265,.335),vec3(.40,.505,.565),mot*.62+.22*smoothstep(.09,-.02,vO.y));
  vec3 bel=mix(vec3(.93,.955,.965),vec3(.86,.90,.92),mot*.5);
  vec3 c=mix(bel,top,back);
  float gill=0.; for(int i=0;i<5;i++){ float gx=-.294+.0135*float(i); float yy=vO.y+.01; gill=max(gill,smoothstep(.0034,.0,abs(vO.x-(gx+2.8*yy*yy-.10*yy)))*smoothstep(.044,.018,abs(vO.y+.012))); }
  c*=1.-.46*gill*step(.05,abs(vO.z));
  float gl=.0, sp=46.;
  float ins=clamp(m/100.,0.,1.)*step(m,120.);
  c=mix(c,mix(vec3(.30,.05,.07),vec3(.78,.36,.38),ao),ins);
  if(m>120.&&m<180.){ c=vec3(.97,.965,.92); gl=.5; }
  if(m>180.){ c=vec3(.012,.018,.022); gl=1.6; sp=120.; }
  vec3 L=normalize(vec3(-.35,1.,.62));
  float d=max(dot(N,L),0.), w=dot(N,L)*.5+.5, up=N.y*.5+.5;
  vec3 amb=mix(vec3(.36,.60,.68),vec3(.93,.97,1.),up);
  float caus=ca(vW.xz*1.35+vW.xy*.35,uT*.22)*smoothstep(-.1,.7,N.y);
  vec3 col=c*(amb*.62*ao+vec3(1.,.985,.95)*(d*.56+w*w*.16)*mix(ao,1.,.45)+vec3(.70,.95,1.)*caus*.20*(1.-ins));
  vec3 H=normalize(L+V); float s=pow(max(dot(N,H),0.),sp);
  col+=vec3(1.)*s*(.16+gl)*(1.-ins*.4);
  float fr=pow(1.-max(dot(N,V),0.),3.2); col+=vec3(.55,.80,.88)*fr*.34*ao*(1.-ins);
  col=mix(col,uFog,uFade);
  col=min(col,vec3(1.))*.985; gl_FragColor=vec4(col,1.);
}`;

export function sharkMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    uniforms: {
      uT: { value: 0 },
      uOpen: { value: 0 },
      uLift: { value: 0 },
      uSwim: { value: 1 },
      uFade: { value: 0 },
      uFog: { value: new THREE.Color(0.95, 0.97, 0.975) },
    },
  });
}
