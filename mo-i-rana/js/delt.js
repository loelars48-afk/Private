// Felles for alle materialer: gatelys, himmelsynlighet, bilskygge og tåke.
import * as THREE from 'three';
export const W = 3040, H = 2304, X0 = -1280, XM = X0 + W / 2, CELLE = 20, CX = W / CELLE, CZ = Math.ceil(H / CELLE);
export const NORD_GLOD = 215 * Math.PI / 180;          // retningen til det siste dagslyset (SSV)
export const U = {
  uVei: { value: null }, uFlate: { value: null }, uH0: { value: null }, uHF: { value: null },
  uN0: { value: null }, uNF: { value: null }, uCelle: { value: null }, uLykt: { value: null },
  uBilInv: { value: new THREE.Matrix4() }, uBilPos: { value: new THREE.Vector3() }, uBilS: { value: new THREE.Vector4(1.02, .62, 2.3, .72) }, uTid: { value: 0 }, uKam: { value: new THREE.Vector3() },
  uHimmel: { value: null }, uTaake: { value: .00022 }, uMaksLys: { value: 3 },
  uNord: { value: 0 }, uNordL: { value: new THREE.Vector3() }, uStoyT: { value: null },
  uBakPos: { value: new THREE.Vector3() }, uBakRetn: { value: new THREE.Vector3(0, 0, 1) }, uBakI: { value: 0 }
};
// vn er verdistøy på et rutenett som gjentar seg hver 1024. rute. Med STOYT slås den opp i lag 2 av uNF (se hoved.js) i stedet for å regnes ut – samme tall, langt raskere.
export const STOY = /* glsl */`
float h21(ivec2 p){ uint h=uint(p.x)*374761393u+uint(p.y)*668265263u; h=(h^(h>>13u))*1274126177u; return float((h^(h>>16u))&65535u)/65535.; }
#ifdef STOYT
uniform highp sampler2DArray uNF;
float vn(vec2 p){ vec2 f=floor(p), t=p-f; t=t*t*(3.-2.*t); f-=1024.*floor(f/1024.); return textureLod(uNF,vec3((f+t+.5)/1024.,2.),0.).x; }
#else
float vn(vec2 p){ vec2 f=floor(p), t=p-f; ivec2 i=ivec2(f)&1023, j=(ivec2(f)+1)&1023; t=t*t*(3.-2.*t); return mix(mix(h21(i),h21(ivec2(j.x,i.y)),t.x),mix(h21(ivec2(i.x,j.y)),h21(j),t.x),t.y); }
#endif
`;
export const KART = /* glsl */`
uniform sampler2D uVei, uFlate;
const vec2 KM=vec2(${W}.,${H}.), KC=vec2(${XM}.,0.);
vec2 kuv(vec2 p){ return (p-KC)/KM+.5; }
float inne(vec2 p){ vec2 a=abs(p-KC)-KM*.5; return -max(a.x,a.y); }           // meter innenfor det detaljerte området
// x: avstand til kjørebanekant, y: til senterlinje, z: trafikk
vec3 veiD(vec2 p){ vec3 t=textureLod(uVei,kuv(p),0.).rgb; return inne(p)>1.?vec3((t.r*2.-1.)*8.,t.g*12.,t.b):vec3(8.,12.,0.); }
vec3 flateD(vec2 p){ vec3 t=textureLod(uFlate,kuv(p),0.).rgb; return inne(p)>1.?vec3((t.r*2.-1.)*6.,(t.g*2.-1.)*6.,t.b):vec3(6.,6.,1.); }
// snødybde og brøytekant oppå bakken
float snoH(vec2 p, vec3 v, vec3 f){
  float g=min(f.x,f.y), s=min(v.x,g); if(s>3.2) return .32; if(v.x<-1.||(s<0.&&v.x>1.3)) return 0.;       // midt på vei, fortau og i dyp snø er flaten jevn
  float n=vn(p*.45)*.6+vn(p*1.7)*.4;
  float a=(s-.95)/.6, b=(v.x-.12)/.28, h=.32*smoothstep(0.,.7,s);
  if(s>0.) h+=(.16+.62*n*n+.12*v.z+.15*(vn(p*4.3)-.4))*exp(-a*a);
  h+=.17*n*exp(-b*b)*smoothstep(.1,-.35,g);
  return h;
}
`;
// Snødybden finnes også i JavaScript (fysikken) og må gi samme svar som koden over.
export function h21(x, y) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) & 65535) / 65535; }
export function vn(x, y) { let i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const k = (i + 1) & 1023, l = (j + 1) & 1023; i &= 1023; j &= 1023; return (h21(i, j) * (1 - a) + h21(k, j) * a) * (1 - b) + (h21(i, l) * (1 - a) + h21(k, l) * a) * b; }
export const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function snoH(x, z, sR, tr, sG, sP) {
  const g = Math.min(sG, sP), s = Math.min(sR, g); if (s > 3.2) return .32; if (sR < -1 || (s < 0 && sR > 1.3)) return 0;
  const n = vn(x * .45, z * .45) * .6 + vn(x * 1.7, z * 1.7) * .4, a = (s - .95) / .6, b = (sR - .12) / .28;
  let h = .32 * ss(0, .7, s); if (s > 0) h += (.16 + .62 * n * n + .12 * tr + .15 * (vn(x * 4.3, z * 4.3) - .4)) * Math.exp(-a * a);
  return h + .17 * n * Math.exp(-b * b) * (1 - ss(-.35, .1, g));
}
export const TAAKE = /* glsl */`
uniform vec3 uKam; uniform float uTaake;
vec3 taake(vec3 c, vec3 wp){
  vec3 d=wp-uKam; float L=length(d); vec3 r=d/max(L,.01);
  float k=.0011, dy=d.y; float t=abs(dy)>.5?(1.-exp(-clamp(dy*k,-6.,30.)))/(dy*k):1.;
  float od=uTaake*L*t*exp(-max(uKam.y,0.)*k);
  float g=pow(max(0.,dot(normalize(r.xz+1e-5),vec2(${Math.sin(NORD_GLOD).toFixed(4)},${(-Math.cos(NORD_GLOD)).toFixed(4)}))),5.);
  vec3 f=mix(vec3(.118,.172,.275),vec3(.40,.27,.23),g*.8);
  return mix(f,c,exp(-od));
}`;
// Nordlys: noen få bånd i et tenkt plan høyt over byen, fulgt oppover langs synslinjen. uStoyT er en liten støytekstur som gjentar seg.
export const NORD = /* glsl */`
uniform sampler2D uStoyT; uniform float uNord;
vec3 nordlys(vec3 r, float j, int N, float t){
  if(uNord<.004||r.y<.012) return vec3(0.);
  vec2 q=r.xz/(r.y+.10); vec3 S=vec3(0.); float dn=1./float(N);
  for(int i=0;i<N;i++){ float h=(float(i)+j)*dn; vec2 p=q*(1.+h*.62); vec2 w=textureLod(uStoyT,p*.021+vec2(t*.0009,t*.0004),0.).rg-.5;
    float y=p.y+w.x*6.5+1.1*sin(p.x*.32+t*.021), l=p.x*.055+w.y*.55; float a=y+1.5, b=y+4.4, c=y-2.6;
    vec2 st=textureLod(uStoyT,vec2(l*1.9+t*.0016,.37+t*.0007),0.).ba; float straal=.16+1.9*st.x*st.x*st.x+.75*st.y*st.y;
    float I=exp(-a*a*5.)*1.1+exp(-b*b*1.7)*.75+exp(-c*c*3.)*.6; float del=smoothstep(.28,.62,textureLod(uStoyT,vec2(l*.33+.2,t*.0013+p.y*.004),0.).r);
    I*=straal*(.25+del)*smoothstep(0.,.07,h)*exp(-h*3.1); S+=I*mix(mix(vec3(.09,1.,.36),vec3(.12,.85,.62),smoothstep(.12,.42,h)),vec3(.62,.22,.78),smoothstep(.34,.85,h)); }
  return S*dn*uNord*smoothstep(.012,.13,r.y)*2.1;
}`;
const LYS_PARS = /* glsl */`
#ifndef BAK
#define BAK true
#endif
varying vec3 vVP;
uniform highp sampler2D uLykt; uniform highp usampler2D uCelle; uniform mat4 uBilInv; uniform vec3 uBilPos; uniform vec4 uBilS; uniform float uTid; uniform int uMaksLys; uniform vec3 uBakPos,uBakRetn,uNordL; uniform float uBakI;
${STOY}${KART}${TAAKE}
float bilSkygge(vec3 L){                                                     // myk skygge av bilen fra hvert gatelys
  vec3 a=(uBilInv*vec4(vVP,1.)).xyz, b=(uBilInv*vec4(L,1.)).xyz, r=uBilS.xyz;
  a=(a-vec3(0.,uBilS.w,0.))/r; b=(b-vec3(0.,uBilS.w,0.))/r; vec3 d=b-a; float t=clamp(-dot(a,d)/dot(d,d),0.,1.); vec3 q=a+d*t; q*=q; q*=q;
  return mix(1.,smoothstep(.55,1.45,pow(q.x+q.y+q.z,.25)),step(.004,t));
}`;
const LYS = /* glsl */`
{ ivec2 cc=ivec2(floor((vVP.xz-KC+KM*.5)/${CELLE}.)); bool nar=dot(vVP.xz-uBilPos.xz,vVP.xz-uBilPos.xz)<260.;
  if(cc.x>=0&&cc.y>=0&&cc.x<${CX}&&cc.y<${CZ}){ IncidentLight lk; lk.visible=true; bool slutt=false;
    for(int k=0;k<uMaksLys&&!slutt;k++){ uvec4 id=texelFetch(uCelle,ivec2(cc.x*4+k,cc.y),0);
      for(int j=0;j<4;j++){ int n=int(id[j]); if(n==0){ slutt=true; break; }
        vec4 a=texelFetch(uLykt,ivec2((n&511)*2,n>>9),0), b=texelFetch(uLykt,ivec2((n&511)*2+1,n>>9),0);
        vec3 d=a.xyz-vVP; float r2=dot(d,d), w=1.-r2*r2/(a.w*a.w*a.w*a.w); if(w<=0.) continue; w*=w; float r=sqrt(r2);
        float kj=b.w>0.?smoothstep(.10,.62,d.y/r):smoothstep(-.7,.3,d.y/r); if(kj<=0.) continue;
        vec3 I=b.rgb*(w*kj/max(r2,.6)); if(nar) I*=bilSkygge(a.xyz);
        lk.color=I; lk.direction=(viewMatrix*vec4(d/r,0.)).xyz;
        RE_Direct(lk,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      } } }
  if(nar&&BAK){ vec3 d=uBakPos-vVP; float r2=dot(d,d), r=sqrt(r2), c=smoothstep(-.15,.75,-dot(d/r,uBakRetn)); if(c>0.){ IncidentLight lk; lk.visible=true; lk.color=vec3(1.,.035,.015)*uBakI*c/max(r2,.25); lk.direction=(viewMatrix*vec4(d/r,0.)).xyz; RE_Direct(lk,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
}`;
/** Kobler et MeshStandard/Physical-materiale til gatelys, himmelsynlighet og tåke.
 *  o: {pars, vpars, vert, kart, rough, normal, emis, ao, refl, utforms, navn} – GLSL-biter */
export function koble(m, o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vVP;\n' + (o.vpars || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vnormal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vert || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
          vVP=(modelMatrix*q).xyz; }`);
    // snø slipper lys inn i dybden: demp småskala-kontrasten i skrått lys (gMyk 0–1, gNM er normalen uten finstruktur)
    const lp = o.myk ? 'vec3 gNM=vec3(0.,1.,0.); float gMyk=0.;\nfloat mykL(float a,float b){ float d=mix(a,b,gMyk), w=.07*gMyk; return min(1.,.5*(d+sqrt(d*d+w*w))); }\n' + THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = mykL(dot(geometryNormal,directLight.direction),dot(gNM,directLight.direction));').replace('reflectedLight.directSpecular += irradiance * specularBRDF', 'reflectedLight.directSpecular += saturate(dot(geometryNormal,directLight.direction)) * directLight.color * specularBRDF') : '#include <lights_physical_pars_fragment>';
    if (o.myk && !(lp.includes('mykL(dot(') && lp.includes('directLight.color * specularBRDF'))) console.error('Snølyset passer ikke til denne three-versjonen');
    let f = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', () => lp + '\n' + (o.def || '') + LYS_PARS + (o.pars || ''));
    if (o.kart) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n' + o.kart);
    if (o.rough) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + o.rough);
    if (o.normal) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + o.normal);
    if (o.emis) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + o.emis);
    f = f.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + LYS)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float ao=${o.ao || 'mix(flateD(vVP.xz).z,1.,.25)'}; reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.-metalnessFactor)*uNordL*(.55+.45*dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=mix(ao*ao,1.,.15);
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect*=mix(ao,1.,.3);
        #endif
        }`)
      .replace('#include <opaque_fragment>', `outgoingLight=taake(outgoingLight,vVP);\n#include <opaque_fragment>\n` + (m.transparent ? '' : `gl_FragColor.a=${o.alfa || '1.+clamp(' + (o.refl || '0.') + ',0.,1.)'};`));
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => o.navn || 'std';
  return m;
}
/** Liten støytekstur (fire uavhengige kanaler) som gjentar seg sømløst. */
export function stoyTekstur(N = 256) {
  const d = new Uint8Array(N * N * 4), f = new Float32Array(N * N);
  for (let k = 0; k < 4; k++) { f.fill(0); let sum = 0; for (let o = 0, R = [5, 7, 14, 11][k], a = 1; o < 4; o++, R *= 2, a *= .5) { sum += a; const g = Array.from({ length: R * R }, (_, i) => h21(i % R + k * 97 + o * 31, (i / R | 0) + k * 13)); for (let y = 0; y < N; y++) { const v = y * R / N, j = v | 0; let b = v - j; b = b * b * (3 - 2 * b); for (let x = 0; x < N; x++) { const u = x * R / N, i = u | 0; let c = u - i; c = c * c * (3 - 2 * c); const i2 = (i + 1) % R, j2 = (j + 1) % R; f[y * N + x] += a * ((g[j * R + i] * (1 - c) + g[j * R + i2] * c) * (1 - b) + (g[j2 * R + i] * (1 - c) + g[j2 * R + i2] * c) * b); } } }
    for (let i = 0; i < f.length; i++) d[i * 4 + k] = 255 * Math.min(1, Math.max(0, (f[i] / sum - .5) * 1.7 + .5)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export async function json(u) { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); }
export async function bilde(u, bredde = 0) { const r = await fetch(u); if (!r.ok) throw Error(u + ' ' + r.status); const q = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...(bredde ? { resizeWidth: bredde, resizeQuality: 'high' } : {}) }); q.kilde = [u, bredde]; return q; }
/** Når et hus åpnes alene, skal ikke bybildene ligge i minnet. leggTilSide slipper dem som ennå ikke er på skjermkortet, og hentTilbake henter dem når byen trengs. */
export const SIDE = { samle: false, L: [] };
const lukk = (t, b) => { t.onUpdate = () => { t.onUpdate = null; b.close(); }; };
export function leggTilSide() { SIDE.samle = false; SIDE.L = SIDE.L.filter(q => { const b = q.t.image; if (!q.t.onUpdate || !b?.close) return false; b.close(); q.t.onUpdate = null; q.t.image = null; return true; }); return SIDE.L.length; }
export async function hentTilbake() { for (const { t, kilde } of SIDE.L.splice(0)) { const b = await bilde(...kilde); t.image = b; lukk(t, b); t.needsUpdate = true; } }
export function tekstur(b, { srgb = false, gjenta = true, mip = true, aniso = 8 } = {}) {
  const t = new THREE.Texture(b); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = gjenta ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true;
  if (SIDE.samle && b.kilde) SIDE.L.push({ t, kilde: b.kilde }); t.onUpdate = () => { t.onUpdate = null; if (b.close) b.close(); else if (b.getContext) b.width = b.height = 0; };                          // bildet ligger nå på skjermkortet; frigjør kopien (viktig på mobil)
  return t;
}
/** Slipper utregnede piksler når de er kopiert til skjermkortet. */
export const slippData = t => { t.onUpdate = () => { t.onUpdate = null; const { width, height, depth } = t.image; t.image = { data: null, width, height, depth }; }; return t; };
/** Slipper kopien av faste modeller når de ligger på skjermkortet. Bare for geometri som aldri endres eller kastes og brukes om igjen. */
/** For bilder som tegnes én gang: lerretet slippes når bildet ligger på skjermkortet, og leggUt() sender dem dit under oppstart. */
const ENGANG = []; export const engang = t => { t.onUpdate = () => { t.onUpdate = null; t.image.width = t.image.height = 0; }; ENGANG.push(t); return t; };
export async function leggUt(r, pause) { for (const t of ENGANG.splice(0)) { if (t.onUpdate) r.initTexture(t); await pause(); } }
export function lett(rot) { rot.traverse(o => { const g = o.geometry; if (!g?.attributes || g.lett) return; g.lett = true; if (!g.boundingSphere) g.computeBoundingSphere(); for (const a of [...Object.values(g.attributes), g.index]) if (a?.isBufferAttribute && !a.isInstancedBufferAttribute && a.usage === THREE.StaticDrawUsage && a.array?.byteLength > 6000) a.onUpload(function () { this.array = null; }); }); return rot; }
/** Leser ut fargekanaler som egne byte-tabeller. Går i striper, for telefoner har lite minne og en øvre grense for lerretstørrelse. */
export function kanaler(b, K) {
  const w = b.width, h = b.height, S = 512, ut = K.map(() => new Uint8Array(w * h)); let c; try { c = new OffscreenCanvas(w, S); if (!c.getContext('2d', { willReadFrequently: true })) throw 0; } catch { c = document.createElement('canvas'); c.width = w; c.height = S; } const g = c.getContext('2d', { willReadFrequently: true }); g.globalCompositeOperation = 'copy';
  for (let y = 0; y < h; y += S) { const n = Math.min(S, h - y); g.drawImage(b, 0, -y); const d = g.getImageData(0, 0, w, n).data; K.forEach((k, q) => { const o = ut[q]; for (let i = y * w, j = k, e = i + n * w; i < e; i++, j += 4) o[i] = d[j]; }); }
  return ut;
}
export function piksler(b) { const w = b.width, [r, g, bl] = kanaler(b, [0, 1, 2]), o = new Uint8Array(w * b.height * 4).fill(255); for (let i = 0, j = 0; i < r.length; i++, j += 4) { o[j] = r[i]; o[j + 1] = g[i]; o[j + 2] = bl[i]; } return o; }
