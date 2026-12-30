// Bygninger: vegger og tak fra bygg.json (omriss + laserdata). Fasadene tegnes i shaderen med rom bak vinduene.
import * as THREE from 'three';
import { koble, piksler, slippData } from './delt.js';
import { Nett, apninger, balkong, detaljMat, skjult } from './detalj.js';
import { uKj, kjent, veggtype, retning, likt, pynt, moholmen, FL } from './kjente.js';
const FAS = /* glsl */`
uniform highp sampler2DArray tFas,tFasN; varying vec4 vV; flat varying vec4 vTp, vSt; flat varying vec3 vT; flat varying vec2 vDor; uniform vec4 uKj[${uKj.length}];
vec3 up(float f){ vec3 c=floor(vec3(f/65536.,mod(f/256.,256.),mod(f,256.)))/255.; return c*c; }   // farge pakket i ett tall
float hx(float a,float b){ return h21(ivec2(int(floor(a*17.+.5))+int(vSt.y*7919.),int(floor(b*13.+.5))+int(vSt.y*104729.))); }
float rekt(vec2 p, vec2 h, vec2 w){ vec2 d=(h-abs(p))/max(w,vec2(1e-4))+.5; d=clamp(d,0.,1.); return d.x*d.y; }
vec3 panelfarge(float s){ s*=12.; int i=int(s); return i==0?vec3(.74,.73,.69):i==1?vec3(.70,.70,.68):i==2?vec3(.30,.045,.032):i==3?vec3(.58,.36,.10):i==4?vec3(.17,.185,.20):i==5?vec3(.42,.43,.42):i==6?vec3(.10,.15,.21):i==7?vec3(.64,.58,.44):i==8?vec3(.055,.058,.062):i==9?vec3(.72,.70,.62):i==10?vec3(.16,.22,.17):vec3(.26,.055,.04); }
// Rom bak vinduet: stråle mot en boks. q: treffpunkt i rommet (m), d: retning innover
vec3 varer(vec2 w, float s, float hoyd){                      // hyller med varer
  float hy=.44, r=floor(w.y/hy), fy=w.y-r*hy; float b=.13+.17*h21(ivec2(int(r)+int(s*311.),int(floor(w.x/1.2)))); float kx=floor(w.x/b); float h=h21(ivec2(int(kx),int(r)+int(s*917.))), h2=h21(ivec2(int(kx)+77,int(r)));
  if(w.y>hoyd) return vec3(-1.); if(fy<.035) return vec3(.62,.61,.59); float t=.20+.19*h; if(fy>t||h2<.10) return vec3(.10,.095,.09);
  float hg=h21(ivec2(int(floor(w.x/.9)),int(r)+int(s*433.))); vec3 c=.5+.5*cos(6.2832*(vec3(.0,.18,.36)+hg*.9+s+h*.08)); c=mix(vec3(.30+.5*h),c,.12+.30*step(.80,h2)); float kant=smoothstep(0.,.02,min(w.x-kx*b,b-w.x+kx*b)); return c*c*(.35+.6*h)*mix(.45,1.,kant); }
vec3 klaer(vec2 w, float s, float hoyd){                    // klesstativ
  float b=.075, k=floor(w.x/b), h=h21(ivec2(int(k),int(s*733.))), g=h21(ivec2(int(floor(w.x/.62)),int(s*211.))), l=hoyd-.55-.42*g-.10*h;
  if(abs(w.y-hoyd)<.014) return vec3(.42); if(w.y>hoyd-.05||w.y<l||fract(w.x/1.9)<.10) return vec3(-1.);
  vec3 c=g<.26?vec3(.035,.038,.045):g<.42?vec3(.07,.10,.17):g<.55?vec3(.46,.42,.36):g<.68?vec3(.24,.25,.26):g<.80?vec3(.62,.61,.58):g<.90?vec3(.20,.055,.055):vec3(.13,.17,.13); float x=fract(w.x/b)-.5; return c*(.55+.6*h)*(1.-2.2*x*x); }
vec3 rom(vec3 q, vec3 d, vec3 B, float s, int type, float dim){
  vec3 iv=1./(abs(d)+1e-4)*sign(d+1e-6); vec3 t3=(step(0.,d)*B-q)*iv; float t=min(t3.x,min(t3.y,t3.z)); vec3 h=q+d*t; vec3 c; float ne=1.-h.z/B.z;
  if(type>0){ float but=fract(s*23.71);                                                // butikk (1) og kontor (2)
    float tm=((type==1?3.2+1.6*fract(s*5.1):2.0)-q.z)/max(d.z,1e-3); vec3 m=q+d*tm; float lys=.62+.25*ne;
    if(tm<t){ if(type==1&&h21(ivec2(int(floor(m.x/1.9)),int(s*571.)))>.34){ vec3 v=but<.42?varer(m.xy,s+.31,1.42):but<.76?klaer(m.xy,s+.31,1.36):vec3(-1.); if(v.x>=0.) return v*.95*dim; }
      if(type==1&&but>=.76){ vec2 mm=vec2(fract(m.x/1.7)*1.7-.85,m.y); if(abs(mm.y-.74)<.022&&abs(mm.x)<.42) return vec3(.36,.24,.14)*dim; if(mm.y<.72&&abs(mm.x)<.028) return vec3(.05)*dim; float st=abs(abs(mm.x)-.60); if((mm.y<.86&&mm.y>.42&&st<.035)||(abs(mm.y-.44)<.02&&st<.17)||(mm.y<.44&&abs(st-.15)<.016)) return vec3(.10,.075,.055)*dim; if(length((m.xy-vec2(floor(m.x/1.7)*1.7+.85,1.95))*vec2(1.,1.25))<.15) return vec3(3.0,2.1,1.2)*dim; if(abs(mm.x)<.006&&mm.y>2.05) return vec3(.03)*dim; }
      if(type==2){ float g=h21(ivec2(int(floor(m.x/1.5)),int(s*571.))); vec2 mm=vec2(fract(m.x/1.5)*1.5-.75,m.y); if(g>.3&&mm.y<.74&&mm.y>.70) return vec3(.42,.36,.29)*dim; if(g>.45&&abs(mm.x)<.30&&abs(mm.y-.99)<.18) return (g>.8?vec3(.35,.5,.62):vec3(.025))*dim; if(g>.3&&abs(mm.x+.1)<.22&&mm.y<1.05&&mm.y>.3) return vec3(.05,.052,.06)*dim; } }
    if(t==t3.y){ if(d.y>0.){ vec2 g=abs(fract(h.xz/vec2(1.8,2.4))-.5); return (g.x<.33&&g.y<.13?vec3(2.6,2.6,2.55):vec3(.50))*dim; } return (type==1?vec3(.30,.29,.27):vec3(.17,.18,.20))*lys*dim; }
    vec2 w=t==t3.z?h.xy:vec2(h.z+9.,h.y); c=type==1?vec3(.66,.65,.62):mix(vec3(.60,.60,.58),vec3(.42,.48,.50),step(.6,fract(s*3.7)));
    if(type==1){ vec3 v=but<.42?varer(w,s,2.05):but<.76?klaer(w,s,1.75):vec3(-1.); if(v.x>=0.) c=v; else if(but>=.42){ vec2 k=vec2(fract(w.x/2.6)*2.6-1.3,w.y-(but<.76?2.2:1.75)); float hp=h21(ivec2(int(floor(w.x/2.6)),int(s*97.))); if(but>=.76) c=mix(vec3(.13,.15,.13),vec3(.34,.25,.17),step(.5,fract(s*17.))); if(hp>.35&&abs(k.x)<.62&&abs(k.y)<.26) c=mix(vec3(.07,.075,.085),vec3(.62,.58,.50),fract(hp*7.)); } } else if(abs(fract(w.x/2.4)-.5)<.22&&abs(w.y-1.55)<.42&&fract(s*7.7)>.4) c=mix(vec3(.75),vec3(.30,.36,.34),fract(s*13.)); return c*lys*dim; }
  vec3 vegg=mix(vec3(.72,.62,.48),mix(vec3(.60,.63,.62),vec3(.70,.66,.60),fract(s*7.3)),step(.45,fract(s*3.7)));
  if(t==t3.y) c=d.y>0.?vec3(.86):vec3(.36,.24,.14);
  else { c=vegg; vec2 w=t==t3.z?vec2(h.x,h.y):vec2(h.z+9.,h.y); float r=h21(ivec2(floor(w*vec2(.9,.0)))+int(s*777.)); if(w.y<.8+r*1.3&&r>.42) c=mix(vec3(.16,.10,.07),vec3(.45,.40,.36),fract(r*9.)); if(t==t3.z&&abs(w.x-B.x*.5)<.55&&abs(w.y-1.65)<.36&&fract(s*13.)>.4) c=vec3(.25,.33,.38)*(.6+fract(s*31.)); }
  vec3 lp=vec3(B.x*.5,B.y-.35,B.z*.45); float ld=distance(h,lp); return c*(.20+1.25/(1.+ld*ld*.9))*dim;
}
struct Fas{ vec3 a; float r; vec3 n; vec3 e; float m; float w; };
Fas fasade(vec3 V){                                  // V: retning fra kamera i veggens rom (langs, opp, inn)
  float u=vV.x, v=vV.y, L=vV.z, vm=v-vV.w, top=mix(vTp.x,vTp.y,clamp(u/L,0.,1.)), gate=vTp.z, et=vTp.w; int st=int(vSt.x+.5); float s=vSt.y;
  bool kj=st==7; int kf=0; vec4 k0=vec4(0.),k1=k0,k2=k0,k3=k0; if(kj){ int ki=int(s+.5)*4; k0=uKj[ki]; k1=uKj[ki+1]; k2=uKj[ki+2]; k3=uKj[ki+3]; kf=int(k3.z+.5); }   // kjente bygg: oppskrift fra kjente.js
  vec2 fw=vec2(fwidth(u),fwidth(v)); Fas o; o.e=vec3(0.); o.m=0.; o.w=0.; float s2=fract(s*57.31), s3=fract(s*191.7);
  float lag; vec3 farge=vec3(1.); float ma=1.6;
  if(kj){ bool ned=v<k1.z; lag=ned?k1.y:k1.x; farge=up(ned?k0.y:k0.x); }
  else if(st==0){ lag=s2<.62?0.:1.; farge=panelfarge(s); ma=lag<.5?1.35:1.5; }
  else if(st==1){ lag=s2<.30?0.:s2<.55?5.:s2<.75?2.:4.; farge=lag<.5?panelfarge(fract(s*3.)):lag<5.5&&lag>4.5?mix(vec3(.72,.66,.55),vec3(.70,.72,.72),s3):vec3(1.); }
  else if(st==2){ lag=s2<.28?4.:s2<.50?2.:s2<.62?3.:s2<.85?7.:5.; farge=lag>6.5?mix(vec3(.10,.11,.12),vec3(.60,.61,.62),step(.45,s3)):lag==5.?vec3(.66,.64,.60):vec3(1.); }
  else if(st==3){ lag=s2<.8?6.:4.; farge=s3<.35?vec3(.55,.57,.58):s3<.55?vec3(.20,.26,.33):s3<.75?vec3(.62,.58,.48):s3<.9?vec3(.33,.07,.05):vec3(.16,.23,.18); }
  else if(st==4){ lag=1.; farge=panelfarge(s); }
  else if(st==5){ lag=0.; farge=vec3(.80,.80,.77); }
  else { lag=s2<.45?2.:s2<.75?5.:4.; farge=lag==5.?vec3(.68,.64,.55):vec3(1.); }
  float mu=lag==2.||lag==3.?1.25:lag==4.?.42:lag==6.?.62:lag>4.5?.4:ma*.62; vec2 tu=vec2(u,-v)*mu; vec3 tx=texture(tFas,vec3(tu,lag)).rgb, tn=texture(tFasN,vec3(tu,lag)).rgb;
  float lum=dot(tx,vec3(.3,.6,.1)); tx*=tx;
  if(lag<1.5) o.a=farge*mix(.62,1.12,smoothstep(lag<.5?.06:.45,lag<.5?.26:.78,lum)); else if(lag>4.5) o.a=farge*(.72+.5*lum); else if(kj) o.a=farge*clamp(lag==4.?.5+.96*lum:.35+1.85*lum*(lag==2.?1.:1.6),.25,1.3); else o.a=tx*farge*1.15;
  o.r=mix(.55,.9,tn.b); float ns=lag==6.?2.6*(1.-.85*smoothstep(.018,.06,max(fw.x,fw.y))):1.7;   // bølgeplater på avstand ville ellers gitt moaré
  o.n=vec3((tn.x-.5)*ns,(tn.y-.5)*ns,1.); if(lag==7.){ vec2 pl=abs(fract(vec2(u/1.2,v/.8))-.5); o.a*=1.-.6*max(1.-smoothstep(0.,.012+fw.x,.5-pl.x),1.-smoothstep(0.,.018+fw.y,.5-pl.y)); o.r=.45; }
  o.a*=1.-.22*vn(vec2(u*.35,v*.16+s*40.))*smoothstep(0.,6.,top-v); if(v<.35&&st!=3){ o.a=mix(vec3(.30,.30,.30)*(.72+.45*vn(vec2(u*.9,v*1.3+s*7.)))*(.9+.2*vn(vec2(u*23.,v*23.))),o.a,smoothstep(.30,.36,v)); o.n=vec3(0.,0.,1.); }
  if(st==0&&u<.12||st==0&&u>L-.12){ o.a=vec3(.70,.70,.67); o.n=vec3(0.,0.,1.); }
  // --- vindusinndeling ---
  float H=vSt.w, fh=clamp(H/et,2.5,4.2); if(st==2) fh=max(3.1,min(4.,H/et));   // samme regler som apninger() i detalj.js
  if(st==5) fh=max(5.,top-.5); float fi=max(floor(v/fh),0.), fv=v-fi*fh; if(kj){ fh=k3.x; fi=floor((v-k3.y)/fh); fv=v-k3.y-fi*fh; }
  bool butikk=st==2&&fi<.5&&gate<17.&&L>3.5||kj&&(kf&1)!=0&&v<k3.y&&L>3.5&&gate<26.; if(kj&&butikk){ fi=20.; fv=v; } float bw=kj?(butikk?3.4:k2.x):st==0?2.9+s2:st==1?3.1+s3:st==2?(butikk?3.4:(s3<.5?1.75:2.6)):st==3?5.5:st==5?3.6:2.4;
  float nb=max(1.,floor((L-.5)/bw)); bw=(L-.5)/nb; float bi=floor(clamp((u-.25)/bw,0.,nb-.01)), bu=u-.25-(bi+.5)*bw;
  vec2 hs; float my; float h1=hx(bi,fi), h2=hx(bi+50.,fi), h3=hx(bi,fi+70.);
  float finnes=1.; bool port=false, dor=false, balk=false;
  if(st==0){ hs=h1<.25?vec2(.42,.55):h1<.7?vec2(.62,.62):vec2(.95,.62); my=1.52; finnes=step(.20,h2); }
  else if(st==1){ hs=h1<.4?vec2(.62,.66):h1<.8?vec2(1.0,.68):vec2(.45,1.05); my=h1<.8?1.55:1.15; finnes=step(.08,h2); if(vDor.y>.5&&fi>.5&&mod(bi+floor(s*9.),2.)<.5){ balk=true; hs=vec2(.95,1.04); my=1.12; finnes=1.; } }
  else if(st==2){ if(butikk){ hs=vec2(bw*.5-.07,1.32); my=1.62; } else { hs=vec2(min(bw*.5-.16,1.1),.74); my=1.72; } }
  else if(st==3){ port=fi<.5&&gate<30.&&h1<.30&&H>4.4; if(port){ hs=vec2(1.9,1.9); my=1.9; } else { hs=vec2(1.7,.45); my=min(H-1.1,fh*.5+1.2); if(fi>.5||h2<.45) finnes=0.; } }
  else if(st==4){ port=gate<22.||vDor.x>=0.; float nq=max(1.,floor(L/2.9)); bw=L/nq; bi=floor(clamp(u/bw,0.,nq-.01)); bu=u-(bi+.5)*bw; hs=vec2(1.22,1.05); my=1.06; finnes=fi<.5&&vDor.x>=0.&&bw>2.7?1.:0.; port=true; }
  else if(st==5){ hs=vec2(.42,1.25); my=2.9; finnes=h2<1.?1.:0.; }
  else if(kj){ if(butikk){ hs=vec2(bw*.5-.07,1.32); my=1.62; } else if((kf&64)!=0&&v<k3.y){ port=hx(bi,30.)<.6; finnes=port?1.:0.; hs=vec2(min(1.6,bw*.5-.3),1.45); my=1.45; fi=0.; fv=v; h1=hx(bi,0.); h2=hx(bi+50.,0.); h3=hx(bi,70.); } else { hs=k2.yz; my=k2.w; finnes=fi>-.5&&fi<k3.w-.5&&((kf&16)==0||h2>.35)?1.:0.; } }
  else { hs=vec2(min(bw*.5-.18,.95),.80); my=1.70; finnes=step(.05,h2); }
  if(!butikk&&!kj&&st!=4&&bw<hs.x*2.+.35) hs.x=max(.3,bw*.5-.2);
  vec2 q=vec2(bu,fv-my); float tk=min(mix(vTp.x,vTp.y,clamp((u-bu-hs.x)/L,0.,1.)),mix(vTp.x,vTp.y,clamp((u-bu+hs.x)/L,0.,1.))); if(v-fv+my+hs.y+(kj?.06:.22)>tk||L<1.3) finnes=0.;
  // --- dør ---
  if(kj){ if(vDor.x>=0.&&!butikk&&v<2.7&&abs(vDor.x-(.25+(bi+.5)*bw))<bw*.5){ finnes=1.; dor=true; port=false; hs=vec2(.52,1.08); my=1.12; q=vec2(u-vDor.x,v-my); } }
  else if(vDor.x>=0.&&st!=4&&st!=3&&fi<.5){ if(abs(u-.25-(bi+.5)*bw-0.)<bw*.5&&abs(vDor.x-(.25+(bi+.5)*bw))<bw*.5&&!butikk) { finnes=1.; dor=true; hs=vec2(.52,1.08); my=1.12; q=vec2(u-vDor.x,fv-my); } }
  o.a*=mix(.62,1.,smoothstep(-.1,.75,top-v)); { float sp=smoothstep(1.1,.2,vm+.5*vn(vec2(u*1.7,s*31.)))*(gate<14.?.42:.22); o.a=mix(o.a,vec3(.20,.185,.165),sp*(.5+.5*vn(vec2(u*7.,v*9.)))); }   // skygge under takutstikk, søle nederst
  if(finnes>.5&&q.y<-hs.y&&!port){ float rx=(abs(q.x)-hs.x+.03)*22., ren=exp(-rx*rx)*.8+.35*step(abs(q.x),hs.x)*vn(vec2(u*17.,s*77.)); o.a*=1.-(st==0?.22:.42)*ren*smoothstep(-hs.y-.95,-hs.y,q.y)*(.35+.65*vn(vec2(u*31.,v*1.3))); }                         // striper under vinduene
  if(kj&&!butikk&&!port&&!dor){ bool et=fi>-.5&&fi<k3.w-.5; if((kf&2)!=0&&et&&abs(q.y)<hs.y+.06&&u>.2&&u<L-.2&&finnes>.5){ o.a=up(k0.z); o.n=vec3(0.,0.,1.); o.r=.45; }
    if((kf&4)!=0&&finnes>.5&&abs(q.y)<hs.y&&bu>hs.x+.05&&bu<hs.x+.55){ float f=hx(bi+90.,fi); o.a=f<.2?vec3(.60,.40,.04):f<.4?vec3(.03,.09,.34):f<.55?vec3(.34,.04,.03):f<.7?vec3(.12,.27,.09):vec3(.06,.07,.09); o.n=vec3(0.,0.,1.); o.r=.35; } }
  if(kj&&(kf&32)!=0&&abs(bu)>bw*.5-.30&&v<top-.3){ o.a=up(k0.y); o.n=vec3(0.,0.,1.); }
  vec3 veggA=o.a;
  if(finnes>.5){
    bool mur=lag>1.5&&st!=2; float listB=kj?(k1.x<1.5?.10:.05):st==0||st==5?.11:st==1&&lag<.5?.09:mur?0.:.04; float ut=rekt(q,hs+listB,fw), inn=rekt(q,hs,fw); vec3 list=kj?(butikk?vec3(.06,.065,.07):up(k0.w)):st==0?(s<.17||s>.75&&s<.84?vec3(.12,.12,.13):vec3(.74,.74,.71)):st==2?vec3(.06,.065,.07):vec3(.55,.55,.54);
    o.a=mix(o.a,list*(1.-.25*step(hs.y,q.y)),ut); o.n=mix(o.n,vec3(0.,0.,1.),ut); o.r=mix(o.r,.55,ut);
    float snok=rekt(q-vec2(0.,-hs.y-.02-.03*vn(vec2(u*5.,fi))),vec2(hs.x+listB,.045),fw); o.a=mix(o.a,vec3(.88,.91,.95),snok*(dor||port||butikk||balk?0.:1.)*smoothstep(30.,60.,distance(vVP,uKam)));
    if(port){ vec3 pf=st==4?vec3(.62,.62,.60):mix(vec3(.50,.51,.52),vec3(.25,.30,.36),step(.5,h3)); float ril=abs(fract(q.y/.5)-.5); o.a=mix(o.a,pf*(1.-.45*(1.-smoothstep(0.,.03+fw.y,.5-ril))),inn); o.r=mix(o.r,.5,inn); if(h3>.55&&st==3){ float vd=rekt(q-vec2(0.,-.35),vec2(hs.x*.85,.18),fw)*inn; o.e+=vec3(1.,.86,.62)*vd*.8*step(.3,h2); o.a*=1.-vd*.8; } }
    else {
      float dyb=st==0?.07:mur?.20:butikk?.10:.15; vec2 kk=V.xy/max(V.z,.08), pq=q+kk*dyb; float gl=inn*rekt(pq,hs-.045,fw);
      { vec2 tt=(sign(kk)*hs-q)/(kk+sign(kk)*1e-5+1e-7); float tr=min(tt.x,tt.y), rev=inn*(1.-smoothstep(dyb*.96,dyb,tr)); bool sd=tt.x<tt.y; vec3 ra=(st==0||lag<.5?list:veggA)*(sd?.62:kk.y>0.?.30:.8)*(1.-.45*tr/dyb); if(!sd&&kk.y<0.&&!dor&&!butikk) ra=mix(ra,vec3(.80,.84,.90),.8); if(!dor){ o.a=mix(o.a,ra,rev); o.n=mix(o.n,sd?vec3(-sign(kk.x),0.,.35):vec3(0.,-sign(kk.y),.35),rev); o.r=mix(o.r,.8,rev); } }
      if(dor){ vec3 df=s3<.4?vec3(.30,.05,.04):s3<.7?vec3(.10,.13,.17):vec3(.55,.54,.50); o.a=mix(o.a,df,inn); o.n=mix(o.n,vec3(0.,0.,1.),inn); gl=inn*rekt(q-vec2(0.,.45),vec2(.26,.38),fw); if(st!=0) gl=inn*rekt(q,hs-vec2(.09,.10),fw); }
      else { vec2 sp=butikk?vec2(9.):st==0?vec2(hs.x>.8?hs.x*.5:9.,.01):st==5?vec2(.01,.4):vec2(hs.x>.8?hs.x*.45:9.,9.); 
        float spr=max(sp.x<8.?1.-smoothstep(.022,.022+fw.x,abs(abs(pq.x)-(sp.x<.02?0.:sp.x))):0.,(st==0&&h1<.7&&s3<.45)?1.-smoothstep(.016,.016+fw.y,abs(pq.y-hs.y*.25)):0.); o.a=mix(o.a,list*.75,inn*(1.-gl)); gl*=1.-spr*.95; }
      // belysning i rommet
      float p=kj&&!butikk?k1.w:kj?.88:st==0?.50:st==1?.46:st==2?(butikk?.88:.26):st==3?.35:st==5?0.:.22; float romId=(st==2||(kf&8)!=0)&&!butikk?hx(floor(bi/3.),fi+9.):butikk?hx(floor(bi/3.),3.):h3; bool paa=romId<p||(dor&&st==0&&h1<.6);
      int ty=butikk?1:st==2||st==3||st==6||(kf&8)!=0?2:0; vec3 B=vec3(butikk?bw*2.:max(bw,2.6),fh-.25,butikk?9.:ty==2?6.:3.8);
      vec3 q0=vec3(clamp(pq.x+B.x*.5,.02,B.x-.02),clamp(fv+V.y/max(V.z,.08)*dyb,.02,B.y-.02),.0);
      float ls=fract(romId*91.7+h1); vec3 lf=ty>0?mix(vec3(1.,.93,.82),vec3(.90,.96,1.),step(.62,ls)):mix(vec3(1.,.60,.27),vec3(1.,.74,.46),ls);
      vec3 rc=rom(q0,normalize(V+vec3(0.,0.,1e-3)),B,romId+s,ty,1.); 
      if(ty==0){ float gb=.16+.30*h2, g=smoothstep(hs.x-gb*hs.x*2.-.03,hs.x-gb*hs.x*2.+.03,abs(pq.x)+.02*sin(pq.y*3.)); vec3 gf=mix(vec3(.85,.80,.72),vec3(.75,.42,.28),step(.72,s3))*(.72+.28*sin(pq.x*62.+3.*vn(pq*5.))); if(h2>.82) g=1.; rc=mix(rc,gf*.42,g*.93); }
      else if(!butikk&&h2>.55){ float pb=step(hs.y-(h2-.55)*3.*hs.y,pq.y)*(.62+.38*step(.35,fract(pq.y*18.))); rc=mix(rc,vec3(.62)*.6,pb); }
      vec3 em=paa?rc*lf*(butikk?1.25:ty==2?.95:1.35)*(.65+.7*h1):vec3(.004,.006,.010)+rc*.010;
      if((kf&128)!=0){ vec2 g=abs(fract(pq/vec2(.54,.475)+.5)-.5), rt=floor(pq/vec2(.54,.475)+.5)+vec2(bi*7.,fi*5.); float sm=h21(ivec2(rt)+int(s*31.)), gr=1.-(1.-smoothstep(.035,.035+fw.x*1.6,.5-g.x))*.8; gr*=1.-(1.-smoothstep(.04,.04+fw.y*1.8,.5-g.y))*.8; float rad=hx(floor(bi/4.),fi+3.); paa=rad<p; vec3 lys=mix(vec3(1.,.62,.27),vec3(.95,.93,.80),step(.55,fract(rad*37.)));   // fabrikkglass: matte ruter, noen skitne eller byttet
        em=paa?lys*(.16+.34*vn(vec2(u*.23,fi*9.+s)))*(.45+.75*sm)*(sm<.08?.12:1.)*(.8+.3*q.y/hs.y):vec3(.006,.009,.015); em*=gr; }
      // adventsstjerne og sjuarmet stake
      if((st<2||kj&&ty==0&&(kf&128)==0)&&!dor&&h2<.82&&hs.x>.5){ float jx=hx(bi+9.,fi+33.); vec2 z=pq-vec2(0.,.18); if(jx<.13){ float an=atan(z.x,z.y), rr=length(z)*(1.+.42*cos(an*5.)*-1.); float sj=1.-smoothstep(.17,.19+fw.x,rr*.82); em=mix(em,vec3(2.6,.92,.22)*(.75+.5*cos(an*5.)),sj); } 
        else if(jx<.42){ vec2 k=pq-vec2(0.,-hs.y+.12); float i=floor(clamp(k.x/.095+3.5,0.,6.)); vec2 lp=vec2((i-3.)*.095,.31-.030*(i-3.)*(i-3.)*.72); float fl=exp(-dot(k-lp,k-lp)/(.00042+fw.x*fw.x*.5)); em+=vec3(5.,2.5,.9)*fl/(1.+fw.x*fw.x*900.); float bue=abs(k.y+.02-(.29-.030*pow(k.x/.095,2.)*.72)); em*=1.-.75*(1.-smoothstep(.008,.014+fw.y,bue))*step(abs(k.x),.31)*step(0.,k.y); } }
      o.a=mix(o.a,vec3(.012),gl); o.r=mix(o.r,.06,gl); o.n=mix(o.n,vec3((h1-.5)*.012,(h2-.5)*.012,1.),gl); o.e+=em*gl; o.w=gl;
      if(st==5) o.e+=vec3(1.,.62,.30)*.55*gl*(.6+.4*vn(pq*4.));
    }
  }
  if(butikk){ float bd=smoothstep(3.02,3.05,v)*(1.-smoothstep(3.52,3.55,v)); o.a=mix(o.a,vec3(.05,.055,.06),bd*.0); }
  float sl=.10+.30*vn(vec2(u*1.3,s*9.))+.10*vn(vec2(u*6.,s*3.)), sn=smoothstep(sl+.05+fw.y,sl-.03,vm)+.25*smoothstep(sl+.6,sl,vm)*vn(vec2(u*9.,v*9.)); o.a=mix(o.a,vec3(.86,.89,.94),sn*.85*(1.-o.w)); 
  return o;
}`;
export function lagBygg(bygg, fas, fasN, ter) {
  const K = new Map(), T = new Map(), C = 256, vegger = [], lys = [], G = new THREE.Group();
  const pk = (M, x, z) => { const k = Math.floor(x / C) + ',' + Math.floor(z / C); if (!M.has(k)) M.set(k, { p: [], n: [], a: [], b: [], c: [], d: [], t: [] }); return M.get(k); };
  const pk2 = (x, z) => { const k = Math.floor(x / C) + ',' + Math.floor(z / C); if (!BK.has(k)) BK.set(k, new Nett()); return BK.get(k); };
  const rnd = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const BK = new Map(); for (const b of bygg) {
    b.S = moholmen(b, rnd(...b.c)); const kj = b.kj = kjent(b); if (kj && !b.egen) b.s = 7; b.W = []; b.H = Math.max(...b.d.map(d => { let a = 1e9, m = -1e9; for (const R of d.v) for (const p of R) { a = Math.min(a, p[2]); m = Math.max(m, p[2]); } return (d.k ? a + (m - a) * .22 : m) - b.g; }));
    const [cx, cz] = b.c, s = b.S, w = pk(K, cx, cz), t = pk(T, cx, cz); let best = null;
    b.d.forEach((d, i) => d.v.forEach((R, j) => R.forEach((p, k) => { const q = R[(k + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), g = d.g[j][k]; if (L > 2.2 && Math.min(p[2], q[2]) - b.g > 2.1) { const sc = kj ? (kj.dor !== undefined && likt(retning(-(q[1] - p[1]), q[0] - p[0]), kj.dor) ? -L : 1e6) : g - Math.min(L, 8) * .3 - (b.s === 4 && L > 2.7 && L < 7.5 ? 8 : 0); if (!best || sc < best.sc) best = { sc, i, j, k, L, p, q, g }; } })));
    b.d.forEach((d, i) => {
      d.v.forEach((R, j) => R.forEach((p, k) => {
        const q = R[(k + 1) % R.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz); if (L < .05) return;
        const tx = dx / L, tz = dz / L, nx = -tz, nz = tx, t0 = p[2] - b.g, t1 = q[2] - b.g, bn = b.b - b.g, g = d.g[j][k];
        if (kj?.usynlig) { vegger.push([p[0], p[1], q[0], q[1], b.g + 1]); b.W.push({ x: p[0], y: b.g, z: p[1], L }); return; } vegger.push([p[0], p[1], q[0], q[1], Math.max(p[2], q[2])]); if (b.egen) return; const vk = kj && veggtype(kj, retning(nx, nz), L, Math.max(t0, t1));   // veggene tegnes i egen fil
        let du = -1; if (best && best.i === i && best.j === j && best.k === k) { const bw = 2.9, nb = Math.max(1, Math.floor((L - .5) / bw)); du = .25 + (Math.floor(nb * (.2 + .6 * s)) + .5) * (L - .5) / nb;
          if (b.s < 3 || b.s > 5 || (b.s === 3 && s > .3)) lys.push({ x: p[0] + tx * du + nx * .5, y: b.g + 2.5, z: p[1] + tz * du + nz * .5, f: b.s === 0 ? [1, .60, .28] : [1, .80, .55], i: b.s === 0 ? 7 : 11, r: 9 }); }
        if (du >= 0 && vk) { if (kj.dor === undefined || vk.fl & FL.BUTIKK) { du = -1; if (kj.dor === undefined) lys.pop(); } else { const nb = Math.max(1, Math.floor((L - .5) / vk.bw)); du = .25 + (Math.floor(nb / 2) + .5) * (L - .5) / nb; const l = lys[lys.length - 1]; l.x = p[0] + tx * du + nx * .5; l.z = p[1] + tz * du + nz * .5; } }
        if ((b.s === 2 && g < 17 || vk && vk.fl & FL.BUTIKK && g < 26) && L > 3.5 && t0 > 3) for (let u = Math.min(L / 2, 2.6); u < L; u += 5.6) lys.push({ x: p[0] + tx * u + nx * 1.1, y: b.g + 2.2, z: p[1] + tz * u + nz * 1.1, f: [1, .86, .68], i: 9, r: 10 });
        else if (b.s === 3 && g < 40 && L > 14) lys.push({ x: p[0] + dx / 2 + nx * .7, y: b.g + Math.min(5.5, t0 - .5), z: p[1] + dz / 2 + nz * .7, f: [1, .78, .5], i: 60, r: 20, kj: 1 });
        const vg = { x: p[0], y: b.g, z: p[1], tx, tz, nx, nz, L, t0, t1, g, du, del: i, k: d.k, balk: false, kj: vk || null }; if (L > .6) b.W.push(vg); if (b.s === 1 && b.n > 1 && L > 8 && nz + nx * -.35 > 0 && s * 7.7 % 1 > .25 && !skjult(b, vg, 1, 2.6)) { vg.balk = true; for (const a of apninger(b, vg)) if (a.balk) balkong(pk2(cx, cz), b, vg, a); }
        const V = [[p[0], b.b, p[1], 0, bn], [q[0], b.b, q[1], L, bn], [q[0], q[2], q[1], L, t1], [p[0], b.b, p[1], 0, bn], [q[0], q[2], q[1], L, t1], [p[0], p[2], p[1], 0, t0]];
        const mark = (x, z) => ter.bakke(x + nx * .6, z + nz * .6) - b.g, m0 = mark(p[0], p[1]), m1 = mark(q[0], q[1]);   // bakken utenfor veggen, så snøen legger seg riktig i skrånende terreng
        for (const v of V) { w.p.push(v[0], v[1], v[2]); w.n.push(nx, 0, nz); w.a.push(v[3], v[4], L, v[3] ? m1 : m0); w.b.push(t0, t1, g, Math.max(1, b.n)); w.c.push(b.s, vk ? vk.nr : s, b.a, b.H); w.d.push(du, vg.balk ? 1 : 0); w.t.push(tx, 0, tz); }
      }));
      const tri = (a, b_, c, ty) => { const ux = b_[0] - a[0], uy = b_[1] - a[1], uz = b_[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); for (const v of [a, b_, c]) { t.p.push(...v); t.n.push(...n); t.b.push(ty, s, b.s, 0); } };
      const sno = d.k ? .20 + .10 * s : .16, ned = d.k ? .16 : 0;
      if (!kj?.usynlig) for (const f of d.t) {
        const pts = f.map(R => R.map(p => new THREE.Vector2(p[0], p[1]))), al = f.flat(); let ix; try { ix = THREE.ShapeUtils.triangulateShape(pts[0], pts.slice(1)); } catch { continue; }
        for (const [i0, i1, i2] of ix) { const A = al[i0], B = al[i1], D = al[i2]; if (!A || !B || !D) continue; const cr = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); const [a, e, c] = cr < 0 ? [A, B, D] : [A, D, B]; tri([a[0], a[2] + sno, a[1]], [e[0], e[2] + sno, e[1]], [c[0], c[2] + sno, c[1]], 0); if (d.k) tri([a[0], a[2] - ned, a[1]], [c[0], c[2] - ned, c[1]], [e[0], e[2] - ned, e[1]], 2); }
        if (d.k) f.forEach(R => R.forEach((p, k) => { const q = R[(k + 1) % R.length]; if (Math.hypot(q[0] - p[0], q[1] - p[1]) < .02) return; for (const [lo, hi, ty] of [[-ned, .02, 1], [.02, sno, 0]]) { const a = [p[0], p[2] + lo, p[1]], e = [q[0], q[2] + lo, q[1]], c = [q[0], q[2] + hi, q[1]], g = [p[0], p[2] + hi, p[1]]; tri(a, e, c, ty); tri(a, c, g, ty); } }));
      }
      const boks = (P, y0, h, ty) => { let ar = 0; P.forEach((p, k) => { const q = P[(k + 1) % 4]; ar += p[0] * q[1] - q[0] * p[1]; }); if (ar > 0) P = [...P].reverse(); P.forEach((p, k) => { const q = P[(k + 1) % 4], a = [p[0], y0, p[1]], e = [q[0], y0, q[1]], c = [q[0], y0 + h, q[1]], g = [p[0], y0 + h, p[1]]; tri(a, e, c, ty); tri(a, c, g, ty); }); const y = y0 + h + .12, o = P.map(p => [p[0], y, p[1]]); tri(o[0], o[1], o[2], 0); tri(o[0], o[2], o[3], 0); P.forEach((p, k) => { const q = P[(k + 1) % 4], a = [p[0], y - .12, p[1]], e = [q[0], y - .12, q[1]]; tri(a, e, [q[0], y, q[1]], 0); tri(a, [q[0], y, q[1]], [p[0], y, p[1]], 0); }); };
      if (!kj?.usynlig) for (const e of d.e || []) boks(e.slice(0, 4), d.t[0][0][0][2], e[4], 3);
      if (d.k === 1 && (b.s === 0 || kj?.pipe) && i === 0 && b.a > 60) { let hy = null; for (const p of d.t[0][0]) if (!hy || p[2] > hy[2]) hy = p; const m = [hy[0] * .62 + cx * .38, hy[1] * .62 + cz * .38], r = .32; boks([[m[0] - r, m[1] - r], [m[0] + r, m[1] - r], [m[0] + r, m[1] + r], [m[0] - r, m[1] + r]], hy[2] - 1, 1.9, 4); }
    }); if (kj?.pynt) pynt(kj, pk2(cx, cz), b, lys);
  }
  const arr = b => { const d = piksler(b), n = 512, o = new Uint8Array(n * n * 4 * 8); for (let l = 0; l < 8; l++) for (let y = 0; y < n; y++) { const s = ((l >> 2) * n + y) * b.width * 4 + (l & 3) * n * 4; o.set(d.subarray(s, s + n * 4), (l * n + y) * n * 4); } const t = new THREE.DataArrayTexture(o, n, n, 8); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return slippData(t); };
  const uniforms = { tFas: { value: arr(fas) }, tFasN: { value: arr(fasN) }, uKj: { value: uKj } };
  const mv = koble(new THREE.MeshStandardMaterial({ roughness: 1 }), {
    navn: 'fasade', uniforms, vpars: 'attribute vec4 aV,aTp,aSt; attribute vec2 aDor; attribute vec3 aT; varying vec4 vV; flat varying vec4 vTp, vSt; flat varying vec3 vT; flat varying vec2 vDor;',
    vert: 'vV=aV; vTp=aTp; vSt=aSt; vT=aT; vDor=aDor;', pars: FAS + 'Fas gF; vec3 gN;',
    kart: `{ gN=vec3(-vT.z,0.,vT.x); vec3 d=normalize(vVP-uKam); gF=fasade(vec3(dot(d,vT),d.y,-dot(d,gN))); diffuseColor.rgb=gF.a; }`, rough: 'roughnessFactor=gF.r;',
    normal: 'normal=normalize((viewMatrix*vec4(normalize(vT*gF.n.x+vec3(0.,1.,0.)*gF.n.y+gN*gF.n.z),0.)).xyz);', emis: 'totalEmissiveRadiance+=gF.e;',
    ao: 'mix(flateD(vVP.xz+gN.xz*2.2).z*.62,1.,smoothstep(0.,14.,vV.y))*(.72+.28*smoothstep(0.,1.3,vV.y))'
  });
  const mt = koble(new THREE.MeshStandardMaterial({ roughness: .9 }), {
    navn: 'tak', vpars: 'attribute vec4 aTp; flat varying vec4 vTp;', vert: 'vTp=aTp;', pars: 'flat varying vec4 vTp; uniform sampler2D tSnoN;', uniforms: { get tSnoN() { return lagBygg.sno; } },
    kart: `{ float t=vTp.x; diffuseColor.rgb=t<.5?mix(vec3(.82,.86,.92),vec3(.92,.94,.97),vn(vVP.xz*1.3)):t<1.5?(vTp.y<.6?vec3(.66,.66,.63):vec3(.06,.06,.065)):t<2.5?vec3(.20,.17,.14):t<3.5?vec3(.42,.44,.46):vec3(.30,.13,.10); }`,
    rough: 'roughnessFactor=vTp.x<.5?.92:.6;', normal: `if(vTp.x<.5){ vec3 q=texture2D(tSnoN,vVP.xz*.22+vVP.y*.1).xyz-.5; normal=normalize(normal+(viewMatrix*vec4(q.x*.9,0.,q.y*.9,0.)).xyz); }`, ao: 'vTp.x>1.5&&vTp.x<2.5?.35:.96'
  });
  const f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  for (const w of K.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(w.p, 3)); g.setAttribute('normal', f(w.n, 3)); g.setAttribute('aV', f(w.a, 4)); g.setAttribute('aTp', f(w.b, 4)); g.setAttribute('aSt', f(w.c, 4)); g.setAttribute('aDor', f(w.d, 2)); g.setAttribute('aT', f(w.t, 3)); const m = new THREE.Mesh(g, mv); m.castShadow = m.receiveShadow = true; G.add(m); }
  for (const w of T.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', f(w.p, 3)); g.setAttribute('normal', f(w.n, 3)); g.setAttribute('aTp', f(w.b, 4)); const m = new THREE.Mesh(g, mt); m.castShadow = m.receiveShadow = true; G.add(m); }
  for (const N of BK.values()) { N.o.fill(0); const m = new THREE.Mesh(N.geo(), detaljMat()); m.castShadow = m.receiveShadow = true; G.add(m); }
  return { gruppe: G, vegger, lys };
}
