// Etterbehandling: speilinger i våt vei (SSR), glød, fargetoning og korn.
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Post {
  constructor(r) {
    this.r = r; this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.s = new THREE.Scene(); this.s.add(this.q); this.q.frustumCulled = false; this.ssr = true; this.msaa = 4; this.niv = 6;
    const m = (f, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });
    this.mSSR = m(/* glsl */`varying vec2 u; uniform sampler2D tS,tD; uniform mat4 P,Pi,V; uniform vec2 px; uniform float tid;
      vec3 pos(vec2 c){ vec4 p=Pi*vec4(vec3(c,texture2D(tD,c).r)*2.-1.,1.); return p.xyz/p.w; }
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ gl_FragColor=vec4(0.); float w=texture2D(tS,u).a-1.; if(w<.03||texture2D(tD,u).r>.99999) return; vec3 p=pos(u); if(-p.z>420.) return;
        vec3 up=normalize((V*vec4(0.,1.,0.,0.)).xyz); vec3 a=pos(u+vec2(px.x*3.,0.))-pos(u-vec2(px.x*3.,0.)), b=pos(u+vec2(0.,px.y*3.))-pos(u-vec2(0.,px.y*3.)); vec3 g=normalize(cross(a,b)); vec3 n=dot(g,up)>.85?normalize(mix(up,g,.7)):up;
        vec3 v=normalize(p); float j=ign(gl_FragCoord.xy+floor(mod(tid*60.,8.))*5.588), j2=ign(gl_FragCoord.yx+17.); float ru=(1.-min(w,1.))*.10+.012; n=normalize(n+(vec3(j2-.5,j-.5,j-.5))*ru*vec3(.6,1.,1.)); vec3 r=reflect(v,n); if(dot(r,up)<.0) r=normalize(r-up*dot(r,up)*1.05);
        float F=.03+.97*pow(1.-clamp(dot(-v,n),0.,1.),5.); float t=.12+.012*-p.z, st=t*.55; t*=.6+j*.8; vec2 c; bool h=false; float tp=0.;
        for(int i=0;i<34;i++){ vec3 q=p+r*t; vec4 k=P*vec4(q,1.); c=k.xy/k.w*.5+.5; if(k.w<0.||c.x<0.||c.x>1.||c.y<0.||c.y>1.) break; float z=pos(c).z, d=z-q.z; if(d>0.&&d<st*1.6+.25+t*.05){ h=true; break; } tp=t; st*=1.19; t+=st; }
        if(!h) return; float lo=tp, hi=t; for(int i=0;i<5;i++){ float m=(lo+hi)*.5; vec3 q=p+r*m; vec4 k=P*vec4(q,1.); c=k.xy/k.w*.5+.5; if(pos(c).z>q.z) hi=m; else lo=m; }
        vec2 e=smoothstep(vec2(0.),vec2(.09),c)*smoothstep(vec2(0.),vec2(.05),1.-c); vec3 L=min(texture2D(tS,c).rgb,vec3(14.)); float s=e.x*e.y*F*min(w*1.15,1.); gl_FragColor=vec4(L*s,s); }`, { tS: null, tD: null, P: new THREE.Matrix4(), Pi: new THREE.Matrix4(), V: new THREE.Matrix4(), px: new THREE.Vector2(), tid: 0 });
    this.mBl = m('varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec4 c=texture2D(t,u)*.227; for(int i=1;i<5;i++){ float w=i==1?.1946:i==2?.1216:i==3?.054:.0162; c+=(texture2D(t,u+d*float(i))+texture2D(t,u-d*float(i)))*w; } gl_FragColor=c; }', { t: null, d: new THREE.Vector2() });
    this.mNed = m('varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float f; vec3 g(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(60.)); return f>.5?c/(1.+max(c.r,max(c.g,c.b))*.12):c; } void main(){ vec3 c=g(vec2(0.))*.125+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625+(g(vec2(-2.,-2.))+g(vec2(2.,-2.))+g(vec2(-2.,2.))+g(vec2(2.,2.)))*.03125; gl_FragColor=vec4(max(c,0.),1.); }', { t: null, px: new THREE.Vector2(), f: 0 });
    this.mOpp = m('varying vec2 u; uniform sampler2D t,t2; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u).rgb*4.; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.); c+=texture2D(t,u+o*px).rgb*2.; } for(int i=0;i<4;i++) c+=texture2D(t,u+vec2(i<2?-1.:1.,i%2==0?-1.:1.)*px).rgb; gl_FragColor=vec4(c/16.*k+texture2D(t2,u).rgb,1.); }', { t: null, t2: null, px: new THREE.Vector2(), k: .85 });
    this.mUt = m(/* glsl */`#include <common>
      #include <tonemapping_pars_fragment>
      varying vec2 u; uniform sampler2D tS,tR,tG; uniform float uFilm,tid,asp,bl; uniform vec2 px;
      vec3 hent(vec2 c){ vec4 r=texture2D(tR,c); return min(texture2D(tS,c).rgb,vec3(50.))*(1.-min(r.a,1.)*.8)+r.rgb; }
      void main(){ vec2 d=u-.5; float r2=dot(d,d); vec3 c=vec3(hent(u-d*r2*.0035).r,hent(u).g,hent(u+d*r2*.0035).b);
        c=c*.965+texture2D(tG,u).rgb*bl; c*=1.-smoothstep(.12,.85,dot(d*vec2(asp,1.)*.8,d*vec2(asp,1.)*.8))*.55;
        c=AgXToneMapping(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.24); c=pow(max(c,0.),vec3(1.24))*1.17; c+=vec3(-.004,.0,.006)*(1.-l);
        c=sRGBTransferOETF(vec4(clamp(c,0.,1.),1.)).rgb; float n=fract(sin(dot(gl_FragCoord.xy+fract(tid)*91.7,vec2(12.9898,78.233)))*43758.5453)-.5; c+=n*.020*(1.-l*.6); if(uFilm>.5){ float g=dot(c,vec3(.30,.56,.14)), T=floor(tid*16.); g=clamp((g-.40)*1.45+.47,0.,1.); g=mix(g,g*g*(3.-2.*g),.6); vec2 q=u-.5; g*=1.-1.15*dot(q,q)*1.35; g*=.93+.07*fract(sin(T*12.7)*437.5); float rx=fract(sin(T*3.1)*917.3), r2=fract(sin(floor(tid*3.)*7.7)*353.1); g+=.16*(1.-smoothstep(.0004,.0016,abs(u.x-rx)))*step(.45,fract(sin(T*5.3)*71.7)); g-=.12*(1.-smoothstep(.0003,.0012,abs(u.x-r2))); vec2 k=u-vec2(fract(sin(T*1.9)*81.3),fract(sin(T*2.3)*57.1)); k.x*=asp; g-=.5*(1.-smoothstep(.002,.006,length(k)+.002*sin(k.x*900.)))*step(.5,rx); g+=n*.085; c=vec3(1.04,1.,.90)*clamp(g,0.,1.); } gl_FragColor=vec4(c,1.); }`, { uFilm: 0, tS: null, tR: null, tG: null, tid: 0, asp: 1.7, bl: .042, px: new THREE.Vector2(), toneMappingExposure: 1.22 });
    this.tom = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.tom.needsUpdate = true;
  }
  storrelse(w, h) {
    this.rt?.dispose(); this.rt?.depthTexture?.dispose(); this.ra?.dispose(); this.rb?.dispose(); this.ned?.forEach(x => x.dispose()); this.opp?.forEach(x => x.dispose()); const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.w = w; this.h = h; const d = this.ssr ? new THREE.DepthTexture(w, h, THREE.FloatType) : null; if (d) d.minFilter = d.magFilter = THREE.NearestFilter;   // dybden leses bare av speilingene
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: this.msaa, depthTexture: d }); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); this.ra = new THREE.WebGLRenderTarget(hw, hh, o); this.rb = new THREE.WebGLRenderTarget(hw, hh, o); this.ned = []; this.opp = []; let a = hw, b = hh; for (let i = 0; i < this.niv; i++) { this.ned.push(new THREE.WebGLRenderTarget(a, b, o)); this.opp.push(new THREE.WebGLRenderTarget(a, b, o)); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
  }
  kjor(m, til) { this.q.material = m; this.r.setRenderTarget(til); this.r.render(this.s, this.kam); }
  /** Gammel svart-hvit film med korn og riper: 1 på, 0 av. */
  film(v) { this.mUt.uniforms.uFilm.value = v; }
  tegn(scene, kam, tid) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, kam); let refl = this.tom;
    if (this.ssr) { const u = this.mSSR.uniforms; u.tS.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.P.value.copy(kam.projectionMatrix); u.Pi.value.copy(kam.projectionMatrixInverse); u.V.value.copy(kam.matrixWorldInverse); u.px.value.set(1 / this.w, 1 / this.h); u.tid.value = tid; this.kjor(this.mSSR, this.ra); const b = this.mBl.uniforms; b.t.value = this.ra.texture; b.d.value.set(0, 1.35 / this.ra.height); this.kjor(this.mBl, this.rb); b.t.value = this.rb.texture; b.d.value.set(.8 / this.ra.width, 0); this.kjor(this.mBl, this.ra); refl = this.ra.texture; }
    let s = this.rt; const n = this.mNed.uniforms; this.ned.forEach((t, i) => { n.t.value = s.texture; n.px.value.set(1 / s.width, 1 / s.height); n.f.value = i ? 0 : 1; this.kjor(this.mNed, t); s = t; });
    const o = this.mOpp.uniforms; let f = this.ned[this.niv - 1]; for (let i = this.niv - 2; i >= 0; i--) { o.t.value = f.texture; o.t2.value = this.ned[i].texture; o.px.value.set(1 / f.width, 1 / f.height); this.kjor(this.mOpp, this.opp[i]); f = this.opp[i]; }
    const u = this.mUt.uniforms; u.tS.value = this.rt.texture; u.tR.value = refl; u.tG.value = f.texture; u.tid.value = tid; u.asp.value = this.w / this.h; this.kjor(this.mUt, null);
  }
}
