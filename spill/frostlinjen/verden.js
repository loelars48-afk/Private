// Frostlinjen: hjelpefunksjoner, materialer, terreng, base, kollisjon og navigasjon
const V3=THREE.Vector3,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
let seed=11;const sr=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296};
function noise(x,y,per){const X=Math.floor(x),Y=Math.floor(y),f=x-X,q=y-Y,u=f*f*(3-2*f),v=q*q*(3-2*q),m=n=>per?((n%per)+per)%per:n;
  const x0=m(X),x1=m(X+1),y0=m(Y),y1=m(Y+1);return lerp(lerp(hash(x0,y0),hash(x1,y0),u),lerp(hash(x0,y1),hash(x1,y1),u),v)}
function fbm(x,y,o=4,per){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y,per);n+=a;x*=2;y*=2;if(per)per*=2;a*=.5}return s/n}

// ---------- Teksturer (laget i koden, ingen bildefiler) ----------
function pixTex(n,fn,srgb=true,rep=1){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){const p=fn(x/n,y/n);d.data[i]=p[0];d.data[i+1]=p[1];d.data[i+2]=p[2];d.data[i+3]=p[3]??255}
  g.putImageData(d,0,0);return canTex(c,srgb,rep)}
function canTex(c,srgb=true,rep=1){const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t}
function normTex(n,h,k,rep=1){const a=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)a[y*n+x]=h(x/n,y/n);
  const at=(x,y)=>a[((y+n)%n)*n+(x+n)%n];
  return pixTex(n,(u,v)=>{const x=Math.round(u*n),y=Math.round(v*n),dx=(at(x-1,y)-at(x+1,y))*k,dy=(at(x,y+1)-at(x,y-1))*k,l=Math.hypot(dx,dy,1);return[(dx/l*.5+.5)*255,(dy/l*.5+.5)*255,(1/l*.5+.5)*255]},false,rep)}
const MAT={};
function makeMaterials(){
  const S=(o)=>new THREE.MeshStandardMaterial(o),grey=(b,s,p)=>(u,v)=>{const n=fbm(u*p,v*p,4,p);const k=b+(n-.5)*s;return[k,k,k]};
  const drift=(u,v)=>fbm(u*6,v*10,4,2)*1.0+fbm(u*48,v*48,2,48)*.16;
  MAT.snow=S({map:pixTex(256,(u,v)=>{const k=236+(fbm(u*16,v*16,4,16)-.5)*30;return[k-3,k,k+4]},true,1),normalMap:normTex(512,drift,14),roughness:.86,vertexColors:true});MAT.snow.normalScale.set(.3,.3);
  MAT.capsnow=S({color:0xe9eef3,normalMap:normTex(128,(u,v)=>fbm(u*8,v*8,3,8),5),roughness:.9});
  MAT.concrete=S({color:0xffefdf,map:pixTex(256,(u,v)=>{const k=132+(fbm(u*8,v*8,5,8)-.5)*70-(v%.5<.008||u%.5<.006?35:0);return[k,k,k*.97]}),normalMap:normTex(256,(u,v)=>fbm(u*32,v*32,3,32)-(v%.5<.01?.6:0),2.2),roughness:.92});
  const cor=(u)=>Math.sin(u*TAU*8)*.5;
  MAT.metal=S({map:pixTex(256,(u,v)=>{const r=smooth(.56,.72,fbm(u*6,v*12,5,6)),s=fbm(u*24,v*4,3,4)*24;return[lerp(78,96,r)+s,lerp(88,66,r)+s,lerp(74,48,r)+s]}),normalMap:normTex(256,cor,7),roughness:.62,metalness:.35});
  MAT.roof=S({map:MAT.metal.map,normalMap:MAT.metal.normalMap,roughness:.65,metalness:.35,side:2,color:0x9aa39a});
  MAT.wood=S({map:pixTex(256,(u,v)=>{const p=Math.floor(u*6),e=u*6-p,g=fbm(u*40,v*3+p*7,4,0);const k=(e<.04||e>.97?.35:1)*(.7+g*.5+hash(p,3)*.18);return[118*k,92*k,68*k]}),normalMap:normTex(256,(u,v)=>{const e=u*6%1;return(e<.05||e>.95?0:1)+fbm(u*60,v*4,3)*.4},2.5),roughness:.88});
  MAT.paint=S({color:0x4b5440,roughnessMap:pixTex(128,grey(190,90,8),false),normalMap:normTex(128,(u,v)=>fbm(u*16,v*16,3,16),.8),roughness:.8,metalness:.25});
  MAT.dark=S({color:0x24272a,roughness:.6,metalness:.5});
  MAT.rubber=S({color:0x141516,roughness:.95});
  MAT.glass=S({color:0x2b3a42,roughness:.08,metalness:.9});
  MAT.red=S({color:0x9c2c1e,roughness:.6});
  MAT.lamp=S({color:0xfff0c8,emissive:0xffd890,emissiveIntensity:3});
  MAT.sand=S({map:pixTex(128,(u,v)=>{const w=(Math.sin(u*TAU*32)+Math.sin(v*TAU*32))*5,k=150+w+(fbm(u*8,v*8,3,8)-.5)*50;return[k,k*.93,k*.76]}),normalMap:normTex(128,(u,v)=>(Math.sin(u*TAU*32)+Math.sin(v*TAU*32))*.2+fbm(u*6,v*6,2,6),2),roughness:.95});
  MAT.rock=S({map:pixTex(256,(u,v)=>{const k=104+(fbm(u*8,v*8,5,8)-.5)*110;return[k,k,k*1.03]}),normalMap:normTex(256,(u,v)=>fbm(u*8,v*8,5,8),7),roughness:.95,vertexColors:true});
  MAT.bark=S({map:pixTex(128,(u,v)=>{const k=70+fbm(u*24,v*5,4,0)*50;return[k*1.05,k*.88,k*.76]}),roughness:1});
  // Granbar med gjennomsiktig bakgrunn
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.lineCap='round';
  const needle=(x,y,a,l,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()};
  const twig=(x,y,a,len,d)=>{const n=len/2.3;for(let i=0;i<n;i++){const t=i/n,px=x+Math.cos(a)*len*t,py=y+Math.sin(a)*len*t,l=(13-7*t)*(d?.85:1);for(const s of[-1,1]){const k=sr(.55,1.15);needle(px,py,a+s*sr(.55,1.05),l,`rgb(${38*k|0},${58*k|0},${40*k|0})`,2.1)}
      if(d<2&&i%7==3&&t<.9)for(const s of[-1,1])twig(px,py,a+s*.85,len*.42*(1-t*.75),d+1)}
    for(let i=0;i<n*.75;i++){const t=sr(.05,1);if(fbm(x*.05+t*5,y*.05+d,2)>.42)needle(x+Math.cos(a)*len*t+sr(-3,3),y+Math.sin(a)*len*t+sr(-3,3),a+sr(-.5,.5),sr(4,9),`rgba(232,240,247,.95)`,sr(3,6))}};
  twig(128,254,-Math.PI/2,240,0);
  const bt=canTex(c);bt.wrapS=bt.wrapT=THREE.ClampToEdgeWrapping;
  MAT.branch=S({map:bt,alphaTest:.38,side:2,roughness:.95});
  // Nettinggjerde
  const f=document.createElement('canvas');f.width=f.height=64;const q=f.getContext('2d');q.strokeStyle='#8d9496';q.lineWidth=5;q.beginPath();q.moveTo(0,0);q.lineTo(64,64);q.moveTo(64,0);q.lineTo(0,64);q.stroke();
  MAT.fence=S({map:canTex(f),alphaTest:.35,side:2,metalness:.5,roughness:.5});
  const camo=(a,b,d)=>pixTex(128,(u,v)=>{const n=fbm(u*5,v*5,3,5),m=fbm(u*7+3,v*7+9,3,7);const p=n>.56?a:m>.57?b:d,k=.92+fbm(u*50,v*50,2,50)*.16;return p.map(z=>z*k)});
  MAT.body=S({map:camo([150,156,150],[104,112,98],[225,228,228]),vertexColors:true,roughness:.93});
  MAT.sleeve=S({map:camo([88,98,78],[128,130,112],[210,214,212]),vertexColors:true,roughness:.95});
  MAT.gun=S({vertexColors:true,roughness:.5,metalness:.55,roughnessMap:pixTex(128,grey(175,80,10),false),normalMap:normTex(128,(u,v)=>fbm(u*30,v*30,2,30),.35)});
}

// ---------- Geometri ----------
const M4=new THREE.Matrix4(),QQ=new THREE.Quaternion(),EE=new THREE.Euler();
const mtx=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),s.isVector3?s:new V3(s,s,s));
// Slå sammen geometrier, med farge per del
function merge(list){const P=[],N=[],U=[],C=[];const c=new THREE.Color();
  for(const it of list){let g=it.g.index?it.g.toNonIndexed():it.g.clone();if(it.m)g.applyMatrix4(it.m);P.push(g.attributes.position.array);N.push(g.attributes.normal.array);U.push(g.attributes.uv.array);
    const n=g.attributes.position.count,a=new Float32Array(n*3);c.set(it.c??0xffffff);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b}C.push(a)}
  const cat=(A)=>{let n=0;A.forEach(a=>n+=a.length);const o=new Float32Array(n);n=0;A.forEach(a=>{o.set(a,n);n+=a.length});return o};
  const r=new THREE.BufferGeometry();r.setAttribute('position',new THREE.BufferAttribute(cat(P),3));r.setAttribute('normal',new THREE.BufferAttribute(cat(N),3));r.setAttribute('uv',new THREE.BufferAttribute(cat(U),2));r.setAttribute('color',new THREE.BufferAttribute(cat(C),3));return r}
// Boks med tekstur i riktig målestokk (meter per gjentakelse)
function box(w,h,d,t=2){const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv,s=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const k=f*4+i;u.setXY(k,u.getX(k)*s[f][0]/t,u.getY(k)*s[f][1]/t)}return g}
// Jevne normaler på tvers av delte punkter
function weld(g){const p=g.attributes.position,n=g.attributes.normal,m={};const k=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();for(let i=0;i<p.count;i++){const a=m[k(i)]??=new V3();a.x+=n.getX(i);a.y+=n.getY(i);a.z+=n.getZ(i)}for(let i=0;i<p.count;i++){const a=m[k(i)].clone().normalize();n.setXYZ(i,a.x,a.y,a.z)}}
const cyl=(r,r2,h,n=12)=>new THREE.CylinderGeometry(r,r2,h,n);

let scene,sun,skyMat;const SUN=new V3(-.62,.36,.52).normalize();
const batch={};const put=(mat,g,m,c)=>(batch[mat]??=[]).push({g,m,c});
// Kollisjonsbokser: s=stopper kuler, t=materiale, c=gir dekning
const BOX=[],TREE=[];
const solid=(x0,y0,z0,x1,y1,z1,t='concrete',o={})=>BOX.push({x0,y0,z0,x1,y1,z1,t,s:true,...o});

// ---------- Terreng ----------
const SIZE=420,SEG=210,CELL=SIZE/SEG,HF=new Float32Array((SEG+1)**2),BY=4;
const LZ={x:112,z:-92},START={x:-14,z:156};
const roadX=z=>Math.sin((z-44)*.028)*16*smooth(44,80,z);
function rawH(x,z){let h=(fbm(x*.011+40,z*.011+7,4)-.42)*34+(fbm(x*.06,z*.06,3)-.5)*2.4+4;
  const hill=Math.hypot(x-START.x,z-START.z);h=lerp(h,18+(fbm(x*.05,z*.05,3)-.5)*2-smooth(3,9,START.z-z)*1.1,1-smooth(4,46,hill));
  const r=Math.hypot(x,z);h+=smooth(165,212,r)*30;
  if(z>40){const d=Math.abs(x-roadX(z));h=lerp(h,lerp(BY,lerp(BY,9,smooth(60,190,z)),1),(1-smooth(4,16,d))*.85)}
  const b=Math.max(Math.abs(x)-60,Math.abs(z)-52);h=lerp(BY,h,smooth(0,34,b));
  const l=Math.hypot(x-LZ.x,z-LZ.z);return lerp(7,h,smooth(13,34,l))}
function H(x,z){const u=clamp((x+SIZE/2)/CELL,0,SEG-.001),v=clamp((z+SIZE/2)/CELL,0,SEG-.001),i=u|0,j=v|0,f=u-i,q=v-j,w=SEG+1,a=HF[j*w+i],b=HF[(j+1)*w+i],c=HF[(j+1)*w+i+1],d=HF[j*w+i+1];
  return f+q<=1?a+(d-a)*f+(b-a)*q:c+(b-c)*(1-f)+(d-c)*(1-q)}
const nrm=(x,z,o=new V3())=>o.set(H(x-.6,z)-H(x+.6,z),1.2,H(x,z-.6)-H(x,z+.6)).normalize();
const inBase=(x,z,m=0)=>Math.abs(x)<52+m&&Math.abs(z)<44+m;
function makeTerrain(){
  const g=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);const p=g.attributes.position,u=g.attributes.uv,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){HF[i]=rawH(p.getX(i),p.getZ(i));p.setY(i,HF[i])}g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=n.getY(i)+(fbm(x*.2,z*.2,3)-.5)*.16;let rock=1-smooth(.72,.82,k);
    let road=z>40?1-smooth(2.2,4.4,Math.abs(x-roadX(z))+(fbm(x*.4,z*.4,2)-.5)*2):0;if(inBase(x,z,-3))road=Math.max(road,smooth(.46,.62,fbm(x*.09,z*.09,3))*.75);
    let r=1,gg=1,b=1;r=lerp(r,.34,rock);gg=lerp(gg,.34,rock);b=lerp(b,.36,rock);r=lerp(r,.60,road);gg=lerp(gg,.57,road);b=lerp(b,.53,road);c.set([r,gg,b],i*3);u.setXY(i,x/7,z/7)}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(g,MAT.snow);m.receiveShadow=true;scene.add(m);
  // Fjell i det fjerne
  const A=220,R=34,v=[],col=[],idx=[],uv=[];for(let j=0;j<=R;j++)for(let i=0;i<=A;i++){const t=j/R,r=205+t*t*820,a=i/A*TAU,x=Math.cos(a)*r,z=Math.sin(a)*r;const ridge=1-Math.abs(fbm(x*.0042+9,z*.0042+4,5)*2-1);
    const h=-12+smooth(205,620,r)*ridge*ridge*330*(.65+.5*noise(a*1.6+3,1))+fbm(x*.02,z*.02,3)*26*smooth(205,300,r);v.push(x,h,z);uv.push(x/40,z/40)}
  for(let j=0;j<R;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(v,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.setIndex(idx);q.computeVertexNormals();
  for(let i=0;i<v.length/3;i++){const k=Math.abs(q.attributes.normal.getY(i))+(fbm(v[i*3]*.03,v[i*3+2]*.03,3)-.5)*.4,w=smooth(.6,.8,k);const low=1-smooth(20,75,v[i*3+1]);col.push(lerp(lerp(.24,1,w),.17,low*.8),lerp(lerp(.26,1,w),.22,low*.8),lerp(lerp(.3,1.02,w),.2,low*.8))}
  q.setAttribute('color',new THREE.Float32BufferAttribute(col,3));const mm=MAT.snow.clone();mm.side=2;scene.add(new THREE.Mesh(q,mm))}

function makeSky(){
  const fog=new THREE.Color(0xb9c8d6);
  skyMat=new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:{sun:{value:SUN},hz:{value:fog.clone().lerp(new THREE.Color(0xf0d3b4),.25)},top:{value:new THREE.Color(0x2f6fb8)},t:{value:0}},
   vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform vec3 sun,hz,top;uniform float t;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+3.;a*=.5;}return s;}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.);float s=max(dot(v,sun),0.);
    vec3 c=mix(hz,top,pow(y,.55));c+=vec3(1.,.62,.32)*pow(s,6.)*.35+vec3(1.,.85,.6)*pow(s,90.)*1.2+vec3(1.,.93,.8)*smoothstep(.9993,.9997,s)*22.;
    vec2 q=v.xz/(y+.12)*1.1+t*.004;float cl=smoothstep(.5,.85,fb(q));float lit=fb(q+sun.xz*.12);
    vec3 cc=mix(vec3(.95,.93,.93),vec3(.52,.58,.67),smoothstep(.3,.75,lit))+vec3(1.,.6,.3)*pow(s,8.)*.5;
    c=mix(c,cc,cl*smoothstep(.02,.22,y)*.85);gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`});
  const dome=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),skyMat);dome.frustumCulled=false;dome.renderOrder=-1;
  const es=new THREE.Scene();es.add(dome);const ground=new THREE.Mesh(new THREE.CircleGeometry(9,24),new THREE.MeshBasicMaterial({color:0x9fb0c2}));ground.rotation.x=-Math.PI/2;ground.position.y=-.4;es.add(ground);
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.02).texture;pm.dispose();es.remove(dome);scene.add(dome);
  scene.fog=new THREE.FogExp2(fog,.0021);
  sun=new THREE.DirectionalLight(0xffd9a8,5.2);sun.castShadow=true;const c=sun.shadow.camera;c.left=c.bottom=-62;c.right=c.top=62;c.near=1;c.far=260;sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;scene.add(sun,sun.target)}

// ---------- Bygninger ----------
// Lokal byggeramme som kan dreies i kvarte omdreininger
function frame(ox,oz,k=0,oy=BY){const c=[1,0,-1,0][k],s=[0,1,0,-1][k],ry=k*Math.PI/2;
  const F={P:(x,z)=>[ox+x*c+z*s,oz-x*s+z*c],
   b(mat,x,y,z,w,h,d,o={}){const[X,Z]=F.P(x,z);put(mat,box(w,h,d,o.t??2),mtx(X,oy+y+h/2,Z,0,ry,0),o.c);if(o.col!==false)F.s(x,y,z,w,h,d,o.type??mat,o)},
   s(x,y,z,w,h,d,t,o={}){const[X,Z]=F.P(x,z),W=k%2?d:w,D=k%2?w:d;solid(X-W/2,oy+y,Z-D/2,X+W/2,oy+y+h,Z+D/2,t,{pass:o.pass,cover:o.cover})},
   m(mat,g,x,y,z,rx=0,rY=0,rz=0,c){const[X,Z]=F.P(x,z);put(mat,g,new THREE.Matrix4().makeTranslation(X,oy+y,Z).multiply(M4.makeRotationY(ry)).multiply(mtx(0,0,0,rx,rY,rz)),c)},
   // Vegg langs x eller z med åpninger [senter,bredde,bunn,topp]
   wall(mat,ax,fix,a,b,h,th,ops=[]){const seg=(p,q,y0,y1)=>{if(q-p<.02||y1-y0<.02)return;const m=(p+q)/2;ax=='x'?F.b(mat,m,y0,fix,q-p,y1-y0,th):F.b(mat,fix,y0,m,th,y1-y0,q-p)};
     let p=a;for(const[m,w,y0,y1]of ops.sort((x,y)=>x[0]-y[0])){seg(p,m-w/2,0,h);seg(m-w/2,m+w/2,0,y0);seg(m-w/2,m+w/2,y1,h);
       const fr=(u,y,l,hh)=>ax=='x'?F.b('dark',u,y,fix,l,hh,th+.08,{col:false}):F.b('dark',fix,y,u,th+.08,hh,l,{col:false});fr(m-w/2,y0,.07,y1-y0);fr(m+w/2,y0,.07,y1-y0);fr(m,y1-.04,w+.07,.07);if(y0>.1)fr(m,y0-.03,w+.07,.07);p=m+w/2}seg(p,b,0,h)}};return F}
function gable(F,w,d,h,rise){const a=Math.atan2(rise,w/2),l=Math.hypot(w/2,rise)+.4;for(const s of[-1,1]){F.m('roof',box(l,.09,d+.9),s*(w/4+.1),h+rise/2,0,0,0,-s*a);F.m('capsnow',box(l-.12,.2,d+.8),s*(w/4+.08),h+rise/2+.14,0,0,0,-s*a)}
  const t=new THREE.Shape([new THREE.Vector2(-w/2,0),new THREE.Vector2(w/2,0),new THREE.Vector2(0,rise)]);const g=new THREE.ExtrudeGeometry(t,{depth:.15,bevelEnabled:false});for(const z of[-d/2,d/2-.15])F.m('wood',g,0,h,z);F.s(0,h,0,w,.25,d,'wood');F.s(0,h+.25,0,w*.5,rise*.6,d,'wood');F.b('wood',0,h-.02,0,w,.06,d,{col:false})}
function barrack(x,z,k){const w=7,d=14,h=2.7,F=frame(x,z,k);F.b('concrete',0,-.3,0,w+.3,.42,d+.3);const win=[[-4.2,1.2,1,2.05],[0,1.2,1,2.05],[4.2,1.2,1,2.05]];
  F.wall('wood','z',-w/2,-d/2,d/2,h,.18,win.map(a=>[...a]));F.wall('wood','z',w/2,-d/2,d/2,h,.18,win.map(a=>[...a]));F.wall('wood','x',d/2,-w/2,w/2,h,.18,[[0,1.5,.12,2.2]]);F.wall('wood','x',-d/2,-w/2,w/2,h,.18,[[0,1.5,.12,2.2]]);gable(F,w,d,h,1.7);
  for(const s of[-1,1])for(const q of[-5,-1.9,1.9,5]){const X=s*2.75;for(const y of[.55,1.55])F.b('paint',X,y,q,.95,.07,1.95,{col:false}),F.b('sand',X,y+.07,q,.85,.14,1.85,{col:false});for(const a of[-.45,.45])for(const b of[-.95,.95])F.b('dark',X+a,.12,q+b,.05,1.75,.05,{col:false});F.s(X,.12,q,.95,1.7,1.95,'wood')}
  F.b('dark',0,2.55,0,.12,.1,2.2,{col:false});F.b('lamp',0,2.5,0,.1,.05,2,{col:false})}
function hq(x,z,k){const w=13,d=9,h=3.1,F=frame(x,z,k);F.b('concrete',0,-.3,0,w+.4,.42,d+.4);
  F.wall('concrete','x',d/2,-w/2,w/2,h,.3,[[-3,1.6,.12,2.25],[2,1.6,1.05,2.1],[4.8,1.6,1.05,2.1]]);F.wall('concrete','x',-d/2,-w/2,w/2,h,.3,[[-4,1.4,1.1,2.1],[3,1.6,.12,2.25]]);F.wall('concrete','z',-w/2,-d/2,d/2,h,.3,[[0,1.4,1.1,2.1]]);F.wall('concrete','z',w/2,-d/2,d/2,h,.3,[[0,1.4,1.1,2.1]]);F.wall('concrete','z',0,-d/2+.15,d/2-.15,h,.2,[[1,1.6,.12,2.25]]);
  F.b('concrete',0,h,0,w+.8,.3,d+.8);F.b('capsnow',0,h+.3,0,w+.6,.22,d+.6,{col:false});
  F.b('wood',4.3,.8,-2.2,2.6,.07,1.2,{col:false});F.s(4.3,.12,-2.2,2.6,.75,1.2,'wood',{cover:true});for(const a of[-1.2,1.2])for(const b of[-.5,.5])F.b('dark',4.3+a,.12,-2.2+b,.06,.7,.06,{col:false});
  F.b('dark',3.7,.87,-2.4,.5,.34,.05,{col:false});F.b('glass',3.7,.9,-2.37,.44,.27,.02,{col:false});F.b('paint',-5.8,.12,-3,.7,1.9,1.4);F.b('paint',-5.8,.12,2.8,.7,1.9,1.4);F.b('dark',-2.6,.12,-3.6,2.4,.95,.8);
  F.b('lamp',3,h-.06,0,1.6,.05,.14,{col:false});F.b('lamp',-3.5,h-.06,0,1.6,.05,.14,{col:false});
  for(let i=0;i<3;i++)F.m('dark',cyl(.025,.03,4),-5+i*1.4,h+2.3,-3);return F.P(4.7,-2.1)}
function hangar(x,z,k){const w=18,d=24,h=4.6,F=frame(x,z,k);F.b('concrete',0,-.35,0,w+.4,.4,d+.4);for(const s of[-1,1])F.b('metal',s*w/2,0,0,.2,h,d,{t:3});F.wall('metal','x',-d/2,-w/2,w/2,h,.2,[[5,1.6,.05,2.2]]);
  F.b('metal',-7.6,0,d/2,2.8,h,.2,{t:3});F.b('metal',7.6,0,d/2,2.8,h,.2,{t:3});F.b('dark',0,h-.2,d/2,w,.4,.4,{col:false});
  const R=11.2,a=Math.asin(9.3/R);for(const[q,m,l]of[[R,'roof',d+.8],[R+.16,'capsnow',d+.5]]){const g=new THREE.CylinderGeometry(q,q,l,24,1,true,Math.PI-a,a*2);if(m=='roof')for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setXY(i,g.attributes.uv.getX(i)*8,g.attributes.uv.getY(i)*8);g.rotateX(Math.PI/2);const rot=new THREE.Matrix4().makeRotationZ(Math.PI);g.applyMatrix4(rot);g.computeBoundingBox();const up=g.boundingBox.max.y>0?1:-1;if(up<0)g.applyMatrix4(rot);F.m(m,g,0,h-Math.cos(a)*R,0)}
  const cap=new THREE.Shape();cap.absarc(0,h-Math.cos(a)*R,R,Math.PI/2-a,Math.PI/2+a);const cg=new THREE.ShapeGeometry(cap,20);F.m('roof',cg,0,0,-d/2);F.m('roof',cg,0,0,d/2);
  F.s(0,h+.1,0,w,2,d,'metal');for(let i=-2;i<=2;i++){F.b('dark',-8.8,0,i*5,.25,h,.3,{col:false});F.b('dark',8.8,0,i*5,.25,h,.3,{col:false});F.b('dark',0,h,i*5,w,.18,.16,{col:false});F.b('lamp',0,h-.05,i*5,1.6,.06,.2,{col:false})}
  F.b('dark',-7.6,0,-6,1.2,.95,4,{cover:true});crates(...F.P(5.5,-6),2);barrels(...F.P(-6.5,4),4)}
function tower(x,z){const F=frame(x,z,0),h=5.2;for(const a of[-1.5,1.5])for(const b of[-1.5,1.5])F.b('wood',a,-.3,b,.22,h+3,.22);for(const s of[-1.5,1.5])for(const r of[-.98,.98]){F.m('wood',box(.1,5.6,.1),0,h/2,s,0,0,r*.55);F.m('wood',box(.1,5.6,.1),s,h/2,0,r*.55)}
  F.b('wood',0,h,0,3.5,.14,3.5);for(const s of[-1.68,1.68]){F.b('wood',0,h+.14,s,3.5,.95,.1);F.b('wood',s,h+.14,0,.1,.95,3.5)}F.b('roof',0,h+2.6,0,4.3,.1,4.3,{type:'metal'});F.b('capsnow',0,h+2.7,0,4.1,.2,4.1,{col:false});
  for(let i=0;i<14;i++)F.b('dark',0,i*.4,1.8,.6,.04,.05,{col:false});F.b('dark',-.3,0,1.8,.05,h,.05,{col:false});F.b('dark',.3,0,1.8,.05,h,.05,{col:false});F.b('lamp',0,h+2.35,0,.3,.12,.3,{col:false});return h+.14}
const bag=new THREE.SphereGeometry(.5,10,7);bag.scale(.62,.22,.36);
function sandbags(x,z,len,k=0,rows=5){const y=H(x,z),F=frame(x,z,k,y-.05);for(let r=0;r<rows;r++)for(let i=0;i<len/.52;i++)F.m('sand',bag,-len/2+.26+i*.52+(r%2)*.24-.1,.09+r*.185,sr(-.04,.04)+(r==0?.1:0),sr(-.08,.08),sr(-.12,.12),sr(-.06,.06));F.s(0,-.3,0,len+.1,.3+rows*.19,.5,'sand',{cover:true});F.m('capsnow',box(len*.92,.07,.26),0,rows*.187+.02,0)}
function crates(x,z,n=3){const y=H(x,z);for(let i=0;i<n;i++){const F=frame(x+(i%2)*1.25+sr(-.05,.05),z+(i>1?1.2:0),0,y-.03);F.b('wood',0,0,0,1.1,1.05,1.1,{t:1.1,cover:true});for(const s of[-.5,.5])F.b('dark',s*.8,0,0,.06,1.07,1.13,{col:false})}const F=frame(x+.6,z+.1,0,y);F.b('wood',0,1.02,0,1,.7,.9,{t:1.1})}
function barrels(x,z,n=3){const y=H(x,z);for(let i=0;i<n;i++){const F=frame(x+(i%3)*.66,z+(i/3|0)*.66,0,y-.03);F.m('paint',cyl(.3,.3,.9,18),0,.45,0);for(const q of[.15,.45,.75,.9])F.m('dark',cyl(.312,.312,.03,18),0,q,0);F.s(0,0,0,.56,.9,.56,'metal',{cover:true})}}
function container(x,z,k,c=0x7b8a94){const F=frame(x,z,k,H(x,z)-.05);F.b('metal',0,.12,0,2.44,2.5,6.1,{t:2.4,cover:true});for(const a of[-1.2,1.2])for(const b of[-3.03,3.03])F.b('dark',a,0,b,.12,2.7,.12,{col:false});for(const y of[.06,2.6])for(const a of[-1.2,1.2])F.b('dark',a,y,0,.1,.1,6.1,{col:false});for(const a of[-.6,-.2,.2,.6])F.m('dark',cyl(.02,.02,2.3,6),a,1.35,3.09);F.b('capsnow',0,2.68,0,2.35,.16,6,{col:false})}
function barrier(x,z,k){const F=frame(x,z,k,H(x,z)-.05),s=new THREE.Shape([[-.3,0],[.3,0],[.3,.12],[.14,.4],[.1,.95],[-.1,.95],[-.14,.4],[-.3,.12]].map(p=>new THREE.Vector2(...p)));const g=new THREE.ExtrudeGeometry(s,{depth:2.6,bevelEnabled:false});F.m('concrete',g,0,0,-1.3);F.m('capsnow',box(.2,.06,2.5),0,.97,0);F.s(0,0,0,.4,.95,2.6,'concrete',{cover:true})}
function truck(x,z,k){const F=frame(x,z,k,H(x,z)-.03);F.b('dark',0,.65,0,.9,.22,6.8,{col:false});for(const q of[-2.5,-1.2,2.3])for(const s of[-1,1]){F.m('rubber',cyl(.52,.52,.34,20),s*1,.52,q,0,0,Math.PI/2);F.m('dark',cyl(.24,.24,.36,12),s*1,.52,q,0,0,Math.PI/2)}
  F.b('paint',0,.95,-1.2,2.4,.7,4.4,{col:false});F.b('paint',0,.75,2.6,2.3,.95,1.7,{col:false});F.b('paint',0,1.7,2.15,2.2,.95,1.15,{col:false});F.m('glass',box(2,.62,.04),0,2.2,2.78,-.14);for(const s of[-1,1])F.b('glass',s*1.11,1.9,2.15,.03,.5,.8,{col:false});F.b('dark',0,.55,3.5,2.4,.3,.2,{col:false});for(const s of[-.85,.85]){F.m('lamp',cyl(.12,.12,.06,14),s,1.15,3.46,Math.PI/2);F.b('dark',s*1.45,1.9,2.8,.08,.4,.2,{col:false})}
  const g=new THREE.CylinderGeometry(1.24,1.24,4.4,18,1,false,-Math.PI/2,Math.PI);g.rotateX(-Math.PI/2);const t=new THREE.Matrix4().makeScale(1,.72,1);g.applyMatrix4(t);F.b('paint',0,1.65,-1.2,2.42,.75,4.4,{col:false});F.m('paint',g,0,2.38,-1.2);F.m('capsnow',box(1.3,.1,4.2),0,3.24,-1.2);
  F.s(0,.5,-1.2,2.4,2.7,4.4,'metal',{cover:true});F.s(0,.5,2.4,2.3,1.9,2.1,'metal',{cover:true});F.s(0,0,0,2,.5,6,'metal')}
function radar(x,z){const F=frame(x,z,0);F.b('concrete',0,0,0,5,.5,5);F.b('paint',0,.5,0,2.4,2.2,2.4,{t:2});for(const a of[-1,1])for(const b of[-1,1])F.m('dark',cyl(.05,.09,6),a*.55,5.6,b*.55,b*.06,0,-a*.06);for(let i=0;i<6;i++)for(const s of[-1,1]){F.m('dark',box(1,.05,.05),0,3+i,s*.5,0,0,(i%2?1:-1)*.7);F.m('dark',box(.05,.05,1),s*.5,3+i,0,(i%2?1:-1)*.7)}F.b('dark',0,8.5,0,1.5,.15,1.5,{col:false});
  const d=new THREE.Group(),q=new THREE.SphereGeometry(2.4,24,12,0,TAU,0,.75);const m=new THREE.Mesh(q,MAT.roof);m.rotation.x=Math.PI/2-.2;m.position.set(0,1.4,2.2);m.scale.set(1.3,1,.8);m.castShadow=true;d.add(m);const a=new THREE.Mesh(cyl(.06,.06,2),MAT.dark);a.position.y=.6;d.add(a);d.position.set(x,BY+8.6,z);scene.add(d);return d}
function fuel(x,z){const F=frame(x,z,1);for(const s of[-1.7,1.7]){const g=new THREE.CapsuleGeometry(1.15,4.6,6,20);g.rotateX(Math.PI/2);F.m('roof',g,s,1.75,0);for(const b of[-1.7,1.7])F.b('concrete',s,0,b,1.8,.8,.5,{col:false});F.b('red',s,1.5,0,2.36,.5,.8,{col:false});F.m('capsnow',box(.9,.08,5),s,2.88,0);F.m('dark',cyl(.25,.25,.2),s,2.95,.8);F.s(s,0,0,2.3,2.9,6.6,'metal',{cover:true})}F.m('dark',cyl(.06,.06,4.2),0,1,-3.2,0,0,Math.PI/2)}
const treeGeo=()=>{const b=[],H0=9.5;for(let y=1.1;y<8.9;y+=.5){const n=y<6?7:5,l=(1-y/9.7)*2.75+.32,o=sr(0,TAU);for(let i=0;i<n;i++){const a=o+i/n*TAU+sr(-.2,.2),L=l*sr(.8,1.12),dr=.42-y*.055+sr(-.06,.1);for(const roll of[sr(-.35,.35),1.25]){const g=new THREE.PlaneGeometry(L*(roll>1?.5:.85),L);g.translate(0,L/2,0);g.rotateY(roll);g.rotateX(Math.PI/2+dr);const m=new THREE.Matrix4().makeRotationY(a).setPosition(0,y,0);g.applyMatrix4(m);b.push({g})}}}
  for(let i=0;i<3;i++){const g=new THREE.PlaneGeometry(.7,1.4);g.translate(0,.6,0);g.rotateY(i*1.05);g.translate(0,8.5,0);b.push({g})}
  const r=merge(b),p=r.attributes.position,n=r.attributes.normal,v=new V3();for(let i=0;i<p.count;i++){v.set(p.getX(i),.9+(p.getY(i)-4)*.06,p.getZ(i)).normalize();n.setXYZ(i,v.x,v.y,v.z)}r.deleteAttribute('color');return r};
function makeTrees(count){const T=[];const ok=(x,z)=>{const r=Math.hypot(x,z);if(r>208||inBase(x,z,14)||z>38&&Math.abs(x-roadX(z))<6||Math.hypot(x-LZ.x,z-LZ.z)<19)return false;
    if(Math.hypot(x-START.x,z-START.z)<9)return false;if(z>58&&z<156&&Math.abs(x-lerp(-2,START.x,(z-58)/98))<lerp(30,7,(z-58)/98))return hash(x*7|0,z*7|0)<.05;return true};
  for(let i=0;i<count*9&&T.length<count;i++){const x=sr(-205,205),z=sr(-205,205);if(!ok(x,z)||fbm(x*.02+5,z*.02,3)<sr(.32,.6)||T.some(t=>(t.x-x)**2+(t.z-z)**2<5))continue;T.push({x,z,s:sr(.65,1.35),r:sr(0,TAU)})}
  const half=[treeGeo(),treeGeo()],trunk=cyl(.05,.2,9,7);trunk.translate(0,4.3,0);const m=new THREE.Matrix4(),col=new THREE.Color();
  half.forEach((g,h)=>{const L=T.filter((t,i)=>i%2==h);const a=new THREE.InstancedMesh(g,MAT.branch,L.length),b=new THREE.InstancedMesh(trunk,MAT.bark,L.length);L.forEach((t,i)=>{m.copy(mtx(t.x,H(t.x,t.z)-.25,t.z,sr(-.03,.03),t.r,sr(-.03,.03),t.s));a.setMatrixAt(i,m);b.setMatrixAt(i,m);const k=sr(.8,1.15);a.setColorAt(i,col.setRGB(k,k,k))});for(const q of[a,b]){q.castShadow=q.receiveShadow=true;q.frustumCulled=false;scene.add(q)}});
  T.forEach(t=>TREE.push({x:t.x,z:t.z,r:.2*t.s+.04,h:8*t.s+H(t.x,t.z)}));
  // Stein
  const rg=new THREE.IcosahedronGeometry(1,3),rp=rg.attributes.position,v=new V3();for(let i=0;i<rp.count;i++){v.fromBufferAttribute(rp,i);const k=.72+fbm(v.x*1.6+5,v.y*1.6+v.z*2.1+5,4)*.62;rp.setXYZ(i,v.x*k,v.y*k*.8,v.z*k)}rg.computeVertexNormals();weld(rg);const rn=rg.attributes.normal,rc=[];for(let i=0;i<rp.count;i++){const s=smooth(.45,.72,rn.getY(i));const k=lerp(.8,2.3,s);rc.push(k,k,k*1.03)}rg.setAttribute('color',new THREE.Float32BufferAttribute(rc,3));
  const RK=[];for(let i=0;i<400&&RK.length<85;i++){const x=sr(-190,190),z=sr(-190,190);if(inBase(x,z,6)||z>38&&Math.abs(x-roadX(z))<6||Math.hypot(x-LZ.x,z-LZ.z)<12||Math.abs(x-START.x)<9&&Math.abs(z-START.z)<22)continue;RK.push([x,z,sr(.7,2)])}
  RK.push([START.x+2.4,START.z-8.2,.95],[START.x-2.6,START.z-8,1.1]);const im=new THREE.InstancedMesh(rg,MAT.rock,RK.length);RK.forEach(([x,z,s],i)=>{const y=H(x,z);im.setMatrixAt(i,mtx(x,y+s*.15,z,0,sr(0,TAU),0,s));solid(x-s*.68,y-1,z-s*.68,x+s*.68,y+s*.72,z+s*.68,'rock',{cover:s>.9})});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;scene.add(im)}
let DISH,DOC;const TOWERS=[[-46,38],[46,38],[46,-38],[-46,-38]];
const SITE={radar:{x:-12,z:-28.2},fuel:{x:39,z:-31.2},docs:null};
function makeBase(){
  barrack(-34,24,1);barrack(-34,10,1);barrack(-34,-4,1);DOC=hq(24,-20,0);SITE.docs={x:DOC[0],z:DOC[1]};hangar(30,16,3);DISH=radar(-12,-32);fuel(39,-36);TOWERS.forEach(t=>tower(...t));
  // Gjerde med porter i sør og nord, og et hull i vest
  const fence=(ax,fix,a,b)=>{const l=b-a,g=new THREE.PlaneGeometry(l,2.5);const u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*l*7,u.getY(i)*17);const m=(a+b)/2;put('fence',g,ax=='x'?mtx(m,BY+1.25,fix):mtx(fix,BY+1.25,m,0,Math.PI/2));for(let p=a;p<=b+.01;p+=l/Math.round(l/3))put('dark',cyl(.035,.035,3,6),ax=='x'?mtx(p,BY+1.4,fix):mtx(fix,BY+1.4,p));
    for(const y of[2.6,2.8]){put('dark',box(l,.02,.02),ax=='x'?mtx(m,BY+y,fix):mtx(fix,BY+y,m,0,Math.PI/2))}ax=='x'?solid(a,BY-1,fix-.05,b,BY+3,fix+.05,'fence',{s:false}):solid(fix-.05,BY-1,a,fix+.05,BY+3,b,'fence',{s:false})};
  fence('x',44,-52,-4);fence('x',44,4,52);fence('x',-44,-52,-4);fence('x',-44,4,52);fence('z',52,-44,44);fence('z',-52,-44,-16);fence('z',-52,-13,44);
  for(const z of[44,-44])for(const s of[-4,4]){const F=frame(s,z);F.b('concrete',0,-.3,0,.6,2.9,.6);F.b('lamp',0,2.6,0,.3,.2,.3,{col:false})}
  sandbags(-7,47,4);sandbags(7.5,47,4);sandbags(9,40,3,1);sandbags(-9,33,4);sandbags(3,22,5);sandbags(-4,-8,4);sandbags(10,-10,4,1);sandbags(-20,-24,4);sandbags(-4,-38,4);sandbags(6,-39,4);sandbags(-20,31,3,1);sandbags(16,-33,4);
  for(const[x,z,k]of[[-2,56,0],[2.5,62,0],[-16,16,0],[-16,3,0],[4,8,1],[12,-2,1],[-22,-34,1],[27,-33,1]])barrier(x,z,k);
  container(-8,17,0);container(-12.5,17,0);container(14,-34,1);container(47,14,0);container(-46,-20,0);container(-20,38,1);
  truck(6,31,0);truck(-14,-14,1);truck(28,16,3);crates(-2,-20,3);crates(12,36,3);crates(-24,17,2);crates(34,-26,3);crates(16,-12,2);crates(-44,-30,3);barrels(33,-41,5);barrels(-23,3,3);barrels(-40,34,4);barrels(18,30,3);
  for(const[x,z]of[[-18,40],[14,41],[-20,-10],[4,-26],[42,2]]){const F=frame(x,z);F.m('dark',cyl(.05,.08,6),0,3,0);F.m('dark',box(1.1,.06,.06),.5,6,0);F.b('lamp',1,5.88,0,.45,.08,.2,{col:false});F.s(0,0,0,.16,6,.16,'metal')}
  sandbags(-3,96,4,0,4);sandbags(LZ.x-10,LZ.z+4,4,1);sandbags(LZ.x+3,LZ.z-11,4);sandbags(LZ.x+8,LZ.z+9,4)}
function flush(){for(const k in batch){const m=new THREE.Mesh(merge(batch[k]),MAT[k]);m.castShadow=k!='lamp'&&k!='fence';m.receiveShadow=true;scene.add(m);delete batch[k]}}

// ---------- Strålesporing ----------
const HIT={t:0,n:new V3(),type:'',box:null};
function ray(ox,oy,oz,dx,dy,dz,max,o={}){ // treff mot bokser, trær og bakke
  let best=max,type=null,nx=0,ny=1,nz=0,bx=null;const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);
  for(const b of BOX){if(!b.s&&!o.solid)continue;const a=(b.x0-ox)*ix,A=(b.x1-ox)*ix,c=(b.z0-oz)*iz,C=(b.z1-oz)*iz,e=(b.y0-oy)*iy,E=(b.y1-oy)*iy;const x0=Math.min(a,A),z0=Math.min(c,C),y0=Math.min(e,E),t0=Math.max(x0,y0,z0),t1=Math.min(Math.max(a,A),Math.max(c,C),Math.max(e,E));
    if(t0<=t1&&t0>=0&&t0<best){best=t0;type=b.t;bx=b;nx=ny=nz=0;t0==x0?nx=-Math.sign(dx):t0==y0?ny=-Math.sign(dy):nz=-Math.sign(dz)}}
  const hl=dx*dx+dz*dz;if(hl>1e-6)for(const t of TREE){const px=t.x-ox,pz=t.z-oz,k=(px*dx+pz*dz)/hl;if(k<0||k>best)continue;const q=(px-dx*k)**2+(pz-dz*k)**2;if(q<t.r*t.r&&oy+dy*k<t.h&&oy+dy*k>t.h-14){const T=k-Math.sqrt((t.r*t.r-q)/hl);if(T>0&&T<best){best=T;type='tre';bx=null;nx=(ox+dx*T-t.x)/t.r;nz=(oz+dz*T-t.z)/t.r;ny=0}}}
  if(!o.noGround){const st=o.step??1.5;let p=0;for(let t=Math.min(st,best);;t=Math.min(t+st,best)){if(oy+dy*t<H(ox+dx*t,oz+dz*t)){let a=p,b=t;for(let i=0;i<8;i++){const m=(a+b)/2;oy+dy*m<H(ox+dx*m,oz+dz*m)?b=m:a=m}best=b;type='snow';bx=null;nrm(ox+dx*b,oz+dz*b,HIT.n);HIT.t=best;HIT.type=type;HIT.box=null;return HIT}p=t;if(t>=best)break}}
  if(!type)return null;HIT.t=best;HIT.type=type;HIT.box=bx;HIT.n.set(nx,ny,nz);return HIT}
const VV=new V3();
function clear(a,b,step=3){VV.subVectors(b,a);const l=VV.length();if(l<.1)return true;VV.divideScalar(l);return!ray(a.x,a.y,a.z,VV.x,VV.y,VV.z,l-.1,{step})}

// ---------- Navigasjon for fiendene ----------
const NR=196,NW=NR*2+1,NAV=new Uint8Array(NW*NW),COVER=[];
const ni=(x,z)=>(Math.round(z)+NR)*NW+Math.round(x)+NR,free=(x,z)=>Math.abs(x)<NR-1&&Math.abs(z)<NR-1&&!NAV[ni(x,z)];
function makeNav(){for(let z=-NR;z<=NR;z++)for(let x=-NR;x<=NR;x++){const h=H(x,z);if(Math.hypot(x,z)>193||Math.max(Math.abs(H(x+1,z)-h),Math.abs(H(x,z+1)-h))>.95)NAV[ni(x,z)]=1}
  const E=.32;for(const b of BOX)for(let z=Math.ceil(b.z0-E);z<=b.z1+E;z++)for(let x=Math.ceil(b.x0-E);x<=b.x1+E;x++){if(Math.abs(x)>NR||Math.abs(z)>NR)continue;const h=H(x,z);if(b.y1>h+.5&&b.y0<h+1.75)NAV[ni(x,z)]=1}
  for(const t of TREE)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){const X=Math.round(t.x)+x,Z=Math.round(t.z)+z;if(Math.abs(X)<NR&&Math.abs(Z)<NR&&Math.hypot(X-t.x,Z-t.z)<t.r+.4)NAV[ni(X,Z)]=1}
  for(const b of BOX){if(!b.cover)continue;const lx=b.x1-b.x0,lz=b.z1-b.z0,add=(x,z)=>{x=Math.round(x);z=Math.round(z);if(free(x,z)&&!COVER.some(c=>c.x==x&&c.z==z))COVER.push({x,z,low:b.y1-H(x,z)<1.45})};
    for(let i=0;i<=Math.ceil(lx/1.5);i++){const x=lerp(b.x0,b.x1,i/Math.ceil(lx/1.5));add(x,b.z0-.8);add(x,b.z1+.8)}for(let i=0;i<=Math.ceil(lz/1.5);i++){const z=lerp(b.z0,b.z1,i/Math.ceil(lz/1.5));add(b.x0-.8,z);add(b.x1+.8,z)}}
  TREE.forEach(t=>{for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=Math.round(t.x+x*.9),Z=Math.round(t.z+z*.9);if(t.r>.22&&free(X,Z))COVER.push({x:X,z:Z,low:false})}})}
function near(x,z,r=6){x=Math.round(x);z=Math.round(z);if(free(x,z))return[x,z];for(let k=1;k<=r;k++)for(let i=-k;i<=k;i++)for(const[a,b]of[[i,-k],[i,k],[-k,i],[k,i]])if(free(x+a,z+b))return[x+a,z+b];return null}
const G=new Float32Array(NW*NW),FROM=new Int32Array(NW*NW),MARK=new Int32Array(NW*NW);let mark=0;
function lineFree(x0,z0,x1,z1){const l=Math.hypot(x1-x0,z1-z0),n=Math.ceil(l*2);for(let i=1;i<n;i++)if(!free(lerp(x0,x1,i/n),lerp(z0,z1,i/n)))return false;return true}
function path(x0,z0,x1,z1){const a=near(x0,z0),b=near(x1,z1);if(!a||!b)return null;const s=ni(...a),e=ni(...b);mark++;const heap=[],push=(f,i)=>{let k=heap.length;heap.push([f,i]);while(k){const p=k-1>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p}},pop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let c=k*2+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];k=c}}return r};
  const h=i=>{const x=Math.abs(i%NW-e%NW),z=Math.abs((i/NW|0)-(e/NW|0));return(Math.max(x,z)+.41*Math.min(x,z))*1.25};MARK[s]=mark;G[s]=0;FROM[s]=-1;push(h(s),s);let n=0,ok=false;
  while(heap.length&&n++<16000){const c=pop()[1];if(c==e){ok=true;break}const g=G[c];for(let k=0;k<8;k++){const dx=[1,-1,0,0,1,1,-1,-1][k],dz=[0,0,1,-1,1,-1,1,-1][k],i=c+dx+dz*NW;if(i<0||i>=NAV.length||NAV[i]||k>3&&(NAV[c+dx]||NAV[c+dz*NW]))continue;const q=g+(k>3?1.414:1);if(MARK[i]!=mark||q<G[i]-.001){MARK[i]=mark;G[i]=q;FROM[i]=c;push(q+h(i),i)}}}
  if(!ok)return null;const p=[];for(let i=e;i>=0;i=FROM[i])p.push([i%NW-NR,(i/NW|0)-NR]);p.reverse();const o=[p[0]];let i=0;while(i<p.length-1){let j=Math.min(p.length-1,i+18);while(j>i+1&&!lineFree(...p[i],...p[j]))j--;o.push(p[j]);i=j}return o}
