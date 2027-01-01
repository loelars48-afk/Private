// Terreng fra Kartverkets laserdata (2 m nær, 10 m og 40 m i det fjerne) som klippekart rundt kameraet.
import * as THREE from 'three';
import { W, H, X0, XM, U, STOY, KART, koble, snoH, slippData } from './delt.js';
const NYSNO = /* glsl */`
#ifdef NYSNO
uniform sampler2D uNy; uniform vec4 uNyB;                                            // nysnøen i Brøytevakta (broyt.js): hjørne, 1/bredde og høyde
float nyS(vec2 p){ vec2 u=(p-uNyB.xy)*uNyB.z; return u.x<=0.||u.y<=0.||u.x>=1.||u.y>=1.?0.:textureLod(uNy,u,0.).r; }
float nyH(vec2 p){ float s=nyS(p); return s*uNyB.w*(1.+smoothstep(.45,.7,s)*(vn(p*3.1)*.55+vn(p*7.3)*.35-.35)); }
#endif
`;
export const HOYDE = /* glsl */`
uniform highp sampler2D uH0; uniform highp sampler2DArray uHF;                         // uHF: lag 0 = 10 m, lag 1 = 40 m
float bil2(highp sampler2D t, vec2 p){ ivec2 s=textureSize(t,0); p=clamp(p,vec2(0.),vec2(s)-1.001); ivec2 i=ivec2(p); vec2 f=p-vec2(i);
  return mix(mix(texelFetch(t,i,0).r,texelFetch(t,i+ivec2(1,0),0).r,f.x),mix(texelFetch(t,i+ivec2(0,1),0).r,texelFetch(t,i+ivec2(1,1),0).r,f.x),f.y); }
float bilF(int l, vec2 p){ p=clamp(p,vec2(0.),vec2(1022.999)); ivec2 i=ivec2(p); vec2 f=p-vec2(i);
  return mix(mix(texelFetch(uHF,ivec3(i,l),0).r,texelFetch(uHF,ivec3(i+ivec2(1,0),l),0).r,f.x),mix(texelFetch(uHF,ivec3(i+ivec2(0,1),l),0).r,texelFetch(uHF,ivec3(i+ivec2(1,1),l),0).r,f.x),f.y); }
float bakkeH(vec2 p){ float e=inne(p), m=5120.-max(abs(p.x),abs(p.y)); float h=0.;
  if(e<60.){ h=m>0.?bilF(0,(p+5120.)/10.-.5):0.; if(m<300.) h=mix(bilF(1,(p+20480.)/40.-.5),h,clamp(m/300.,0.,1.)); }
  if(e>0.) h=mix(h,bil2(uH0,(p-KC+KM*.5)/2.-.5),clamp(e/60.,0.,1.));
  return h; }
float topp(vec2 p){ float h=bakkeH(p); if(inne(p)>4.) h+=snoH(p,veiD(p),flateD(p))*smoothstep(.2,.7,h); return h; }
`;
// Overflaten på vei, fortau og snø – brukes også av brodekkene.
export const FLATE = /* glsl */`
uniform sampler2D tAsfN,tSnoN,tFjell,uN0; uniform mediump sampler2DArray tAS;   // asfalt, snø. Materialet må ha def '#define STOYT' (støy fra tekstur)
struct Fl{ vec3 a; float r; vec3 n; float w; };
Fl flate(vec2 p, vec3 v, vec3 f, float sno, float lod){
  float n1=vn(p*.23), n2=vn(p*.9+31.), n3=vn(p*3.7), n4=vn(p*.05+7.);
  vec3 sN=texture2D(tSnoN,p*.31).xyz, sN2=texture2D(tSnoN,p.yx*.071).xyz; vec3 sA=texture(tAS,vec3(p*.31,1.)).rgb;
  vec3 aN=texture2D(tAsfN,p*.42).xyz, aA=texture(tAS,vec3(p*.42,0.)).rgb;
  Fl o; float dekk=min(v.x,min(f.x,f.y));
  // dyp snø
  o.a=mix(vec3(.80,.84,.90),vec3(.90,.92,.95),n3*.5+n1*.5)*(.93+.07*sA.g); o.r=.88; o.w=0.;
  o.n=vec3((sN.x-.5)*1.1+(sN2.x-.5)*1.2,0.,(sN.y-.5)*1.1+(sN2.y-.5)*1.2);
  o.a=mix(o.a,vec3(.46,.44,.42),smoothstep(.9,.0,dekk)*smoothstep(.55,1.,v.z)*(.35+.5*n2)*step(0.,dekk));       // skitten kant langs store veier
  if(dekk<.6){
    // pakket snø og is
    float park=smoothstep(.3,-.3,f.y)*step(.2,v.x), gang=smoothstep(.3,-.3,f.x)*step(.05,v.x);
    float c=v.y, tr=v.z;
    float r1=exp(-pow((c-.86)/.34,2.)), r2=exp(-pow((c-1.02)/.40,2.))+exp(-pow((c-2.62)/.44,2.)), spor=mix(r1,r2,smoothstep(.5,.72,tr));
    float lg=dot(p,vec2(.71,.70)); float strek=vn(vec2(c*7.,lg*.35))*.5+n3*.5, fin=vn(vec2(c*31.,lg*.22+n1*3.)), fin2=vn(vec2(c*31.+.25,lg*.22+n1*3.)), n5=vn(p*13.);
    float bar=smoothstep(.36,.54,spor*(.46+tr*.52)+(tr-.55)*.62+(n1-.5)*.40+(strek-.5)*.34+(n5-.5)*.16+(fin-.5)*.12-smoothstep(-1.1,-.1,v.x)*.45);          // bar, våt asfalt
    bar=max(bar,smoothstep(.93,1.,tr)*smoothstep(-.5,-1.3,v.x)*smoothstep(.1,.4,n2+.25)*.92);
    bar*=1.-max(park*(1.-smoothstep(.62,.8,n1*.5+n4*.5)*.8),gang);
    vec3 pakk=mix(vec3(.46,.48,.52),vec3(.74,.77,.82),n1*.35+strek*.35+fin*.16+n5*.14); pakk=mix(pakk,vec3(.40,.375,.35),(.18+.5*tr)*n2*spor*.8);
    if(park>0.){                                                                                         // hjulspor på kryss og tvers over plassene, sot og stålstøv på verket
      float ind=smoothstep(640.,700.,p.x)*smoothstep(700.,650.,p.y)*smoothstep(-160.,-110.,p.y); float ut=0.;
      for(int i=0;i<2;i++){ vec2 q=(i==0?p:vec2(p.y,-p.x)+37.)*.021; float a=vn(q), e=.35, gx=(vn(q+vec2(e*.021,0.))-a)/e, gy=(vn(q+vec2(0.,e*.021))-a)/e, g=length(vec2(gx,gy))+1e-4, w=a*9., k=(fract(w)-.5)/(9.*g); k=abs(abs(k)-.86); ut=max(ut,(1.-smoothstep(.10,.30,k))*smoothstep(.004,.012,g)*smoothstep(.25,.5,h21(ivec2(int(floor(w)),i+7))+.2)); }
      float sp=ut*(.55+.45*n2); pakk*=1.-sp*park*mix(.20,.34,ind); bar=max(bar,sp*park*ind*smoothstep(.45,.75,n1*.5+n4*.5)*.85); float sot=ind*(.35+.65*smoothstep(.3,.8,n4*.6+n1*.4)); pakk=mix(pakk,vec3(.30,.285,.27)*(.8+.4*n3),sot*.55*park); }
    float is=smoothstep(.55,.85,vn(p*.31+90.)*.7+spor*.32)*(1.-gang*.6); pakk*=1.-is*.28;
    float grus=gang<=0.?0.:smoothstep(.70,.92,vn(p*63.))*smoothstep(.35,.7,n2*.6+n4*.6)*gang; pakk=mix(pakk,vec3(.20,.18,.165),grus*.6*lod); pakk*=1.-.10*gang;              // strøsingel på fortau
    float vat=smoothstep(.25,.8,n1*.6+n4*.6+spor*.25);
    vec3 asf=aA*aA*mix(.42,.16,vat); float pr=mix(.62,.40,is), ar=mix(.42,.13,vat)+(1.-lod)*.06;
    vec3 pn=vec3((sN.x-.5)*1.3+(n5-.5)*.16,0.,(sN.y-.5)*1.3+(vn(p*13.+50.)-.5)*.16)*mix(1.,.4,is)+vec3(.71,0.,-.71)*(fin2-fin)*.5*(1.-gang)*(1.-park*.5), an=vec3((aN.x-.5),0.,(aN.y-.5))*mix(.7,.12,vat);
    float k=smoothstep(.6,-.05,dekk);
    o.a=mix(o.a,mix(pakk,asf,bar),k); o.r=mix(o.r,mix(pr,ar,bar),k); o.n=mix(o.n,mix(pn,an,bar),k); o.w=k*mix(is*.35,.45+.55*vat,bar);
  }
  o.n*=lod; return o;
}`;
const FR = new THREE.Frustum(), MA = new THREE.Matrix4(), BO = new THREE.Box3();
export class Terreng {
  constructor(d) { Object.assign(this, d); }
  bil2(a, w, h, x, y) { x = Math.min(Math.max(x, 0), w - 1.001); y = Math.min(Math.max(y, 0), h - 1.001); const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + w] * (1 - u) + a[k + w + 1] * u) * v; }
  bakke(x, z) {
    const e = Math.min(W / 2 - Math.abs(x - XM), H / 2 - Math.abs(z)); let h = 0;
    if (e < 60) h = this.bil2(this.h1, 1024, 1024, (x + 5120) / 10 - .5, (z + 5120) / 10 - .5);
    if (e > 0) { const t = Math.min(1, e / 60); h = h * (1 - t) + this.bil2(this.h0, W / 2, H / 2, (x - X0) / 2 - .5, (z + H / 2) / 2 - .5) * t; }
    return h;
  }
  /** kart-verdier i et punkt: sR vei, c senterlinje, tr trafikk, sG gang, sP parkering, sv himmelsynlighet */
  kart(x, z) {
    if (Math.abs(x - XM) > W / 2 - 1 || Math.abs(z) > H / 2 - 1) return { sR: 8, c: 12, tr: 0, sG: 6, sP: 6, sv: 1 };
    const u = ((x - X0) / W) * this.kw - .5, v = (z / H + .5) * this.kh - .5, uf = ((x - X0) / W) * this.fw - .5, vf = (z / H + .5) * this.fh - .5, f = a => this.bil2(a, this.kw, this.kh, u, v) / 255, fl = a => this.bil2(a, this.fw, this.fh, uf, vf) / 255;
    return { sR: (f(this.kR) * 2 - 1) * 8, c: f(this.kC) * 12, tr: f(this.kT), sG: (fl(this.kG) * 2 - 1) * 6, sP: (fl(this.kP) * 2 - 1) * 6 };
  }
  topp(x, z, k = this.kart(x, z)) { const h = this.bakke(x, z), t = Math.min(1, Math.max(0, (h - .2) / .5)); return h + snoH(x, z, k.sR, k.tr, k.sG, k.sP) * t * t * (3 - 2 * t) + (this.ny ? this.ny.dybde(x, z) : 0); }
  static lag(d, w, h, n, format, type, filter) { const t = new THREE.DataArrayTexture(d, w, h, n); t.format = format; t.type = type; if (filter) { t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; } t.needsUpdate = true; return slippData(t); }
  static hoydeTekstur(a, w, h) { const t = new THREE.DataTexture(a, w, h, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; }
  static normaler(a, w, h, r, o = new Uint16Array(w * h * 2)) {
    const f = THREE.DataUtils.toHalfFloat;
    for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 2) { const q = j * w + i; o[k] = f((a[q - (i > 0)] - a[q + (i < w - 1)]) / (2 * r)); o[k + 1] = f((a[q - (j > 0 ? w : 0)] - a[q + (j < h - 1 ? w : 0)]) / (2 * r)); }
    return o;
  }
  static normalTekstur(a, w, h, r) {
    const t = new THREE.DataTexture(Terreng.normaler(a, w, h, r), w, h, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return slippData(t);
  }
  lagMesh(tx, N = 160) {
    const g = (hull) => {
      const p = [], ix = [], n1 = N + 1, k = N / 2, q = N / 4 - 1; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(i - k, 0, j - k);
      const B = 4, d = N / B, R = [], pa = new THREE.Float32BufferAttribute(p, 3), na = new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3);
      for (let t = 0; t < B * B; t++) {                                       // 4 × 4 ruter, så det som er utenfor bildet kan hoppes over
        const x0 = (t % B) * d, y0 = (t / B | 0) * d, start = ix.length; let c0 = N, c1 = 0, e0 = N, e1 = 0;
        for (let j = y0; j < y0 + d; j++) for (let i = x0; i < x0 + d; i++) { const a = i - k, b = j - k; if (hull && a >= -q && a < q && b >= -q && b < q) continue; const v = j * n1 + i; c0 = Math.min(c0, i); c1 = Math.max(c1, i + 1); e0 = Math.min(e0, j); e1 = Math.max(e1, j + 1); (i + j) & 1 ? ix.push(v, v + n1, v + 1, v + 1, v + n1, v + n1 + 1) : ix.push(v, v + n1, v + n1 + 1, v, v + n1 + 1, v + 1); }
        if (ix.length > start) R.push({ start, n: ix.length - start, b: [c0 - k - 1, c1 - k + 1, e0 - k - 1, e1 - k + 1] });
      }
      const ia = new THREE.Uint32BufferAttribute(ix, 1); return R.map(r => { const G = new THREE.BufferGeometry(); G.setAttribute('position', pa); G.setAttribute('normal', na); G.setIndex(ia); G.setDrawRange(r.start, r.n); return { G, b: r.b }; });
    };
    const vert = /* glsl */`
      float sk=modelMatrix[0][0]; float mo=clamp((max(abs(position.x),abs(position.z))-${(N * .36).toFixed(1)})/${(N * .11).toFixed(1)},0.,1.);
      vec2 od=mod(abs(position.xz),2.)*sign(position.xz); vec2 pq=(modelMatrix*vec4(position.x-od.x*mo,0.,position.z-od.y*mo,1.)).xz;
      float hT=topp(pq);
      #ifdef NYSNO
        hT+=nyH(pq);
      #endif
      transformed=vec3(position.x-od.x*mo,hT,position.z-od.y*mo);`;
    const uniforms = { ...tx, uGr: this.uGr = { value: new THREE.Vector4() }, uNy: this.uNy = { value: null }, uNyB: this.uNyB = { value: new THREE.Vector4() } };
    const lag = ny => { const m = koble(new THREE.MeshStandardMaterial({ roughness: 1 }), {
      navn: ny ? 'terrengn' : 'terreng', def: '#define STOYT\n', uniforms, vpars: STOY + KART + HOYDE + NYSNO, vert,
      pars: FLATE + NYSNO + /* glsl */`
        vec2 bakkeN(vec2 p){ float e=inne(p), m=5120.-max(abs(p.x),abs(p.y)); vec2 n=vec2(0.);
          if(e<60.){ n=texture(uNF,vec3(clamp((p+5120.)/10240.,.0005,.9995),0.)).xy; if(m<300.) n=mix(texture(uNF,vec3(clamp((p+20480.)/40960.,.0005,.9995),1.)).xy,n,clamp(m/300.,0.,1.)); }
          vec2 q=texture2D(uN0,kuv(p)).xy; return mix(n,q,clamp(e/60.,0.,1.)); }
        vec3 tN,tNM; float tR,tW,tSV; uniform vec4 uGr;`,
      kart: /* glsl */`
        #ifdef GRAV
          if(abs(vVP.x-uGr.x)<uGr.z&&abs(vVP.z-uGr.y)<uGr.w) discard;
        #endif
        { vec2 p=vVP.xz; float av=distance(vVP,uKam); vec3 v=veiD(p), f=flateD(p); float lod=1.-smoothstep(25.,140.,av); vec2 bn=bakkeN(p); float br=length(bn); Fl o;
          if(av<700.&&inne(p)>2.){ o=flate(p,v,f,0.,lod);
            float s=min(v.x,min(f.x,f.y)); if(av<160.&&v.x>-1.13&&s<3.33&&(s>-.13||v.x<1.43)){ float e=.12, s0=snoH(p,v,f); vec2 px=p+vec2(e,0.), pz=p+vec2(0.,e); vec2 g=vec2(snoH(px,veiD(px),flateD(px))-s0,snoH(pz,veiD(pz),flateD(pz))-s0)/e; bn-=clamp(g,-1.25,1.25)*(1.-smoothstep(90.,160.,av)); }
            #ifdef NYSNO
              { float q=nyS(p), d=smoothstep(.06,.30,q); if(q>.012&&av<420.){ float e=.16, h0=nyH(p); vec2 g=vec2(nyH(p+vec2(e,0.))-h0,nyH(p+vec2(0.,e))-h0)/e; bn-=clamp(g,-1.1,1.1)*(1.-smoothstep(70.,150.,av)); float k1=vn(p*2.1), k2=vn(p*9.), kl=smoothstep(.47,.62,q); vec3 sN=texture2D(tSnoN,p*.31).xyz; o.a=mix(o.a,vec3(.83,.865,.92)*(.90+.10*k1)*(1.-kl*.16*k2),d); o.r=mix(o.r,.9,d); o.w*=1.-d; o.n=mix(o.n,vec3((sN.x-.5)*.55+(k2-.5)*kl*.9,0.,(sN.y-.5)*.55+(vn(p*9.+40.)-.5)*kl*.9)*lod,d); } }
            #endif
          } else { o.a=mix(vec3(.80,.84,.90),vec3(.5,.52,.55),smoothstep(.4,-.6,min(v.x,min(f.x,f.y)))); o.r=.85; o.n=vec3(0.); o.w=0.; }
          #ifdef NYSNO
            vec3 bA=texture(tAS,vec3(p*.09,0.)).rgb*1.25;                                  // plassen til snøkartet: høyst 16 bilder i ett materiale på telefon
          #else
            vec3 bA=texture2D(tFjell,p*.12).rgb;
          #endif
          float ute=smoothstep(-4.,-60.,inne(p)); if(br>.2||inne(p)<-2.){ float hh=vVP.y, nz=vn(p*.011)*.6+vn(p*.047)*.4, nf=vn(p*.21);
          // skog, bjørkebelte og berg i fjellsidene
          float skog=(1.-smoothstep(230.,430.,hh+nz*190.))*smoothstep(-2.,-40.,inne(p))*smoothstep(3.,14.,hh)*smoothstep(.27,.52,nz+nf*.16+br*.22);
          o.a=mix(o.a,mix(vec3(.045,.058,.055),vec3(.30,.33,.37),smoothstep(.45,.9,nf*.7+vn(p*.9)*.3)),skog*.93);
          skog*=1.-ute; float berg=(1.-ute)*smoothstep(.75,1.35,br+(nz-.5)*.7+(nf-.5)*.4)*step(av<700.?.6:.0,min(v.x,min(f.x,f.y))+(av<700.?0.:9.)); o.a=mix(o.a,bA*dot(bA,vec3(.33))*vec3(.62,.66,.74),berg*(1.-skog)); o.r=mix(o.r,.8,berg);
          // ekte satellittfoto utenfor byen: 10 m per punkt nær, 40 m lenger ute, med finere korn enn bildet har
          if(ute>0.){ float m=5120.-max(abs(p.x),abs(p.y)); vec3 s1=texture(tAS,vec3(clamp((p+20480.)/40960.,.0008,.9992),3.)).rgb, s0=m>0.?texture(tAS,vec3(clamp((p+5120.)/10240.,.0008,.9992),2.)).rgb:s1; vec3 S=mix(s1,s0,clamp(m/300.,0.,1.)); S*=S;
            float l=dot(S,vec3(.333)), mork=1.-smoothstep(.10,.62,l), nk=1.-smoothstep(900.,5200.,av), kr=vn(p*.17)*.5+vn(p*.53)*.35+vn(p*1.7)*.15, delvis=4.*mork*(1.-mork);
            float tr=smoothstep(.62,.38,kr+(.5-mork)*1.1); vec3 fin=mix(vec3(.80,.84,.89)*mix(1.,l/.8,.5),mix(vec3(.030,.042,.038),vec3(.14,.155,.16),vn(p*.9)*.8)+S*.25,tr);          // enkelttrær og flekker der bildet bare har et snitt
            S=mix(S*(1.+(kr-.5)*.5*mork),fin,nk*max(delvis*.9,mork*.8)); o.a=mix(o.a,S,ute); o.r=mix(o.r,.9,ute); } }
          diffuseColor.rgb=o.a; tR=o.r; tW=o.w; tSV=f.z; tNM=normalize(vec3(bn.x,1.,bn.y)); tN=normalize(vec3(bn.x+o.n.x,1.,bn.y+o.n.z)); }`,
      rough: 'roughnessFactor=tR;', normal: 'normal=normalize((viewMatrix*vec4(tN,0.)).xyz); gNM=normalize((viewMatrix*vec4(tNM,0.)).xyz); gMyk=.72*smoothstep(.45,.70,tR);', myk: 1,
      ao: 'tSV*(.06+.94*(nar2()))', refl: 'tW'
    });
    const org = m.onBeforeCompile; m.onBeforeCompile = s => { org(s); s.fragmentShader = s.fragmentShader.replace('float bilSkygge(vec3 L){', /* glsl */`
      float nar2(){ vec3 a=(uBilInv*vec4(vVP,1.)).xyz; vec2 q=abs(a.xz)-vec2(uBilS.x-.30,uBilS.z-.35); float d=length(max(q,0.))+min(max(q.x,q.y),0.); return a.y>2.||a.y<-2.?1.:smoothstep(-.45,.62,d); }
      float bilSkygge(vec3 L){`); };
    if (ny) m.defines = { ...m.defines, NYSNO: 1 }; return m; }, m = lag(false); this.lagNy = () => this.snomat ||= lag(true);
    this.niva = []; const g0 = g(false), g1 = g(true); this.gruppe = new THREE.Group(); let s = N >= 160 ? .125 : .25;
    for (let i = 0; s * N / 2 < 21000; i++, s *= 2) { const q = new THREE.Group(); q.scale.set(s, 1, s); q.deler = (i ? g1 : g0).map(({ G, b }) => { const d = new THREE.Mesh(G, m); d.frustumCulled = false; d.receiveShadow = s < 5; d.renderOrder = 5; d.b = b; q.add(d); return d; }); this.niva.push(q); this.gruppe.add(q); }
    this.materiale = m; return this.gruppe;
  }
  /** Åpning i bakken [x, z, halv bredde, halv lengde], eller null. Terrenget tegnes uten denne prøven når det ikke er noen åpning. */
  grav(q) { if (q) this.uGr.value.set(...q); for (const m of [this.materiale, this.snomat]) { if (!m || !!q === !!m.defines?.GRAV) continue; m.defines = { ...m.defines }; if (q) m.defines.GRAV = 1; else delete m.defines.GRAV; m.needsUpdate = true; } }
  /** Nysnø oppå bakken i Brøytevakta, eller null. Snølaget har sitt eget materiale (lagNy), så det kan bygges ferdig mens spillet går. */
  nysno(q) { this.ny = q; if (q) { this.uNy.value = q.tex; this.nyHoyde(1); } const m = q ? this.lagNy() : this.materiale; for (const n of this.niva) for (const d of n.deler) d.material = m; }
  /** Plassering og høyde på snølaget. k: 1 er full høyde. */
  nyHoyde(k) { const q = this.ny; if (q) this.uNyB.value.set(q.x0, q.z0, 1 / q.bredde, q.hoyde * k); }
  /** Flytter klippekartet til p. Med kamera (oppdaterte matriser) skjules rutene som er utenfor bildet. */
  oppdater(p, kam) {
    if (kam) FR.setFromProjectionMatrix(MA.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse));
    for (const q of this.niva) { const k = q.scale.x, s = k * 2, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s; q.position.set(x, 0, z); if (kam) for (const d of q.deler) { BO.min.set(x + d.b[0] * k, -80, z + d.b[2] * k); BO.max.set(x + d.b[1] * k, 2200, z + d.b[3] * k); d.visible = FR.intersectsBox(BO); } }
  }
}
