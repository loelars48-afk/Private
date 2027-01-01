// Havmannen av Antony Gormley, forenklet tolkning i granitt. Plassering fra OpenStreetMap og Kartverkets laserdata, samlet høyde fra Store norske leksikon.
import * as THREE from 'three';
import { U, koble } from './delt.js';
import { nett, sm, kap, ell } from './nett.js';
export const HAV = { x: -694.5, z: 285.5, yaw: Math.atan2(-1, .22), topp: 7.35, h: 10.15 };       // ryggen mot byen, blikket ut fjorden
const FOT = HAV.topp - HAV.h, LYS = [[-660.5, 3.9, 276.5], [-660.5, 3.9, 289.5]];
// Kroppen beskrives som avstand til en myk form (meter, føttene i y=0) og gjøres om til et nett når spillet starter
export function kropp(X, y, z) {
  const x = Math.abs(X); let d = kap(x, y, z, .50, 0, 0, .53, 4.9, 0, .50, .63);                    // bein
  d = sm(d, ell(x, y, z, 5.15, -.04, 1.10, .85, .76), .5); d = sm(d, ell(x, y, z, 6.25, .02, .98, 1.5, .66), .5);   // hofter og mage
  d = sm(d, ell(x, y, z, 7.3, .03, 1.24, 1.12, .76), .5); d = sm(d, kap(x, y, z, 0, 8.02, -.02, 1.12, 7.88, 0, .44, .42), .45);   // bryst og skuldre
  d = sm(d, kap(x, y, z, 0, 8.1, 0, 0, 8.95, .05, .44, .40), .35); d = sm(d, ell(x, y, z, 9.42, .10, .55, .73, .65), .22);   // hals og hode
  let a = kap(x, y, z, 1.27, 7.80, 0, 1.40, 6.25, -.02, .42, .37); a = sm(a, kap(x, y, z, 1.40, 6.25, -.02, 1.38, 4.75, .12, .37, .30), .2); a = sm(a, kap(x, y, z, 1.38, 4.6, .13, 1.34, 4.05, .16, .30, .24), .2);   // armer og hender
  return sm(d, a, .10);
}
export function lagHavmann(ter) {
  const G = new THREE.Group(), v = a => `vec3(${a.map(q => q.toFixed(2)).join()})`;
  const stein = koble(new THREE.MeshStandardMaterial({ color: 0x8b8c8d, roughness: .86 }), { navn: 'havmann', pars: 'vec3 gVN; float gFu;\n',
    kart: /* glsl */`{ float y=vVP.y-(${FOT.toFixed(2)}), f=y/${(HAV.h / 9).toFixed(4)}; float e=(fract(f+.5)-.5)*${(HAV.h / 9).toFixed(4)}; e+=(vn(vVP.xz*2.3+floor(f+.5)*7.)-.5)*.03; gFu=1.-smoothstep(.006,.026+.0010*distance(vVP,uKam),abs(e));   // fuger mellom ni steinblokker
      vec2 a=vec2(vVP.x+vVP.z*.9,vVP.y); float n=vn(a*1.1)*.5+vn(a*4.7)*.3+vn(a*21.)*.2, k=vn(vec2(vVP.x-vVP.z,vVP.y)*62.)*exp(-distance(vVP,uKam)*.05); float blokk=h21(ivec2(int(floor(f+.5)),3));
      vec3 c=mix(vec3(.17,.175,.18),vec3(.37,.365,.355),n)*(.86+.24*blokk)*(1.+.35*(k-.5)); c*=1.-.40*gFu; float vaat=1.-smoothstep(.25,1.35,vVP.y-.12+.5*vn(a*1.7)); c*=1.-.6*vaat; c=mix(c,vec3(.05,.06,.04),vaat*.35);
      diffuseColor.rgb=c; }`,
    normal: /* glsl */`{ vec3 w=normalize((vec4(normal,0.)*viewMatrix).xyz); vec2 a=vec2(vVP.x+vVP.z*.9,vVP.y); w=normalize(w+vec3(vn(a*6.)-.5,vn(a*6.+9.)-.5,vn(a*6.+23.)-.5)*.22); float s=smoothstep(.56,.82,w.y+.18*(vn(a*3.1)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.83,.88),s); w=normalize(mix(w,vec3(0.,1.,0.),s*.35)); gVN=w; normal=normalize((viewMatrix*vec4(w,0.)).xyz); }`,
    // to flomlys på strandkanten (min tilføyelse, så skulpturen synes om kvelden)
    emis: /* glsl */`{ vec3 L=vec3(0.); for(int i=0;i<2;i++){ vec3 d=(i==0?${v(LYS[0])}:${v(LYS[1])})-vVP; float r=length(d); L+=vec3(1.,.83,.60)*max(0.,dot(gVN,d/r)); } totalEmissiveRadiance+=diffuseColor.rgb*L*.95*(1.-.25*smoothstep(5.,8.,vVP.y)); }`, ao: '1.' });
  const m = new THREE.Mesh(nett(kropp, .105, -2.1, 1.9, -1.05, 41, 80, 21), stein); m.position.set(HAV.x, FOT, HAV.z); m.rotation.y = HAV.yaw; G.add(m);
  const hus = koble(new THREE.MeshStandardMaterial({ color: 0x25282b, roughness: .5, metalness: .4 }), { navn: 'std' }), glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(14, 11, 7.4), toneMapped: false });
  for (const [x, , z] of LYS) { const y = ter.bakke(x, z), f = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .75, 8).translate(0, .375, 0), hus), k = new THREE.Mesh(new THREE.BoxGeometry(.42, .28, .18), hus), g = new THREE.Mesh(new THREE.PlaneGeometry(.36, .22), glass); k.position.y = .82; g.position.set(0, .82, .092); f.add(s, k, g); f.position.set(x, y, z); f.lookAt(HAV.x, y, HAV.z); G.add(f); }
  return G;
}
