// La hora, la lluvia, la ciudad de afuera y la puerta. La luz de día y la de las lámparas están horneadas por separado y aquí se mezclan.
import * as T from 'three';
import { S, lluvia as suena } from './sonido.js';
const V3 = (r, g, b) => new T.Vector3(r, g, b);
export const uDia = { value: 1 }, uTono = { value: V3(1, 1, 1) }, uLamp = { value: 0 }, uGente = { value: V3(1, 1, 1) }, uPuerta = { value: 0 };
const uCielo = { value: V3(1.7, 1.7, 1.75) }, uNoche = { value: 0 }, uAgua = { value: 0 }, uT = { value: 0 }, uFoto = { value: null };
//            hora  indirecta            lámp  gente                cielo                 sol  color del sol        noche
const HORAS = [[0, [1, 1, 1], 0, [1, 1, 1], [1.7, 1.7, 1.75], 9, [1, .86, .68], 0], [.45, [1, .98, .94], 0, [1, .99, .95], [1.75, 1.7, 1.62], 9, [1, .84, .62], 0],
  [.72, [.74, .6, .47], .45, [.84, .7, .56], [1.2, .58, .27], 6.5, [1, .56, .25], .25], [.88, [.24, .23, .3], .95, [.56, .47, .4], [.26, .17, .3], 0, [1, .4, .2], .8], [1, [.07, .08, .13], 1.1, [.5, .4, .31], [.05, .065, .14], 0, [1, .4, .2], 1]];
export const clima = { hora: 0, meta: 0, agua: 0, metaAgua: 0, sol: 9, color: new T.Color(1, .86, .68), x: -5 };
const mez = (a, b, k) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * k) : a + (b - a) * k;
export function ponerHora(h, agua, ya) { clima.meta = h; clima.metaAgua = agua; if (ya) { clima.hora = h; clima.agua = agua; } }
function aplicar() {
  const h = clima.hora; let i = 0; while (i < HORAS.length - 2 && h > HORAS[i + 1][0]) i++;
  const a = HORAS[i], b = HORAS[i + 1], k = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), [, ind, lam, ge, ci, so, co, no] = a.map((v, j) => mez(v, b[j], k)), g = clima.agua, d = uDia.value;
  // con nubes: sin sol, luz más pareja y azulada, y las lámparas se notan antes
  uTono.value.set(ind[0] * (1 - .52 * g), ind[1] * (1 - .46 * g), ind[2] * (1 - .36 * g)); uLamp.value = Math.max(lam, .5 * g);
  uGente.value.set(ge[0] * (1 - .36 * g), ge[1] * (1 - .32 * g), ge[2] * (1 - .25 * g)); const gr = (ci[0] + ci[1] + ci[2]) / 3; uCielo.value.set(...ci.map((v, j) => (v + (gr * [.52, .57, .63][j] - v) * g) * d));
  clima.sol = so * (1 - g) * d; clima.color.setRGB(...co); clima.x = -5 + 9 * (h - .1); uNoche.value = no * d;
}
export const cielo = ciudad => {
  uFoto.value = ciudad; const m = new T.ShaderMaterial({ side: T.BackSide, uniforms: { uFoto, uCielo, uNoche }, vertexShader: 'varying vec2 vUv;void main(){vUv=vec2(1.-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `
    uniform sampler2D uFoto; uniform vec3 uCielo; uniform float uNoche; varying vec2 vUv;
    float az(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    void main(){ float ab=clamp(-vUv.y*2.2,0.,1.); vec3 c=mix(texture2D(uFoto,vec2(vUv.x,max(vUv.y,.004))).rgb,textureLod(uFoto,vec2(vUv.x,.1),5.).rgb*.6,smoothstep(0.,.08,-vUv.y)); c*=1.-.5*ab; float l=dot(c,vec3(.33)); vec3 s=c*uCielo;
      // ventanas que se van encendiendo en los edificios
      vec2 g=vUv*vec2(620.,150.), i=floor(g), f=fract(g); float r=az(i), casa=smoothstep(.42,.2,textureLod(uFoto,vUv,3.).g)*smoothstep(.6,.4,vUv.y);
      float v=step(1.-.3*uNoche,r)*smoothstep(.12,.25,f.x)*smoothstep(.88,.75,f.x)*smoothstep(.2,.35,f.y)*smoothstep(.85,.7,f.y);
      s+=v*casa*uNoche*mix(vec3(1.5,.85,.35),vec3(1.1,1.15,1.2),step(.6,az(i+7.)))*(.35+az(i+3.)); gl_FragColor=vec4(s,1.); }` });
  return m;
};
/* ---------- agua en el ventanal ---------- */
let vidrio;
export function ventanal(escena, z0) {
  vidrio = new T.Mesh(new T.PlaneGeometry(14, 2.1), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uFoto, uCielo, uAgua, uT }, vertexShader: 'varying vec3 vM;void main(){vec4 m=modelMatrix*vec4(position,1.);vM=m.xyz;gl_Position=projectionMatrix*viewMatrix*m;}', fragmentShader: `
    uniform sampler2D uFoto; uniform vec3 uCielo; uniform float uAgua,uT; varying vec3 vM;
    vec3 az(float n){return fract(sin(vec3(n,n*1.31+4.1,n*1.77+9.7))*vec3(43758.5,22578.1,19642.3));}
    float az2(vec2 p){return dot(p,vec2(127.1,311.7));}
    vec3 quietas(vec2 p,float tam,float den){ vec2 g=p/tam,i=floor(g),f=fract(g)-.5; vec3 r=az(az2(i)+tam*91.); if(r.z>den)return vec3(0.); vec2 d=f-(r.xy-.5)*.55; float vida=fract(uT*(.03+r.x*.05)+r.y),ra=(.12+r.z*.3)*smoothstep(0.,.08,vida)*smoothstep(1.,.6,vida); float l=length(d*vec2(1.,.85)); return vec3(d/max(ra,.001),smoothstep(ra,ra*.72,l)); }
    vec3 corren(vec2 p){ vec2 g=p/vec2(.085,.62); float col=floor(g.x); vec3 c=az(col+3.); g.y+=uT*(.1+c.x*.16)+c.y*7.; vec2 i=vec2(col,floor(g.y)),f=vec2(fract(g.x)-.5,fract(g.y)); vec3 r=az(az2(i)); if(r.z>.62)return vec3(0.);
      float x=(r.x-.5)*.6+sin(f.y*9.+r.y*6.)*.05*sin(f.y*23.),y=.12+.1*sin(uT*(1.+r.x)+r.y*6.); vec2 d=vec2((f.x-x),(f.y-y)*7.3); float l=length(d*vec2(1.,.8)),m=smoothstep(.2,.14,l);
      vec2 dr=vec2(f.x-x,(fract(f.y*16.)-.5)*.46); float est=smoothstep(.1,.05,length(dr))*step(y,f.y)*smoothstep(.95,.3,f.y)*step(.35,az(floor(f.y*16.)+r.x*40.).x); return m>.01?vec3(d/.2,m):vec3(dr/.1,est*.85); }
    void main(){ vec2 p=vM.xy; vec3 a=corren(p),b=quietas(p,.03,.55*uAgua),c=quietas(p+3.,.013,.7*uAgua); vec3 q=a.z>.05?a:(b.z>.05?b:c); q.z*=uAgua;
      vec3 v=normalize(vM-cameraPosition); v=normalize(v-vec3(q.xy*.42,0.)*step(.02,q.z)); float az_=degrees(atan(v.x,-v.z)); vec2 u=vec2((az_+105.)/210.,(v.y/length(v.xz)+.268)/.7775);
      vec3 col=texture2D(uFoto,clamp(u,.03,.999)).rgb*uCielo; float n2=clamp(1.-dot(q.xy,q.xy),0.,1.); col=col*(.55+.6*n2)+uCielo*.35*smoothstep(.35,.0,length(q.xy-vec2(-.35,.45)));
      // la lluvia que cae allá afuera
      vec3 w=normalize(vM-cameraPosition); float cae=0.; for(int k=0;k<3;k++){float s=60.+float(k)*45.; vec2 g=vec2(w.x/-w.z*s+w.y*4.,w.y/-w.z*s*.07+uT*(2.6-float(k)*.5)); vec3 r=az(az2(floor(g))+float(k)); cae+=step(.72,r.x)*smoothstep(.5,.35,abs(fract(g.x)-.5)*2.)*smoothstep(0.,.5,fract(g.y))*smoothstep(1.,.6,fract(g.y));}
      float al=max(q.z*.96,cae*.09*uAgua); gl_FragColor=vec4(q.z>.05?col:uCielo*.75,al); }` }));
  vidrio.position.set(0, 1.58, z0 - 0.05); vidrio.visible = false; vidrio.renderOrder = 3; escena.add(vidrio);
}
/* ---------- la puerta y el pasillo ---------- */
let hoja, pasillo, abierta = 0, quiereAbrir = 0;
export function puerta(escena, madera, metal, hornea) {
  const g = new T.BoxGeometry(0.97, 2.1, 0.045); g.translate(-0.485, 1.06, 0); g.setAttribute('luz', new T.BufferAttribute(new Float32Array(96).map((_, i) => i % 4 === 3 ? .28 : .36), 4));
  hoja = new T.Group(); hoja.add(new T.Mesh(g, hornea(madera)));
  for (const s of [-1, 1]) { const a = new T.Mesh(new T.CylinderGeometry(.011, .011, .12, 14), metal), b = new T.Mesh(new T.CylinderGeometry(.013, .013, .06, 14), metal); a.rotation.z = Math.PI / 2; a.position.set(-.835, 1.02, s * .085); b.rotation.x = Math.PI / 2; b.position.set(-.885, 1.02, s * .05); hoja.add(a, b); }
  hoja.position.set(1.435, 0, 4.98); hoja.visible = false; escena.add(hoja);
  pasillo = new T.Group(); const cara = (w, h, x, y, z, rx, ry, c0, c1) => { const q = new T.PlaneGeometry(w, h, 1, 1), a = new T.Color(c0), b = new T.Color(c1); q.setAttribute('color', new T.BufferAttribute(new Float32Array([a, a, b, b].flatMap(k => [k.r, k.g, k.b])), 3)); const m = new T.Mesh(q, new T.MeshBasicMaterial({ vertexColors: true })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); pasillo.add(m); };
  cara(6, 2.9, .95, 1.45, 7.2, 0, Math.PI, '#8d8375', '#6d6458'); cara(6, 2.2, .95, 0, 6.1, -Math.PI / 2, 0, '#4c443b', '#5b5247'); cara(6, 2.2, .95, 2.9, 6.1, Math.PI / 2, 0, '#8f877b', '#a59b8c'); cara(2.2, 2.9, -2, 1.45, 6.1, 0, Math.PI / 2, '#7d7468', '#5f574c'); cara(2.2, 2.9, 3.9, 1.45, 6.1, 0, -Math.PI / 2, '#7d7468', '#5f574c');
  const l = new T.Mesh(new T.PlaneGeometry(1.4, .12), new T.MeshBasicMaterial({ color: new T.Color(4, 3.3, 2.5) })); l.position.set(.95, 2.88, 6.2); l.rotation.x = Math.PI / 2; pasillo.add(l); pasillo.visible = false; escena.add(pasillo);
}
export function abrirPuerta(si) { if (+si === quiereAbrir) return; quiereAbrir = +si; S.puerta(si); }
export function pasoClima(dt, t) {
  const k = 1 - Math.exp(-dt * 0.8); clima.hora += (clima.meta - clima.hora) * k; clima.agua += (clima.metaAgua - clima.agua) * k; aplicar();
  uAgua.value = clima.agua; uT.value = t % 3000; if (vidrio) vidrio.visible = clima.agua > 0.02; suena(clima.agua * uDia.value);
  abierta += Math.max(-dt * 1.5, Math.min(dt * 1.5, quiereAbrir - abierta)); const s = abierta * abierta * (3 - 2 * abierta);
  uPuerta.value = abierta > 0.001 ? 1 : 0; if (hoja) { hoja.visible = pasillo.visible = abierta > 0.001; hoja.rotation.y = s * 1.75; }
}
