// Frostlinjen: våpenmodeller, soldatfigur, partikler og lyd
const DOWN=new V3(0,-1,0),UP=new V3(0,1,0),A1=new V3(),A2=new V3(),A3=new V3(),A4=new V3();
// To-leddet arm eller bein: legger albue/kne der det hører hjemme
function ik(up,lo,S,T,pole,l1,l2){A1.subVectors(T,S);let d=A1.length();const m=(l1+l2)*.999;if(d>m){A1.multiplyScalar(m/d);d=m}const e=A1.clone().divideScalar(d||1),a=(l1*l1-l2*l2+d*d)/(2*d||1),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  A2.copy(pole).addScaledVector(e,-pole.dot(e)).normalize();A3.copy(S).addScaledVector(e,a).addScaledVector(A2,h);up.position.copy(S);up.quaternion.setFromUnitVectors(DOWN,A4.subVectors(A3,S).normalize());lo.position.copy(A3);lo.quaternion.setFromUnitVectors(DOWN,A4.copy(S).add(A1).sub(A3).normalize())}
const zc=(r,r2,h,n=14)=>{const g=cyl(r,r2,h,n);g.rotateX(-Math.PI/2);return g};
const part=(g,x,y,z,c,rx=0,ry=0,rz=0)=>({g,m:mtx(x,y,z,rx,ry,rz),c});
const K=0x2a2c2e,KK=0x17181a,TAN=0x6d6650,BR=0xb08d4a;
const bx=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
function ring(r,r2,l){const s=new THREE.Shape();s.absarc(0,0,r2,0,TAU);const h=new THREE.Path();h.absarc(0,0,r,0,TAU,true);s.holes.push(h);const g=new THREE.ExtrudeGeometry(s,{depth:l,bevelEnabled:false,curveSegments:20});g.translate(0,0,-l/2);return g}
function rail(o,y,z0,z1,side){for(let z=z0;z>z1;z-=.0125)o.push(side?part(bx(.006,.02,.007),side*.028,y,z,KK):part(bx(.021,.007,.007),0,y,z,KK))}
function rifleParts(long){const o=[],hg=long?.36:.27,z=-.17;
  o.push(part(bx(.044,.05,.23),0,.045,-.055,K),part(bx(.036,.012,.23),0,.074,-.055,K),part(bx(.038,.05,.2),0,.002,-.045,K),part(bx(.034,.02,.075),0,-.028,-.075,K));
  o.push(part(bx(.044,.05,hg),0,.045,z-hg/2,long?TAN:K),part(bx(.032,.062,hg),0,.045,z-hg/2,long?TAN:K));rail(o,.083,.05,z-hg+.01);for(const s of[-1,1])rail(o,.045,z-.02,z-hg+.02,s);
  for(let i=0;i<5;i++)for(const s of[-1,1])o.push(part(bx(.002,.008,.03),s*.0225,.03,z-.04-i*.048,KK));
  const b=z-hg;o.push(part(zc(.0095,.0095,long?.26:.14),0,.045,b-(long?.13:.07),KK),part(zc(.0125,.0125,.045,10),0,.045,b-(long?.27:.15),KK));
  o.push(part(zc(.015,.015,.2),0,.03,.15,KK),part(bx(.036,.06,.14),0,.022,.21,long?TAN:K),part(bx(.03,.06,.09),0,-.018,.235,long?TAN:K,.35),part(bx(.036,.13,.022),0,-.005,.29,KK));
  o.push(part(bx(.03,.1,.042),0,-.07,.045,KK,-.32),part(bx(.026,.03,.03),0,-.03,.03,KK),part(bx(.012,.004,.055),0,-.048,-.005,KK),part(bx(.012,.022,.004),0,-.038,-.032,KK),part(bx(.006,.024,.007),0,-.028,-.004,KK,.3));
  o.push(part(bx(.003,.022,.055),.0225,.047,-.06,0x111213),part(bx(.05,.01,.02),0,.07,.06,KK),part(zc(.006,.006,.05,8),.024,.02,-.02,KK,0,Math.PI/2));for(const q of[-.11,.02])o.push(part(zc(.004,.004,.041,8),0,.0,q,0x55585a,0,Math.PI/2));return o}
const magParts=(w,l,col)=>[part(bx(w,.075,l),0,-.03,0,col,.03),part(bx(w,.07,l),0,-.095,-.008,col,.14),part(bx(w,.06,l),0,-.152,-.022,col,.26),part(bx(w+.004,.01,l+.006),0,-.184,-.03,KK,.3),...[-.05,-.1,-.14].map(y=>part(bx(w+.003,.005,l*.8),0,y,-.01,KK,.14)),part(bx(.01,.012,.045),0,.008,0,BR)];
const lens=()=>new THREE.MeshStandardMaterial({color:0x5b7f9a,transparent:true,opacity:.12,roughness:.05,metalness:.9});
const gunMesh=(o)=>{const m=new THREE.Mesh(merge(o),MAT.gun);return m};
// Synlige våpen for spilleren
function makeWeapon(id){const g=new THREE.Group();g.userData={};let o,mag;const u=g.userData;
  if(id=='pistol'){o=[part(bx(.027,.03,.17),0,.002,-.05,KK),part(bx(.03,.115,.047),0,-.058,.04,KK,-.28),part(bx(.012,.004,.05),0,-.04,-.02,KK),part(bx(.012,.03,.004),0,-.027,-.045,KK),part(bx(.006,.02,.006),0,-.022,-.012,K,.3)];
    const s=[part(bx(.028,.032,.185),0,.034,-.05,K),part(zc(.006,.006,.02,10),0,.033,-.148,KK),part(bx(.005,.008,.005),0,.054,-.135,KK),part(bx(.004,.004,.002),0,.055,-.132,0xffffff)];for(const q of[-1,1])s.push(part(bx(.006,.009,.007),q*.0065,.054,.034,KK),part(bx(.003,.003,.002),q*.0065,.055,.038,0xffffff));for(let i=0;i<6;i++)s.push(part(bx(.0295,.024,.003),0,.034,.03-i*.006,KK));
    u.slide=gunMesh(s);g.add(u.slide);mag=[part(bx(.021,.1,.034),0,-.05,0,K,-.28),part(bx(.027,.01,.044),0,-.1,.015,KK,-.28)];u.magPos=new V3(0,-.015,.03);u.sight=.0565;u.R=new V3(0,-.055,.045);u.L=new V3(-.012,-.065,.03);u.muzzle=new V3(0,.033,-.16);u.hip=new V3(.13,-.15,-.42);u.ads=.42}
  else{const L=id=='dmr';o=rifleParts(L);const end=L?-.83:-.61;u.muzzle=new V3(0,.045,end-.01);
    if(L){for(const q of[-.02,-.12])o.push(part(ring(.017,.024,.022),0,.128,q,KK),part(bx(.03,.03,.022),0,.095,q,KK));o.push(part(ring(.0135,.017,.2),0,.128,-.07,K),part(ring(.02,.025,.075),0,.128,-.215,K),part(ring(.018,.0215,.07),0,.128,.06,K),part(cyl(.01,.012,.03),0,.153,-.07,KK),part(cyl(.01,.012,.03),.026,.128,-.07,KK,0,0,-Math.PI/2));for(const s of[-1,1])o.push(part(zc(.005,.006,.2,8),s*.018,.012,-.45,KK));u.sight=.128;u.ads=.2;mag=magParts(.028,.075,K)}
    else{o.push(part(bx(.034,.016,.06),0,.09,-.05,KK),part(bx(.022,.022,.05),0,.1,-.05,KK),part(ring(.0205,.0245,.07),0,.13,-.05,K),part(cyl(.009,.009,.018),.027,.13,-.05,KK,0,0,-Math.PI/2));u.sight=.13;u.ads=.235;mag=magParts(.024,.062,TAN);
      const l=new THREE.Mesh(new THREE.CircleGeometry(.0205,24),lens());l.position.set(0,.13,-.082);g.add(l);
      u.sup=gunMesh([part(zc(.0205,.0205,.17,18),0,.045,end-.065,KK),part(zc(.0212,.0212,.012,18),0,.045,end+.01,K),part(zc(.0212,.0212,.012,18),0,.045,end-.14,K)]);g.add(u.sup)}
    const dot=new THREE.Mesh(new THREE.CircleGeometry(.5,16),new THREE.MeshBasicMaterial({color:0xff2a18,depthTest:false,transparent:true,toneMapped:false}));dot.position.set(0,u.sight,-100);dot.scale.setScalar(.42);dot.renderOrder=9;dot.visible=false;if(!L){g.add(dot);u.dot=dot}
    u.magPos=new V3(0,-.03,-.075);u.R=new V3(0,-.075,.045);u.L=new V3(0,.008,L?-.4:-.33);u.hip=new V3(.125,-.2,-.4)}
  g.add(gunMesh(o));u.mag=gunMesh(mag);u.mag.position.copy(u.magPos);g.add(u.mag);return g}
function gloveGeo(){const c=0x32362f,o=[part(bx(.075,.095,.034),0,-.045,0,c),part(new THREE.CapsuleGeometry(.032,.03,4,10),0,.005,0,c)];for(let i=0;i<4;i++){const x=-.029+i*.0193;o.push(part(new THREE.CapsuleGeometry(.0098,.03,3,8),x,-.1,.007,c,-.5),part(new THREE.CapsuleGeometry(.0094,.024,3,8),x,-.117,.036,c,-1.75))}o.push(part(new THREE.CapsuleGeometry(.0115,.04,3,8),.045,-.045,.022,c,-.6,0,.4),part(bx(.05,.045,.012),0,-.045,-.019,0x4a4e42));return merge(o)}
function sleeveGeo(l,r0,r1){const g=new THREE.CylinderGeometry(r0,r1,l,14,8),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+Math.sin(y*95+Math.sin(a*2)*2)*.045+Math.sin(a*3+y*30)*.03;p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();g.translate(0,-l/2,0);return g}

// ---------- Soldat ----------
let SG;function soldierGeo(){const S=new THREE.SphereGeometry(1,16,12),W=0xffffff,GR=0x6b705c,DK=0x33362f,SK=0xc99a7e,sp=(x,y,z,a,b,c,col)=>({g:S,m:mtx(x,y,z,0,0,0,new V3(a,b,c)),c:col});
  const lim=(l,r0,r1,ex=[])=>merge([{g:sleeveGeo(l,r0,r1),c:W},sp(0,0,0,r0*1.02,r0*1.02,r0*1.02,W),...ex]);
  const vest=[part(bx(.33,.36,.09),0,.3,-.115,GR),part(bx(.33,.38,.07),0,.3,.12,GR),part(bx(.05,.1,.26),-.15,.49,0,GR),part(bx(.05,.1,.26),.15,.49,0,GR),part(bx(.37,.13,.2),0,.2,0,GR)];
  for(let i=0;i<3;i++)vest.push(part(bx(.085,.15,.05),-.1+i*.1,.2,-.18,DK),part(bx(.087,.035,.055),-.1+i*.1,.27,-.182,GR));vest.push(part(bx(.07,.13,.045),.12,.42,-.17,DK),part(cyl(.006,.006,.22,6),.14,.56,-.17,DK),part(bx(.11,.07,.03),-.07,.43,-.17,DK));
  const pack=[part(bx(.3,.42,.17),0,.32,.24,0x8d9284),part(bx(.24,.2,.07),0,.24,.35,0x7c8174),part(new THREE.CapsuleGeometry(.07,.26,4,10),0,.56,.24,0xb9bdb4,0,0,Math.PI/2)];
  return{pelvis:merge([sp(0,.03,0,.17,.13,.125,W),part(bx(.36,.055,.26),0,.09,0,DK),part(bx(.08,.12,.06),.17,.03,.02,DK),part(bx(.07,.1,.07),-.18,.05,.04,DK)]),
   torso:merge([sp(0,.28,0,.185,.27,.125,W),sp(0,.42,0,.215,.13,.125,W),part(cyl(.055,.075,.14,10),0,.57,0,0x8f9488),...vest,...pack]),
   head:merge([sp(0,.1,-.005,.088,.115,.1,SK),sp(0,.055,-.012,.09,.075,.103,0x3a3d38),sp(0,.145,.01,.128,.112,.142,W),part(new THREE.CylinderGeometry(.13,.137,.03,18),0,.115,.01,W),part(bx(.17,.045,.04),0,.12,-.105,0x1a1c1d),part(bx(.05,.06,.05),.12,.08,0,DK),part(bx(.05,.06,.05),-.12,.08,0,DK),part(bx(.012,.1,.02),.1,.03,-.03,DK),part(bx(.012,.1,.02),-.1,.03,-.03,DK),part(bx(.05,.04,.03),0,.19,-.12,DK)]),
   uarm:lim(.29,.068,.056),farm:lim(.25,.055,.042,[sp(0,-.28,0,.042,.055,.036,0x2b2e2a),sp(0,-.315,-.02,.036,.036,.042,0x2b2e2a)]),
   thigh:lim(.44,.098,.074,[part(bx(.05,.15,.12),0,-.2,0,0xd0d3cd)]),shin:lim(.42,.072,.052,[part(bx(.1,.11,.05),0,-.02,-.055,DK),{g:S,m:mtx(0,-.36,0,0,0,0,new V3(.062,.1,.068)),c:DK},part(bx(.095,.075,.26),0,-.425,-.045,0x26251f),part(bx(.1,.025,.27),0,-.465,-.045,0x111111)]),
   gun:merge([part(bx(.042,.07,.26),0,.02,-.05,K),part(bx(.036,.05,.22),0,.03,-.29,0x5a3e2a),part(zc(.009,.009,.3,8),0,.03,-.52,KK),part(zc(.014,.014,.06,8),0,.03,-.66,KK),part(zc(.012,.012,.2,8),0,.055,-.34,KK),part(bx(.03,.1,.04),0,-.05,.05,0x5a3e2a,-.3),part(bx(.036,.09,.22),0,-.015,.2,0x5a3e2a,.12),part(bx(.026,.09,.055),0,-.06,-.1,KK,.2),part(bx(.026,.09,.055),0,-.13,-.125,KK,.42),part(bx(.03,.03,.08),0,.075,-.06,KK),part(bx(.004,.05,.006),0,.065,-.62,KK)])}}
function makeSoldier(){SG??=soldierGeo();const m=(k,p)=>{const q=new THREE.Mesh(SG[k],k=='gun'?MAT.gun:MAT.body);q.castShadow=true;q.receiveShadow=true;p.add(q);return q};
  const root=new THREE.Group(),b={root};b.pelvis=m('pelvis',root);b.torso=m('torso',b.pelvis);b.torso.position.y=.06;b.head=m('head',b.torso);b.head.position.y=.6;b.gun=m('gun',b.torso);
  for(const s of['L','R']){b['ua'+s]=m('uarm',b.torso);b['fa'+s]=m('farm',b.torso);b['th'+s]=m('thigh',root);b['sh'+s]=m('shin',root)}scene.add(root);return b}
const SL=new V3(-.21,.45,0),SR=new V3(.21,.45,0),PA=new V3(-.7,-1,.1),PB=new V3(.8,-1,.2),PK=new V3(0,.1,-1),HP=new V3(),FT=new V3(),GL=new V3(),GR_=new V3();
// crouch 0..1, aim 0..1, move=meter per sekund, dead 0..1
function pose(b,e,dt){const c=e.crouchA,a=e.aimA,D=e.fall,run=smooth(2.6,4.4,e.spd),st=clamp(e.spd*.27,0,.62),ph=e.phase;
  let py=lerp(.93,.52,c)-Math.abs(Math.sin(ph))*.035*Math.min(1,e.spd);if(D)py=lerp(py,.16,D);b.pelvis.position.set(0,py,lerp(0,.1,c));
  b.pelvis.rotation.set(D*e.fdir*1.48,Math.sin(ph)*.1*Math.min(1,e.spd)*(1-a),D*.15*e.froll);
  b.torso.rotation.set(-lerp(lerp(.06,.28,run),.2,c)*(1-D)+e.pitch*.55*a+e.flinch*.3,-.28*a*(1-D),e.leanA*.25);b.head.rotation.set(lerp(.05,-.02,a)+e.pitch*.45*a+run*.2,.28*a+e.look*(1-a),D*e.froll*.5);
  // Våpen: skulderstilt eller i lav beredskap
  b.gun.position.set(lerp(.1,.115,a),lerp(.2,.47,a),lerp(-.24,-.2,a)+e.kick*.05);b.gun.rotation.set(lerp(-.55,0,a)-e.pitch*0+(1-D)*lerp(.0,.2*c,a)+e.kick*.04,lerp(.75,.28,a),lerp(.35,0,a));if(D){b.gun.position.lerp(A1.set(.45,.15,-.25),D);b.gun.rotation.x=lerp(b.gun.rotation.x,1.2,D)}
  b.gun.updateMatrix();GR_.set(0,-.045,.06).applyMatrix4(b.gun.matrix);GL.set(0,.0,-.29).applyMatrix4(b.gun.matrix);if(e.reload>0){const q=Math.sin(clamp(1-e.reload/2.6,0,1)*Math.PI);GL.lerp(A1.set(-.12,.12,-.2),q)}if(D){GL.lerp(A1.set(-.6,.5,.15),D);GR_.lerp(A1.set(.55,.65,-.1),D)}
  ik(b.uaL,b.faL,SL,GL,PA,.29,.3);ik(b.uaR,b.faR,SR,GR_,PB,.29,.3);
  for(const[s,x,o]of[['L',-.105,0],['R',.105,Math.PI]]){const w=ph+o,sw=Math.sin(w)*st,l=Math.max(0,Math.cos(w))*(.09+run*.2)*Math.min(1,e.spd);HP.set(x,py,b.pelvis.position.z);
    FT.set(x*1.15,.09+l,sw*-1+(c*(s=='L'?-.24:.3))*(1-Math.min(1,e.spd)));if(c>.5&&s=='R'&&e.spd<.3)FT.y+=.06;if(D){A1.set(x*(1.5+e.froll*.6),.1,e.fdir*-.0+(e.fdir>0?-.8:.8)*(s=='L'?.95:.8));A1.z=-e.fdir*-.82*(s=='L'?1:.86);FT.lerp(A1,D)}ik(b['th'+s],b['sh'+s],HP,FT,PK,.44,.42)}
  e.flinch*=Math.exp(-dt*7);e.kick*=Math.exp(-dt*16)}

// ---------- Partikler ----------
let PT,snowP;const PN=700;const pt=[];let pi=0;
function makeParticles(){const g=new THREE.BufferGeometry();for(const[k,n]of[['position',3],['col',4],['size',1]])g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(PN*n),n).setUsage(THREE.DynamicDrawUsage));
  const mk=(o)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,...o});
  PT=new THREE.Points(g,mk({uniforms:{h:{value:800}},vertexShader:'attribute vec4 col;attribute float size;varying vec4 c;uniform float h;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size*h*projectionMatrix[1][1]*.5/max(.1,-p.z),900.);}',
    fragmentShader:`varying vec4 c;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float a=smoothstep(1.,.1,d+(n(p*7.+c.a*3.)-.5)*.7);if(a<.01||c.a<=0.)discard;gl_FragColor=vec4(c.rgb,a*min(c.a,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`}));PT.frustumCulled=false;PT.renderOrder=5;scene.add(PT);
  const n=5000,a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=Math.random()*40;const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(a,3));
  snowP=new THREE.Points(q,mk({uniforms:{c:{value:new V3()},t:{value:0},w:{value:new V3()},h:{value:800}},vertexShader:'uniform vec3 c,w;uniform float t,h;varying float a;void main(){vec3 p=position;p+=w*t;p.y-=t*(1.1+fract(position.x*7.)*.7);p.x+=sin(t*.9+position.z)*.4;p=mod(p-c,40.)-20.+c;vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;float d=-q.z;gl_PointSize=clamp(.022*h/max(d,.3),1.,9.);a=smoothstep(20.,12.,d)*smoothstep(.3,1.2,d)*.75;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.93,.96,1.,a*smoothstep(.5,.2,d));}'}));snowP.frustumCulled=false;scene.add(snowP);for(let i=0;i<PN;i++)pt.push({l:0})}
function puff(p,v,size,grow,life,col,a,o={}){const q=pt[pi=(pi+1)%PN];Object.assign(q,{x:p.x,y:p.y,z:p.z,vx:v.x,vy:v.y,vz:v.z,s:size,grow,l:life,L:life,c:col,a,g:o.g??0,drag:o.drag??1.5})}
function updParticles(dt){const g=PT.geometry,P=g.attributes.position.array,C=g.attributes.col.array,S=g.attributes.size.array;pt.forEach((q,i)=>{if(q.l<=0){C[i*4+3]=0;S[i]=0;return}q.l-=dt;const k=Math.exp(-q.drag*dt);q.vx=q.vx*k+WIND.x*dt*q.drag*.3;q.vy=q.vy*k-q.g*dt;q.vz=q.vz*k+WIND.z*dt*q.drag*.3;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.s+=q.grow*dt;P[i*3]=q.x;P[i*3+1]=q.y;P[i*3+2]=q.z;C[i*4]=q.c[0];C[i*4+1]=q.c[1];C[i*4+2]=q.c[2];const t=q.l/q.L;C[i*4+3]=Math.max(0,q.a*Math.min(1,t*1.6));S[i]=q.s});for(const k in g.attributes)g.attributes[k].needsUpdate=true}
const WIND=new V3(1.6,0,.7),WHITE=[.86,.9,.96],GREY=[.35,.35,.35],DUST=[.5,.48,.44],FIRE=[6,2.3,.5];
const vr=(k)=>new V3(rnd(-k,k),rnd(-k,k),rnd(-k,k));
function impact(p,n,type){const c=type=='snow'||type=='rock'?WHITE:type=='wood'||type=='tre'?[.36,.27,.18]:type=='metal'||type=='dark'||type=='paint'?GREY:type=='kropp'?[.3,.05,.04]:DUST;
  for(let i=0;i<(type=='kropp'?5:8);i++)puff(p,vr(1.1).addScaledVector(n,rnd(1,type=='snow'?4.2:3)),rnd(.05,.14),rnd(.3,.9),rnd(.35,.95),c,type=='kropp'?.6:.7,{g:type=='snow'?5:3,drag:2.5});if(type=='metal'||type=='paint'||type=='dark')for(let i=0;i<7;i++)puff(p,vr(4).addScaledVector(n,4),.025,0,rnd(.1,.35),FIRE,1,{g:9,drag:.5})}
let blast;function explode(p,big=1){for(let i=0;i<16*big;i++)puff(p,vr(7).add(new V3(0,3,0)),rnd(.8,1.7)*big,rnd(3,6),rnd(.16,.4),FIRE,.9,{drag:4});for(let i=0;i<26;i++)puff(p,vr(4*big).add(new V3(0,rnd(1,5),0)),rnd(.8,2)*big,rnd(1,2.4),rnd(2.5,6),i%2?[.11,.11,.11]:[.24,.23,.23],.75,{drag:1.4,g:-.5});for(let i=0;i<22;i++)puff(p,vr(5).add(new V3(0,rnd(4,11),0)),rnd(.1,.45),.4,rnd(.8,1.8),WHITE,.8,{g:9,drag:.6});blast.position.copy(p).y+=1.5;blast.intensity=900*big;SFX.boom(p,big)}

// ---------- Lyd ----------
let AC,NB,OUT,REV,vol=.8;const LIS={p:new V3(),r:new V3(1,0,0)};
// Nettlesere kan starte lyden på pause, så vi vekker den ved hvert klikk og tastetrykk
function wake(){if(AC&&AC.state!='running')AC.resume().then(audioUi,()=>{})}
for(const t of['pointerdown','pointerup','keydown','click'])addEventListener(t,wake,true);
function audioUi(){const e=document.getElementById('snd');if(e)e.textContent=!AC?'':AC.state=='running'?(vol>0?'Lyden er på. Hører du ingenting, sjekk lydstyrken på maskinen og at fanen ikke er dempet.':'Lydstyrken står på null.'):'Nettleseren holder lyden på pause. Klikk en gang til.'}
function audioOn(){if(AC){wake();return}try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){const s=document.getElementById('snd');if(s)s.textContent='Denne nettleseren støtter ikke lyd i spillet.';return}
  AC.onstatechange=audioUi;wake();
  NB=AC.createBuffer(1,AC.sampleRate*3,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  OUT=AC.createGain();OUT.gain.value=vol*1.6;const c=AC.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=8;c.attack.value=.002;OUT.connect(c).connect(AC.destination);
  const n=AC.sampleRate*2.8,ir=AC.createBuffer(2,n,AC.sampleRate);for(let k=0;k<2;k++){const q=ir.getChannelData(k);let lp=0;for(let i=0;i<n;i++){const t=i/AC.sampleRate,e=Math.exp(-t*2.3)*(1+1.6*Math.exp(-((t-.42-k*.05)**2)*90)+1.1*Math.exp(-((t-.95+k*.07)**2)*60));lp+=((Math.random()*2-1)-lp)*lerp(.5,.07,Math.min(1,t));q[i]=lp*e}}
  REV=AC.createConvolver();REV.buffer=ir;const rg=AC.createGain();rg.gain.value=.55;REV.connect(rg).connect(OUT);
  for(const[f,q,v,r]of[[260,.7,.16,.11],[720,2.2,.045,.23]]){const s=AC.createBufferSource(),b=AC.createBiquadFilter(),g=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();s.buffer=NB;s.loop=true;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.value=v;l.frequency.value=r;lg.gain.value=v*.6;l.connect(lg).connect(g.gain);s.connect(b).connect(g).connect(OUT);s.start();l.start()}}
function bus(p,v,ref=8,wet=.5){const g=AC.createGain(),f=AC.createBiquadFilter(),n=AC.createStereoPanner();let d=0,pan=0;if(p){VV.subVectors(p,LIS.p);d=VV.length();pan=clamp(VV.dot(LIS.r)/(d+1.5),-.9,.9)}f.type='lowpass';f.frequency.value=clamp(19000*Math.exp(-d/75),420,19000);n.pan.value=pan;g.gain.value=v*Math.min(1,ref/Math.max(ref,d)**1.0);g.connect(f).connect(n).connect(OUT);if(wet){const w=AC.createGain();w.gain.value=wet*(1+Math.min(2,d/70));n.connect(w).connect(REV)}return{i:g,t:AC.currentTime+d/340}}
function nz(b,at,len,v,type,f0,f1,q=.7){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=b.t+at;s.buffer=NB;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1||f0,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f).connect(g).connect(b.i);s.start(t,Math.random()*2);s.stop(t+len+.02)}
function tn(b,at,len,v,f0,f1,type='sine'){const o=AC.createOscillator(),g=AC.createGain(),t=b.t+at;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1||f0,t+len);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(b.i);o.start(t);o.stop(t+len+.02)}
const S0={shot(p,k){const own=!p;if(k=='sup'){const b=bus(p,own?.95:.6,5,.3);nz(b,0,.09,.8,'bandpass',1500,500,.6);nz(b,0,.05,.5,'highpass',3500);tn(b,0,.07,.5,190,70);nz(b,.03,.06,.2,'highpass',4500);return}
    const h=k=='dmr'?1.3:k=='pistol'?.7:1,b=bus(p,own?1.1:1.5,own?8:22,own?.6:.9);nz(b,0,.035,1.3*h,'highpass',2600);nz(b,0,.16*h,1.5*h,'lowpass',5200,260);tn(b,0,.13*h,1.3*h,175/h,42);nz(b,.02,.5*h,.35*h,'lowpass',1100,120)},
  crack(p){const b=bus(p,.8,4,.2);nz(b,0,.018,1.4,'highpass',3800);nz(b,.01,.12,.35,'bandpass',2600,900,3)},
  hit(p,t){const b=bus(p,.5,6,.2);if(/metal|paint|dark/.test(t)){tn(b,0,.25,.5,rnd(1700,2900),1500);nz(b,0,.05,.8,'highpass',2500)}else nz(b,0,.09,.9,'lowpass',t=='snow'?900:2600,200)},
  boom(p,k){const b=bus(p,2.4,34,1.2);nz(b,0,1.5*k,1.6,'lowpass',1900,60);tn(b,0,.9,1.6,75,24);nz(b,0,.06,1.2,'highpass',2000);nz(b,.3,2.4,.5,'lowpass',400,60)},
  step(p,run,snow=true){const b=bus(p,p?.6:.34,3,0),k=run?1.35:1;if(snow){for(let i=0;i<4;i++)nz(b,i*.022+rnd(.008),.05,.5*k*rnd(.5,1),'bandpass',rnd(900,2200),700,1.1);nz(b,0,.11,.5*k,'lowpass',500,150)}else{nz(b,0,.06,.8*k,'lowpass',900,200);tn(b,0,.05,.25,120,70)}},
  click(at=0,v=.35,f=2400){const b=bus(null,v,8,0);nz(b,at,.022,1,'bandpass',f,f*.7,2);nz(b,at+.012,.03,.5,'bandpass',f*.5,f*.4,2)},
  reload(d,p){for(const[a,f]of[[.12,.0],[.22,0],[.62,0],[.7,0],[.86,0],[.9,0]]){const b=bus(p||null,p?.4:.4,4,0);nz(b,a*d,.03,.9,'bandpass',1500+a*1500,900,1.8)}},
  radio(){const b=bus(null,.1,8,0);nz(b,0,.09,1,'bandpass',2200,1800,1);tn(b,.09,.05,.6,1250);nz(b,.14,1.1,.16,'bandpass',1700,1500,1.5);tn(b,1.3,.05,.5,950)},
  hurt(){const b=bus(null,.8,8,0);nz(b,0,.12,1,'lowpass',700,120);tn(b,0,.14,.9,110,45)},beep(p){const b=bus(p,.35,5,.1);tn(b,0,.07,1,2350)},beat(){const b=bus(null,.5,8,0);tn(b,0,.1,.8,58,40);tn(b,.2,.1,.5,52,36)},breath(){const b=bus(null,.07,8,0);nz(b,0,.55,.8,'bandpass',700,1300,.9);nz(b,.7,.7,.6,'bandpass',1100,500,.9)},
  siren(p){const b=bus(p,.5,30,.5);for(let i=0;i<4;i++){tn(b,i*2.2,1.1,.4,420,760,'sawtooth');tn(b,i*2.2+1.1,1.1,.4,760,420,'sawtooth')}},throw(){const b=bus(null,.3,8,0);nz(b,0,.2,.6,'bandpass',500,1400,1)},shout(p){const b=bus(p,.6,10,.5),f=rnd(130,175);for(let i=0;i<pick([2,3]);i++){const q=f*rnd(.9,1.35);for(const[m,v]of[[1,.5],[2.9,.35],[5.1,.18]])tn(b,i*.2,.17,v,q*m,q*m*.82,'sawtooth')}}};
const SFX={};for(const k in S0)SFX[k]=(...a)=>{if(AC&&AC.state=='running')try{S0[k](...a)}catch(e){console.error('Lydfeil',k,e.message)}};
let heliG;function heliSound(v,p){if(!AC)return;if(!heliG){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),m=AC.createGain(),l=AC.createOscillator(),lg=AC.createGain();heliG=AC.createGain();s.buffer=NB;s.loop=true;f.type='lowpass';f.frequency.value=420;l.type='sawtooth';l.frequency.value=11.5;lg.gain.value=.5;m.gain.value=.5;l.connect(lg).connect(m.gain);heliG.gain.value=0;s.connect(f).connect(m).connect(heliG).connect(OUT);s.start();l.start()}const d=p?p.distanceTo(LIS.p):1e3;heliG.gain.value=v*Math.min(1.4,28/Math.max(14,d))}

// ---------- Helikopter ----------
function makeHeli(){const G=new THREE.Group(),o=[],S=new THREE.SphereGeometry(1,20,14),p=(g,x,y,z,rx,ry,rz)=>o.push(part(g,x,y,z,0xffffff,rx,ry,rz)),e=(x,y,z,a,b,c)=>o.push({g:S,m:mtx(x,y,z,0,0,0,new V3(a,b,c))});
  e(0,1.7,-1.6,1.15,1.15,2.3);p(bx(2.2,1.9,3.4),0,1.75,.2);e(0,1.8,1.9,1.05,1.05,1.7);p(zc(.55,.16,5.6),0,2.15,5);p(bx(.1,1.7,.9),0,2.9,7.7,.35);p(bx(2.2,.07,.6),0,2.2,7);p(bx(1.3,.7,2.6),0,2.95,.3);p(cyl(.12,.16,.7),0,3.5,.2);
  const m=new THREE.Mesh(merge(o),MAT.paint);G.add(m);const d=[];for(const s of[-1,1]){d.push(part(zc(.05,.05,4.4,8),s*1.2,.1,0,0));for(const z of[-1.1,1.1])d.push(part(cyl(.04,.04,1,8),s*1.05,.55,z,0,0,0,s*.3));d.push(part(bx(.05,1.25,1.5),s*1.12,1.75,.4,0))}G.add(new THREE.Mesh(merge(d),MAT.dark));const w=new THREE.Mesh(S,MAT.glass);w.scale.set(1.02,.72,1.5);w.position.set(0,2.05,-2.45);G.add(w);
  const r=new THREE.Group();for(let i=0;i<4;i++){const b=new THREE.Mesh(bx(.32,.04,6),MAT.dark);b.position.z=3;const h=new THREE.Group();h.add(b);h.rotation.y=i*Math.PI/2;r.add(h)}r.position.set(0,3.85,.2);G.add(r);const t=new THREE.Mesh(bx(.04,1.7,.14),MAT.dark);t.position.set(.2,3.3,7.9);G.add(t);G.traverse(x=>x.castShadow=true);G.userData={r,t};G.visible=false;scene.add(G);return G}
