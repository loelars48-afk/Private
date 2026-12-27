// Frostlinjen: spilleren, kuler, oppdrag, grensesnitt og hovedløkke
const $=i=>document.getElementById(i);let renderer,cam,vmS,vmC,vmSun,FR=0,state='load',flashL;
const CFG={diff:1,gfx:1,tap:0,sens:1,vol:.8};try{Object.assign(CFG,JSON.parse(localStorage.getItem('frostlinjen')||'{}'))}catch(e){}
const saveCfg=()=>{try{localStorage.setItem('frostlinjen',JSON.stringify(CFG))}catch(e){}};
const calmMo=matchMedia('(prefers-reduced-motion: reduce)').matches;
const STAT={kills:0,heads:0,shots:0,hits:0,t:0};
// ---------- Spilleren ----------
const P={p:new V3(),v:new V3(),yaw:0,pitch:0,stance:0,h:1.68,stam:1,hp:100,bleed:0,band:3,nades:3,lean:0,ground:true,speed:0,dead:0,zoom:1,ads:0,rec:0,recY:0,bob:0,supp:0,hold:0,use:0,
  eye(o=new V3()){return o.copy(cam.position)}};
const WPN=[{id:'ar',n:'HK416',rpm:800,v:880,mag:30,n0:6,dmg:62,rec:.0105,fov:46,zero:100,auto:true,rl:2.5,scope:[1,3,6],sup:true},{id:'dmr',n:'HK417 skarpskytter',rpm:260,v:790,mag:20,n0:4,dmg:110,rec:.021,fov:20,zero:100,rl:2.9,scope:[4,8,12]},{id:'pistol',n:'Glock 17',rpm:380,v:375,mag:17,n0:3,dmg:36,rec:.017,fov:58,zero:25,rl:1.9}];
let W=0;const w=()=>WPN[W],scoped=()=>{const q=w();return!!q.scope&&q.scope[q.z]>1&&P.ads>.93};const keys={},mouse={l:false,r:false};let vm={sx:0,sy:0,kick:0,sw:1,arms:null};
function resetWeapons(){for(const q of WPN){q.mags=Array(q.n0).fill(q.mag);q.cur=q.mag;q.ch=1;q.z=0;q.auto_=!!q.auto;q.supOn=!!q.sup;q.t=0;q.rel=0;if(q.g.userData.sup)q.g.userData.sup.visible=true}W=0;vm.sw=0}
const fwd=(o=new V3())=>o.set(0,0,-1).applyQuaternion(cam.quaternion);
// ---------- Kuler ----------
const BUL=[],NADE=[],BOMB=[];
function shoot(p,d,v,dmg,own){BUL.push({p,v:d.multiplyScalar(v),dmg,v0:v,own,l:2.2,o:p.clone(),crack:false,pen:1})}
function flash(p){flashL.position.copy(p);flashL.intensity=26}
const segS=(a,d,l,c,r)=>{T3.subVectors(c,a);const k=clamp(T3.dot(d),0,l);const q=T3.lengthSq()-k*k+(T3.dot(d)-k)**2;return q<r*r?k:-1};
const ZN=[['hode',1.67,.13],['bryst',1.36,.21],['bryst',1.12,.19],['lem',.75,.18],['lem',.38,.17]],HV=new V3(),DV=new V3();
function updBullets(dt){for(let i=BUL.length;i--;){const b=BUL[i];const sp=b.v.length();b.v.multiplyScalar(1-Math.min(.5,sp*.00072*dt));b.v.y-=9.81*dt;b.v.x+=WIND.x*dt*.35;b.v.z+=WIND.z*dt*.35;const l=sp*dt;DV.copy(b.v).normalize();let end=l,hit=null;
    const r=ray(b.p.x,b.p.y,b.p.z,DV.x,DV.y,DV.z,l);let type=null,nn=null,wall=null;if(r){end=r.t;type=r.type;nn=r.n.clone();wall=r.box}
    if(!b.own){for(const e of EN){if(e.hp<=0||e.p.distanceToSquared(b.p)>(l+3)**2)continue;for(const[z,y,rr]of ZN){const f=lerp(1,y>1?.7:.55,e.crouchA);HV.set(e.p.x-Math.sin(e.yaw)*(y>1.3?.1:0),e.p.y+y*f,e.p.z-Math.cos(e.yaw)*(y>1.3?.1:0));const k=segS(b.p,DV,end,HV,rr);if(k>=0){end=k;hit=[e,z];break}}}
      if(!hit)for(const e of EN)if(e.hp>0&&e.st=='combat'){const k=segS(b.p,DV,end,eye(e,HV),1.4);if(k>=0)e.supp=Math.min(1.6,e.supp+.35)}}
    else if(!P.dead){P.eye(HV);const eyeY=HV.y;let k=segS(b.p,DV,end,HV,.15),z='hode';if(k<0)for(let y=eyeY-.35;y>P.p.y+.1;y-=.3){HV.y=y;k=segS(b.p,DV,end,HV,.23);z=y>P.p.y+.8?'bryst':'lem';if(k>=0)break}
      if(k>=0){hurt(b.dmg*(z=='hode'?2.4:z=='lem'?.55:1),b.o);BUL.splice(i,1);continue}
      if(!b.crack){HV.y=eyeY;const c=segS(b.p,DV,l,HV,3.2);if(c>=0){b.crack=true;SFX.crack(HV.copy(b.p).addScaledVector(DV,c));P.supp=Math.min(1,P.supp+.3)}}}
    b.p.addScaledVector(DV,end);
    if(hit){const[e,z]=hit,f=clamp(sp/b.v0+.15,.5,1);impact(b.p,DV.clone().negate(),'kropp');SFX.hit(b.p,'kropp');STAT.hits++;hurtEnemy(e,b.dmg*f*(z=='hode'?4:z=='lem'?.55:1),z,DV);BUL.splice(i,1);continue}
    if(type){impact(b.p,nn,type);SFX.hit(b.p,type);if(type!='snow'&&type!='tre'&&type!='rock')decal(b.p,nn,0);if(!b.own)heardImpact(b.p);
      if(type=='wood'&&b.pen){b.pen=0;b.dmg*=.6;b.v.multiplyScalar(.75);b.p.addScaledVector(DV,.3);continue}BUL.splice(i,1);continue}
    if((b.l-=dt)<0)BUL.splice(i,1)}}
function heardImpact(p){for(const e of EN)if(e.hp>0&&e.st=='calm'&&e.p.distanceTo(p)<11){e.st='alert';e.alertT=now;e.target=p.clone();e.wait=1;e.path=null;e.arr=false;e.det=Math.max(e.det,.5)}}
let DEC,FOOT,di=0,fi=0;const DM=new THREE.Matrix4(),DQ=new THREE.Quaternion();
function decal(p,n){DQ.setFromUnitVectors(new V3(0,0,1),n);DM.compose(HV.copy(p).addScaledVector(n,.006),DQ,VV.setScalar(rnd(.05,.08)));DEC.setMatrixAt(di=(di+1)%120,DM);DEC.instanceMatrix.needsUpdate=true}
function footprint(x,z,yaw,s){nrm(x,z,HV);DQ.setFromUnitVectors(new V3(0,1,0),HV).multiply(QQ.setFromAxisAngle(UP,yaw));DM.compose(new V3(x+Math.cos(yaw)*.13*s,H(x,z)+.012,z-Math.sin(yaw)*.13*s),DQ,VV.set(1,1,1));FOOT.setMatrixAt(fi=(fi+1)%260,DM);FOOT.instanceMatrix.needsUpdate=true}
function throwNade(p,to,mine){const m=new THREE.Mesh(new THREE.SphereGeometry(.045,10,8),MAT.paint);m.castShadow=true;scene.add(m);let v;if(mine){v=fwd().multiplyScalar(15).add(new V3(0,3.2,0)).add(P.v)}else{v=new V3().subVectors(to,p);const d=v.length();v.y=0;v.normalize().multiplyScalar(Math.sqrt(d*9.8)*.76).setY(Math.sqrt(d*9.8)*.66)}NADE.push({p:p.clone(),v,t:3.8,m});SFX.throw()}
function damageAt(p,r,d){for(const e of EN)if(e.hp>0){const q=e.p.distanceTo(p);if(q<r&&clear(HV.copy(p).setY(p.y+.4),eye(e,new V3())))hurtEnemy(e,d*(1-q/r)*1.4,'bryst',new V3().subVectors(e.p,p).normalize())}
  const q=cam.position.distanceTo(p);if(q<r&&clear(HV.copy(p).setY(p.y+.3),cam.position))hurt(d*(1-q/r)*(P.stance==2?.45:1),p);P.supp=Math.max(P.supp,1-q/40);if(!calmMo)P.shake=Math.max(P.shake||0,clamp(1.4-q/45,0,1))}
function updNades(dt){for(let i=NADE.length;i--;){const n=NADE[i];n.v.y-=9.81*dt;const l=n.v.length()*dt;DV.copy(n.v).normalize();const r=ray(n.p.x,n.p.y,n.p.z,DV.x,DV.y,DV.z,l+.05,{step:.3});if(r&&l>.001){n.p.addScaledVector(DV,Math.max(0,r.t-.05));n.v.reflect(r.n).multiplyScalar(r.type=='snow'?.22:.4)}else n.p.addScaledVector(DV,l);n.m.position.copy(n.p);if((n.t-=dt)<0){scene.remove(n.m);explode(n.p);heard(n.p,160,true);damageAt(n.p,11,190);NADE.splice(i,1)}}}
// ---------- Skade ----------
function hurt(d,from){if(P.dead||state!='play')return;P.hp-=d;P.bleed=Math.min(3,P.bleed+(d>18?1:.4));P.shake=calmMo?0:.7;P.hurtT=1;P.pitch+=rnd(-.02,.03);SFX.hurt();HV.subVectors(from,cam.position);P.hitA=Math.atan2(-HV.x,-HV.z);if(P.hp<=0){P.hp=0;P.dead=.001;mouse.l=mouse.r=false;setTimeout(()=>{if(P.dead)dead()},2600)}}
// ---------- Oppdrag ----------
const TASKS=[{id:'radar',t:'Plasser sprengladning på radaren',p:'plassere ladningen'},{id:'fuel',t:'Plasser sprengladning på drivstofflageret',p:'plassere ladningen'},{id:'docs',t:'Ta dokumentene i hovedkvarteret',p:'ta dokumentene'}];
let MISS={done:{},lz:0,heli:0},subT=0;const say=(t,s=5)=>{$('sub').textContent=t;$('sub').style.opacity=1;subT=s;SFX.radio()};
const allDone=()=>TASKS.every(t=>MISS.done[t.id]);
function complete(t){MISS.done[t.id]=1;const s=SITE[t.id];if(t.id=='docs'){docMesh.visible=false;say('Kontroll: Godt jobbet, dokumentene er sikret.')}else{BOMB.push({x:s.x,z:s.z,t:25,id:t.id,b:0});say('Ladningen er aktiv. 25 sekunder. Kom deg vekk!')}
  if(allDone())setTimeout(()=>state!='menu'&&say('Kontroll: Alle mål er tatt. Gå til landingssonen i øst, merket på kompasset.',7),4500);tasks()}
function tasks(){$('task').innerHTML=TASKS.map(t=>`<div class="${MISS.done[t.id]?'done':''}">${t.t}</div>`).join('')+(allDone()?`<div>${MISS.lz>0?'Hold landingssonen til helikopteret lander':'Kom deg til landingssonen'}</div>`:'')}
function updMission(dt){
  for(let i=BOMB.length;i--;){const b=BOMB[i];b.t-=dt;if((b.b-=dt)<0){b.b=b.t<6?.25:1;SFX.beep(new V3(b.x,BY+1,b.z))}if(b.t<0){BOMB.splice(i,1);const p=new V3(b.x,BY+1.5,b.z);explode(p,2);if(b.id=='fuel'){for(const q of[[37,-37],[41,-35],[39,-39]])setTimeout(()=>{const z=new V3(q[0],BY+2,q[1]);explode(z,2.4);damageAt(z,18,260)},rnd(150,900));FIRES.push(new V3(39,BY+1,-36),new V3(37,BY+1,-34))}else{DISH.userData.v=.01;FIRES.push(new V3(-12,BY+2,-32))}damageAt(p,20,300);heard(p,400,true);alarmOn()}}
  if(DISH.userData.v){const u=DISH.userData;u.v+=dt*9.8;DISH.position.y=Math.max(BY+2.6,DISH.position.y-u.v*dt);if(DISH.position.y>BY+2.7){DISH.rotation.z+=dt*.9;DISH.rotation.x+=dt*.4}}else DISH.rotation.y+=dt*.5;
  for(const f of FIRES)if(Math.random()<dt*22){puff(HV.copy(f).add(vr(.9)),new V3(rnd(-.4,.4),rnd(1.5,3.5),rnd(-.4,.4)),rnd(.5,1.1),-.5,rnd(.4,.8),FIRE,.55,{drag:.5});if(Math.random()<.35)puff(HV,new V3(0,rnd(2,4),0),1,1.6,rnd(4,7),[.08,.08,.085],.6,{drag:.35,g:-.6})}
  if(SQ.contact&&!SQ.alarm&&now-SQ.contact>5&&EN.some(e=>e.hp>0&&e.st=='combat'))alarmOn();
  if(SQ.alarm&&!SQ.reinf&&now-SQ.alarm>16){SQ.reinf=true;for(let i=0;i<6;i++){const e=spawn(-3+i*1.4,-74-i,{});e.last.copy(SQ.t>0?SQ.last:HV.set(0,BY,0));e.lastT=now-1;engage(e,true)}say('Kontroll: Forsterkninger kommer inn fra nord.')}
  // Bruk
  let near_=null;for(const t of TASKS)if(!MISS.done[t.id]&&Math.hypot(SITE[t.id].x-P.p.x,SITE[t.id].z-P.p.z)<2.6)near_=t;$('prompt').hidden=!near_;if(near_){$('prompt').firstChild.textContent='Hold F for å '+near_.p;P.use=keys.KeyF?P.use+dt/(near_.id=='docs'?1.6:3.2):0;$('prompt').lastChild.style.width=P.use*100+'%';if(P.use>=1){P.use=0;complete(near_)}}else P.use=0;
  // Uthenting
  if(allDone()){const d=Math.hypot(P.p.x-LZ.x,P.p.z-LZ.z);if(!MISS.lz&&d<20){MISS.lz=.01;tasks();say('Kontroll: Helikopteret er ett minutt unna. Hold stillingen!',6);for(let i=0;i<5;i++){const n=near(LZ.x-46+rnd(-8,8),LZ.z+34+rnd(-8,8),12);if(n){const e=spawn(...n);e.last.copy(P.p);e.lastT=now-1;SQ.last.copy(P.p);SQ.t=now-1;engage(e,true)}}}
    if(MISS.lz){MISS.lz+=dt;const t=MISS.lz-32;if(t>0){HELI.visible=true;const k=smooth(0,24,t),y=H(LZ.x,LZ.z);HELI.position.set(LZ.x+(1-k)*230,y+lerp(70,.05,smooth(4,28,t)),LZ.z-(1-k)*150);HELI.rotation.set((1-k)*.16*(k>.05?1:.3)*-1,Math.atan2(230,-150)*0+2.15*(1-k)+1.2*k,0);HELI.userData.r.rotation.y+=dt*38;HELI.userData.t.rotation.x+=dt*60;const g=HELI.position.y-y;if(g<22)for(let i=0;i<3;i++){const a=rnd(TAU),r=rnd(3,8);puff(HV.set(LZ.x+Math.cos(a)*r,y+.3,LZ.z+Math.sin(a)*r),new V3(Math.cos(a)*9,rnd(.5,2),Math.sin(a)*9),rnd(.8,1.6),2,rnd(.8,1.6),WHITE,.4)}heliSound(.9,HELI.position);
        if(t>28){if(!MISS.land){MISS.land=1;say('Pilot: Vi er nede! Kom deg om bord!')}if(d<6.5)win()}}else if(t>-20&&!MISS.smoke){MISS.smoke=1}}
    if(MISS.lz&&Math.random()<dt*14)puff(HV.set(LZ.x+6,H(LZ.x+6,LZ.z+5)+.2,LZ.z+5),new V3(0,rnd(1,2),0),.4,1.3,rnd(3,5),[.75,.2,.06],.55,{drag:.4,g:-.3})}}
function alarmOn(){if(SQ.alarm)return;SQ.alarm=now;SFX.siren(new V3(0,BY+8,0));for(const e of EN)if(e.hp>0&&e.st=='calm'){e.st='alert';e.alertT=now;e.target=(SQ.t>0?SQ.last:P.p).clone();e.wait=rnd(3);e.path=null}}
const FIRES=[];let HELI,docMesh;
function clearRun(){for(const e of EN)scene.remove(e.b.root);EN.length=BUL.length=BOMB.length=FIRES.length=0;NADE.forEach(n=>scene.remove(n.m));NADE.length=0;Object.assign(SQ,{t:-99,alarm:0,contact:0,reinf:false});pt.forEach(q=>q.l=0)}
function placePlayer(){Object.assign(P,{yaw:.0,pitch:-.1,stance:1,h:1.1,stam:1,hp:100,bleed:0,band:3,nades:3,lean:0,dead:0,ads:0,supp:0,shake:0,hurtT:0,use:0,speed:0,rec:0,recY:0});P.p.set(START.x,H(START.x,START.z-7),START.z-7);P.v.set(0,0,0);resetWeapons();mouse.l=mouse.r=false;for(const k in keys)delete keys[k]}
function newRun(){clearRun();DIFF=CFG.diff;Object.assign(STAT,{kills:0,heads:0,shots:0,hits:0,t:0});MISS={done:{},lz:0};HELI.visible=false;docMesh.visible=true;DISH.userData={};DISH.position.y=BY+8.6;DISH.rotation.set(0,0,0);placePlayer();
  TOWERS.forEach(t=>spawn(t[0],t[1],{y:BY+5.34}));const R=[[[0,50],[-20,50],[20,50]],[[-22,28],[-22,-2],[-6,-2],[-6,28]],[[8,14],[8,-14],[-18,-18],[-2,24]],[[18,-10],[44,-10],[44,-28],[18,-29]],[[-48,30],[-48,-34]],[[-14,-38],[10,-41],[-14,-24]],[[48,34],[48,0]],[[0,56],[6,72],[-14,58]]];
  R.forEach((r,i)=>{spawn(...r[0],{route:r});if(i==0||i==2||i==7)spawn(r[0][0]+2,r[0][1]+1,{route:r})});for(const p of[[-34,24],[-36,10],[22,-18],[28,-19],[30,14],[26,20],[-9,-27],[34,-31]])spawn(...p);
  tasks();say('Kontroll: Basen ligger rett nord for deg, 110 meter fram. Bruk skarpskytterrifla herfra, eller snik deg inn gjennom hullet i gjerdet i vest.',9)}
function retry(){const d=MISS.done;const old=EN.filter(e=>e.hp>0).map(e=>[e.p.x,e.p.z,e.tower,e.route]);clearRun();placePlayer();MISS={done:d,lz:0};HELI.visible=false;old.forEach(o=>spawn(o[0],o[1],o[2]?{y:BY+5.34}:{route:o[3]}));tasks();say('Kontroll: Ny mann inn. Målene som er tatt, er fortsatt tatt.')}
// ---------- Skjermer ----------
function show(s){state=s;$('menu').hidden=s!='menu';$('panel').hidden=!/pause|end/.test(s);$('hud').hidden=s!='play';if(s!='play'){$('map').hidden=true;$('scope').setAttribute('hidden','');mouse.l=mouse.r=false;for(const k in keys)delete keys[k];document.exitPointerLock?.();if(heliG)heliG.gain.value=0}}
function lock(){try{const r=$('c').requestPointerLock?.({unadjustedMovement:true});r?.catch?.(()=>{try{$('c').requestPointerLock()?.catch?.(()=>{})}catch(e){}})}catch(e){}}
function card(h,html,btns){$('card').innerHTML=`<h2>${h}</h2>${html}<div class="row">${btns.map((b,i)=>`<button class="${i?'':'go'}" id="b${i}">${b[0]}</button>`).join('')}</div>`;btns.forEach((b,i)=>$('b'+i).onclick=b[1])}
const stats=()=>{const m=Math.floor(STAT.t/60),s=Math.floor(STAT.t%60);return`<ul><li><span>Tid</span><b>${m} min ${s} s</b></li><li><span>Fiender slått ut</span><b>${STAT.kills}</b></li><li><span>Hodeskudd</span><b>${STAT.heads}</b></li><li><span>Treffsikkerhet</span><b>${STAT.shots?Math.round(STAT.hits/STAT.shots*100):0} %</b></li><li><span>Alarmen gikk</span><b>${SQ.alarm?'Ja':'Nei'}</b></li></ul>`};
function pause(){if(state!='play'||P.dead)return;card('Pause','<p>'+(TASKS.filter(t=>!MISS.done[t.id]).map(t=>t.t).join('. ')||'Kom deg til landingssonen')+'.</p>',[['Fortsett',()=>{lock();show('play')}],['Start på nytt',()=>{lock();show('play');newRun()}],['Til menyen',()=>{clearRun();heli0();show('menu')}]]);show('pause');$('b0').focus()}
const heli0=()=>{HELI.visible=false};
function dead(){card('Du er slått ut','<p>Bruk dekning, len deg ut med Q og E, og flytt deg etter at du har skutt. Fienden prøver å komme rundt deg.</p>'+stats(),[['Prøv igjen herfra',()=>{lock();show('play');retry()}],['Start på nytt',()=>{lock();show('play');newRun()}],['Til menyen',()=>{clearRun();show('menu')}]]);show('end');$('b0').focus()}
function win(){card('Oppdraget er fullført','<p>Du er om bord. Radaren er borte, drivstoffet brenner, og dokumentene er i trygge hender.</p>'+stats(),[['Spill igjen',()=>{lock();show('play');newRun()}],['Til menyen',()=>{clearRun();heli0();show('menu')}]]);show('end');$('b0').focus()}
// ---------- Bevegelse ----------
function blocked(x,z,y,h,r=.32){for(const b of BOX)if(b.y1>y+.48&&b.y0<y+h&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r)return b;return null}
function collide(){const h=[1.75,1.2,.5][P.stance],p=P.p,r=.32;for(let k=0;k<3;k++){const b=blocked(p.x,p.z,p.y,h);if(!b)break;const cx=clamp(p.x,b.x0,b.x1),cz=clamp(p.z,b.z0,b.z1),dx=p.x-cx,dz=p.z-cz,l=Math.hypot(dx,dz);if(l>r)break;if(l>1e-4){p.x=cx+dx/l*(r+.001);p.z=cz+dz/l*(r+.001)}else{const q=[[p.x-b.x0,-1,0],[b.x1-p.x,1,0],[p.z-b.z0,0,-1],[b.z1-p.z,0,1]].sort((a,b)=>a[0]-b[0])[0];p.x+=q[1]*(q[0]+r);p.z+=q[2]*(q[0]+r)}}
  for(const t of TREE){const dx=p.x-t.x,dz=p.z-t.z,m=t.r+.25,l=dx*dx+dz*dz;if(l<m*m&&l>0){const q=Math.sqrt(l);p.x=t.x+dx/q*m;p.z=t.z+dz/q*m}}const R=Math.hypot(p.x,p.z);if(R>190){p.x*=190/R;p.z*=190/R}}
function setStance(s){if(s<P.stance&&blocked(P.p.x,P.p.z,P.p.y,[1.75,1.2,.5][s],.2))return;P.stance=s}
function updPlayer(dt){
  if(P.dead){P.dead=Math.min(1,P.dead+dt*1.3);P.h=lerp(P.h,.22,1-Math.exp(-dt*4));return}
  const f=(keys.KeyW||0)-(keys.KeyS||0),s=(keys.KeyD||0)-(keys.KeyA||0),l=Math.hypot(f,s)||1;let run=keys.ShiftLeft&&f>0&&!mouse.r&&P.stam>.02&&P.stance<2;if(run&&P.stance==1)setStance(0);
  const n=nrm(P.p.x,P.p.z,HV),sx=-Math.sin(P.yaw),sz=-Math.cos(P.yaw),mx=(sx*f+Math.cos(P.yaw)*s)/l,mz=(sz*f-Math.sin(P.yaw)*s)/l,up=-(n.x*mx+n.z*mz)/n.y;
  const base=(run?5.6:[2.9,1.6,.65][P.stance]*(mouse.r?.6:1))*clamp(1-up*.75,.35,1.12)*(P.hp<35?.8:1)*(f<0?.75:1),k=1-Math.exp(-dt*(P.ground?9:1.2));const tx=(f||s)?mx*base:0,tz=(f||s)?mz*base:0;P.v.x=lerp(P.v.x,tx,k);P.v.z=lerp(P.v.z,tz,k);
  P.stam=clamp(P.stam+(run?-dt/11:dt/(P.speed>1?16:8)),0,1);P.running=run;
  if(up>1.15&&P.ground&&(f||s)){P.v.x*=.2;P.v.z*=.2}
  P.p.x+=P.v.x*dt;P.p.z+=P.v.z*dt;collide();P.v.y-=9.81*dt;const g=floorAt(P.p.x,P.p.z,P.p.y);
  if(P.ground&&P.v.y<=0&&P.p.y-g<.45){P.p.y=lerp(P.p.y,g,1-Math.exp(-dt*18));P.v.y=0}else{P.p.y+=P.v.y*dt;P.ground=false;if(P.p.y<=g){const fv=-P.v.y;P.p.y=g;P.ground=true;P.v.y=0;if(fv>4)SFX.step(null,true);if(fv>8.5)hurt((fv-8.5)*14,P.p)}}
  P.speed=Math.hypot(P.v.x,P.v.z);P.h=lerp(P.h,[1.68,1.1,.36][P.stance],1-Math.exp(-dt*(P.stance==2?5:8)));
  let L=(keys.KeyE||0)-(keys.KeyQ||0);if(P.stance==2||run)L=0;if(L){const cx=Math.cos(P.yaw),cz=-Math.sin(P.yaw);if(ray(P.p.x,P.p.y+P.h,P.p.z,cx*L,0,cz*L,.75,{noGround:1}))L=0}P.lean=lerp(P.lean,L,1-Math.exp(-dt*9));
  P.bob+=P.speed*dt*(run?2.05:2.35);const st=Math.floor(P.bob/Math.PI);if(st!=P.stp){P.stp=st;if(P.ground&&P.speed>.6&&P.stance<2){const snow=g-H(P.p.x,P.p.z)<.05;SFX.step(null,run,snow);if(snow)footprint(P.p.x,P.p.z,P.yaw,st%2?1:-1);heard(P.p,run?17:P.stance?3:8,false)}}
  if(P.bleed>0){P.hp-=P.bleed*.75*dt;if(P.hp<=0){P.bleed=.01;hurt(1,P.p)}}
  if(P.bandT>0){P.bandT-=dt;if(P.bandT<=0){P.bleed=0;P.hp=Math.min(100,P.hp+22);P.band--}}
  if((P.beat=(P.beat||0)-dt)<0){P.beat=P.hp<45?1:2.8;if(P.hp<45)SFX.beat();else if(P.stam<.35)SFX.breath()}
  P.supp=Math.max(0,P.supp-dt*.45);P.hurtT=Math.max(0,(P.hurtT||0)-dt*.6);P.shake=Math.max(0,(P.shake||0)-dt*2.2)}
// ---------- Våpenbruk ----------
function reload(){const q=w();if(q.rel>0||P.bandT>0||!q.mags.length&&q.cur<=0||q.cur==q.mag)return;const o=q.mags.filter(m=>m>0);if(!o.length)return;q.rel=q.rl+(q.ch?0:.55);SFX.reload(q.rel)}
function fire(){const q=w();if(q.rel>0||q.t>0||vm.sw<.9||P.running||P.bandT>0)return;if(!q.ch){SFX.click();q.t=.3;mouse.l=false;if(q.mags.some(m=>m>0))reload();return}
  q.t=60/q.rpm;q.cur>0?q.cur--:q.ch=0;STAT.shots++;const d=fwd(),a=9.81*q.zero/(2*q.v*q.v)*1.06;const sp=(P.ads>.8?.0007:.022)*(1+P.speed*.6);d.x+=rnd(-sp,sp);d.y+=rnd(-sp,sp)+a;d.z+=rnd(-sp,sp);d.normalize();
  const m=cam.position.clone().addScaledVector(d,.35);shoot(m,d.clone(),q.v,q.dmg,null);const mz=cam.position.clone().addScaledVector(fwd(DV),.9).add(new V3(P.ads>.5?0:.12,-.1,0).applyQuaternion(cam.quaternion));SFX.shot(null,q.supOn?'sup':q.id);
  if(!q.supOn){flash(mz);vm.fl=.045}for(let i=0;i<3;i++)puff(mz,d.clone().multiplyScalar(rnd(1,4)).add(vr(.3)),.04,.5,rnd(.3,.8),WHITE,q.supOn?.12:.2,{drag:4});if(P.p.y+P.h-H(P.p.x,P.p.z)<.6&&!q.supOn)for(let i=0;i<8;i++)puff(HV.copy(P.p).addScaledVector(d,1.2),vr(1.6).setY(rnd(.3,1.4)),.15,.8,rnd(.5,1),WHITE,.45);
  const cs=vm.case[vm.ci=(vm.ci+1)%8];cs.t=.7;cs.m.position.set(q.g.position.x+.03,q.g.position.y+.05,q.g.position.z-.05);cs.v.set(rnd(1,1.7),rnd(.9,1.6),rnd(-.1,.5));
  const r=q.rec*[1,.78,.5][P.stance]*(P.ads>.5?1:1.25);P.pitch+=r;P.rec+=r*.55;P.yaw+=rnd(-.45,.55)*r;vm.kick=1;heard(P.p,q.supOn?42:q.id=='pistol'?130:210,true)}
function updWeapon(dt){const q=w();q.t-=dt;if(q.rel>0&&(q.rel-=dt)<=0){const o=q.cur;q.mags.sort((a,b)=>b-a);q.cur=q.mags.shift()||0;if(o>0)q.mags.push(o);if(!q.ch&&q.cur>0){q.ch=1;q.cur--}}
  if(vm.next!==undefined){vm.sw-=dt*4;if(vm.sw<=0){W=vm.next;vm.next=undefined;vm.sw=0;mouse.l=false}}else vm.sw=Math.min(1,vm.sw+dt*3.2);
  if(mouse.l&&state=='play'&&!P.dead){fire();if(!w().auto_)mouse.l=false}
  const want=mouse.r&&!P.running&&q.rel<=0&&vm.sw>.8&&!P.dead&&!(P.bandT>0)?1:0;P.ads=clamp(P.ads+(want?1:-1)*dt*(q.id=='pistol'?6:q.id=='dmr'?3.4:4.6),0,1);const rr=P.rec*(1-Math.exp(-dt*6));P.rec-=rr;P.pitch-=rr;vm.kick*=Math.exp(-dt*17);vm.fl=(vm.fl||0)-dt}
const vR=new V3(),vL=new V3(),vS=new V3(),AE=new V3(),aB=new V3();
function drawGun(dt){const q=w(),g=q.g,u=g.userData,a=smooth(0,1,P.ads),b=P.bob,mv=clamp(P.speed/3,0,1.6)*(1-a*.88);WPN.forEach(o=>o.g.visible=o==q);
  vm.sx=lerp(vm.sx,clamp((vm.dx||0)*-.0011,-.05,.05),1-Math.exp(-dt*9));vm.sy=lerp(vm.sy,clamp((vm.dy||0)*.0011,-.05,.05),1-Math.exp(-dt*9));vm.dx=vm.dy=0;vm.run=lerp(vm.run||0,P.running?1:0,1-Math.exp(-dt*8));const r=vm.run,rl=q.rel>0?Math.sin(clamp(1-q.rel/q.rl,0,1)*Math.PI):0,rk=smooth(0,.4,rl),dn=1-smooth(0,1,vm.sw),bd=P.bandT>0?1:0;vm.bd=lerp(vm.bd||0,bd,1-Math.exp(-dt*7));
  const br=Math.sin(now*1.5)*.0025*(1-a);g.position.set(lerp(u.hip.x,0,a)+Math.cos(b)*.011*mv+vm.sx*(1-a*.8)-r*.05,lerp(u.hip.y,-u.sight,a)-Math.abs(Math.sin(b))*.012*mv+br+vm.sy*(1-a*.8)-rk*.03-dn*.35-vm.bd*.4-r*.05,lerp(u.hip.z,-u.ads,a)+vm.kick*(q.id=='pistol'?.035:.028));
  g.rotation.set(vm.kick*(q.id=='pistol'?.12:.018)*(1-a*.6)+vm.sy*1.4*(1-a)+rk*.28-dn*.9-r*.25,-vm.sx*1.4*(1-a)+r*.75+rk*.12,Math.cos(b)*.02*mv+rk*-.42+r*.25+P.lean*-.04);
  if(u.slide)u.slide.position.z=vm.kick>.35||!q.ch&&q.rel<=0?.032:0;const t=q.rel>0?1-q.rel/q.rl:-1;let off=0;if(t>=0)off=t<.3?smooth(.12,.3,t):t<.62?1:1-smooth(.62,.76,t);u.mag.position.copy(u.magPos).add(VV.set(-.05*off,-.3*off,.04*off));
  if(u.dot)u.dot.visible=a>.55&&rk<.1;if(u.sup)u.sup.visible=q.supOn;g.visible=!scoped();g.updateMatrixWorld();
  vR.copy(u.R).applyMatrix4(g.matrixWorld);vL.copy(u.L).applyMatrix4(g.matrixWorld);if(t>=0){vS.copy(u.mag.position).add(VV.set(-.01,-.1,0)).applyMatrix4(g.matrixWorld);vL.lerp(vS,smooth(0,.12,t)*(1-smooth(.8,.95,t)))}
  // Underarmer og hansker
  const A=vm.arms;for(const[s,x,T]of[['R',.24,vR],['L',-.2,vL]]){const arm=A['a'+s],h=A['h'+s];AE.set(x+(s=='L'?-.1:.08),-.42,s=='L'?-.02:.12);aB.subVectors(T,AE).normalize();
    h.quaternion.copy(g.quaternion);if(s=='R'){h.position.copy(T).add(VV.set(.012,.035,.035).applyQuaternion(g.quaternion));h.quaternion.multiply(QQ.setFromEuler(EE.set(1.18,-.18,-1.35,'ZXY')))}else{h.position.copy(T).add(VV.set(-.03,-.035,.05).applyQuaternion(g.quaternion));h.quaternion.multiply(QQ.setFromEuler(EE.set(1.45,.35,.75,'ZXY')))}
    arm.position.copy(h.position).addScaledVector(aB,.0);arm.quaternion.setFromUnitVectors(DOWN,aB.subVectors(AE,h.position).normalize());arm.visible=h.visible=g.visible}
  for(const c of vm.case){c.t-=dt;c.m.visible=c.t>0;if(c.t>0){c.v.y-=6*dt;c.m.position.addScaledVector(c.v,dt);c.m.rotation.x+=dt*22;c.m.rotation.y+=dt*13}}
  vm.flash.visible=vm.fl>0;if(vm.fl>0){vm.flash.position.copy(u.muzzle).applyMatrix4(g.matrixWorld);vm.flash.rotation.z=rnd(TAU);vm.flash.scale.setScalar(rnd(.8,1.2)*(q.id=='pistol'?.6:1))}
  vmSun.position.copy(SUN).applyQuaternion(DQ.copy(cam.quaternion).invert())}
// ---------- Kamera ----------
function updCam(dt){const br=P.stam<.5?1.7:1,holding=keys.ShiftLeft&&P.ads>.7&&P.stam>.03;if(holding)P.stam=Math.max(0,P.stam-dt/9);P.hold=lerp(P.hold,holding?1:0,1-Math.exp(-dt*5));
  const k=lerp(.0011,.0031,1-P.ads)*[1.25,.8,.35][P.stance]*br*(1-P.hold*.85)*(1+P.supp*1.5)*(P.ads>.05?1:.4)*(1+P.speed*.5),sx=(Math.sin(now*.9)+Math.sin(now*2.1+1)*.45)*k,sy=(Math.sin(now*1.4+2)*.9+Math.sin(now*.7)*.6)*k,sh=(P.shake||0)**2*.03;
  const bobY=Math.abs(Math.sin(P.bob))*.045*clamp(P.speed/4,0,1)*(1-P.ads*.7),cx=Math.cos(P.yaw),cz=-Math.sin(P.yaw);cam.position.set(P.p.x+cx*P.lean*.42,P.p.y+P.h-bobY-Math.abs(P.lean)*.08,P.p.z+cz*P.lean*.42);const gy=H(cam.position.x,cam.position.z)+.16;if(cam.position.y<gy)cam.position.y=gy;
  cam.rotation.set(clamp(P.pitch+sy+rnd(-sh,sh),-1.5,1.5),P.yaw+sx+rnd(-sh,sh),-P.lean*.2+Math.cos(P.bob)*.003*P.speed*(calmMo?0:.5)+smooth(0,1,P.dead)*1.1,'YXZ');
  const q=w(),sc=scoped();P.zoom=sc?q.scope[q.z]:1;const f=sc?2*Math.atan(Math.tan(14*Math.PI/180)/P.zoom)*180/Math.PI:lerp(70+(P.running?4:0),q.scope?46:q.fov,smooth(0,1,P.ads));cam.fov=sc?f:lerp(cam.fov,f,1-Math.exp(-dt*20));cam.updateProjectionMatrix();
  cam.updateMatrixWorld();LIS.p.copy(cam.position);LIS.r.set(1,0,0).applyQuaternion(cam.quaternion)}
function sunFollow(c){const s=124/sun.shadow.mapSize.x,x=Math.round(c.x/s)*s,z=Math.round(c.z/s)*s;sun.target.position.set(x,c.y,z);sun.position.copy(sun.target.position).addScaledVector(SUN,120)}
// ---------- Grensesnitt ----------
function scopeSvg(){const W_=innerWidth,H_=innerHeight,r=Math.min(W_,H_)*.46,cx=W_/2,cy=H_/2,mil=H_/(2*Math.tan(cam.fov*Math.PI/360))*.001,z=P.zoom,st=z>6?1:2,lb=mil>14?2:mil>7?5:10;let l='';for(let i=st;i*mil<r*.93;i+=st)for(const s of[-1,1]){const t=i%5?4:8;l+=`M${cx+s*i*mil} ${cy-t}v${t*2}M${cx-t} ${cy+s*i*mil}h${t*2}`}let tx='';for(let i=lb;i*mil<r*.9;i+=lb)tx+=`<text x="${cx+13}" y="${cy+i*mil+4}">${i}</text>`;
  return`<defs><radialGradient id="vg"><stop offset=".86" stop-opacity="0"/><stop offset="1" stop-opacity=".9"/></radialGradient></defs><path fill="#050708" fill-rule="evenodd" d="M0 0H${W_}V${H_}H0ZM${cx-r} ${cy}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#vg)"/><path stroke="#0a0d0e" stroke-width="1.3" fill="none" d="M${cx-r} ${cy}H${cx-6}M${cx+6} ${cy}H${cx+r}M${cx} ${cy-r}V${cy-6}M${cx} ${cy+6}V${cy+r}${l}"/><circle cx="${cx}" cy="${cy}" r="1.8" fill="#ff3a20"/><g font-size="13" font-family="Saira,sans-serif" fill="#0a0d0e">${tx}</g><g font-size="16" font-family="Saira,sans-serif" fill="#eef3f6" text-anchor="middle"><text id="rng" x="${cx}" y="${cy+r*.8}" style="paint-order:stroke;stroke:#000;stroke-width:4px"></text></g>`}
let scK='',hk='';const set=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v};
function hud(dt){const q=w();const sc=scoped();$('zoom').hidden=!(q.scope&&P.ads>.5);if(!$('zoom').hidden)set('zoom','Zoom '+q.scope[q.z]+'x. Rullehjul eller V');if(sc){const k=P.zoom+innerWidth+'x'+innerHeight;if(k!=scK){$('scope').innerHTML=scopeSvg();scK=k}$('scope').removeAttribute('hidden');if(FR%8==0){fwd(DV);const r=ray(cam.position.x,cam.position.y,cam.position.z,DV.x,DV.y,DV.z,600,{step:4});let d=r?r.t:0;for(const e of EN)if(e.hp>0){const k=segS(cam.position,DV,d||600,eye(e,HV),.9);if(k>0)d=k}const drop=d?(.5*9.81*(d/q.v)**2/d-9.81*q.zero/(2*q.v*q.v))*1000*1.08:0;$('rng').textContent=(d?Math.round(d)+' m, hold '+Math.max(0,drop).toLocaleString('nb-NO',{maximumFractionDigits:1})+' streker over':'Ingen avstand')+', '+P.zoom+'x'}}else $('scope').setAttribute('hidden','');
  set('ammo',q.rel>0?'Lader':String(q.cur+q.ch));set('mode',q.mags.filter(m=>m>0).length+' magasiner, '+(q.auto_?'auto':'enkeltskudd'));set('wname',q.n+(q.supOn?' med lyddemper':''));set('stance',['Står','På huk','Ligger'][P.stance]);set('kit',P.bandT>0?'Forbinder såret':P.nades+' granater, '+P.band+' bandasjer');$('bleed').hidden=!P.bleed||P.bandT>0;$('hp').firstChild.style.width=P.hp+'%';$('hp').firstChild.style.background=P.hp<35?'#ff6b4a':'';$('stam').firstChild.style.width=P.stam*100+'%';
  $('hurt').style.opacity=clamp((P.hurtT||0)*.7+(P.hp<40?(40-P.hp)/60:0)+P.supp*.15,0,1);$('fade').style.opacity=P.dead?smooth(.4,1,P.dead)*.75:0;if((subT-=dt)<0)$('sub').style.opacity=0;
  let m=0,me=null;for(const e of EN)if(e.hp>0&&e.st!='combat'&&e.det>m&&e.sees){m=e.det;me=e}const s=$('seen');s.hidden=!me;if(me){const a=P.yaw-Math.atan2(-(me.p.x-P.p.x),-(me.p.z-P.p.z));s.firstChild.style.transform=`rotate(${a}rad) translateY(-90px)`;s.firstChild.style.opacity=.3+m*.7;s.firstChild.style.background=m>.6?'#ff7a4d':'#fff'}
  // Kompass
  const c=$('cmp'),dp=Math.min(2,devicePixelRatio||1),cw=c.clientWidth,ch=46;if(c.width!=cw*dp|0){c.width=cw*dp;c.height=ch*dp}const g=c.getContext('2d');g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,cw,ch);g.fillStyle='#0f171b99';g.fillRect(0,0,cw,30);g.textAlign='center';const hd=-P.yaw*180/Math.PI,px=cw/110;g.fillStyle='#eef3f6';for(let a=Math.ceil((hd-55)/5)*5;a<hd+55;a+=5){const x=cw/2+(a-hd)*px,n=((a%360)+360)%360,L={0:'N',45:'NØ',90:'Ø',135:'SØ',180:'S',225:'SV',270:'V',315:'NV'}[n];if(L){g.font='600 15px Saira,sans-serif';g.fillText(L,x,20)}else if(n%15==0){g.font='13px Saira,sans-serif';g.fillText(n,x,20)}else g.fillRect(x-.5,21,1,6)}
  g.fillStyle='#e8502a';g.fillRect(cw/2-1,0,2,6);let used=[];const mk=(X,Z)=>{const a=Math.atan2(X-P.p.x,-(Z-P.p.z))*180/Math.PI,d=((a-hd+540)%360+360)%360-180,x=clamp(cw/2+d*px,8,cw-8);g.beginPath();g.moveTo(x,28);g.lineTo(x-6,36);g.lineTo(x+6,36);g.fill();if(used.some(u=>Math.abs(u-x)<44))return;used.push(x);g.font='600 13px Saira,sans-serif';g.fillText(Math.round(Math.hypot(X-P.p.x,Z-P.p.z))+' m',clamp(x,20,cw-20),46)};if(allDone())mk(LZ.x,LZ.z);else for(const t of TASKS)if(!MISS.done[t.id])mk(SITE[t.id].x,SITE[t.id].z);
  if(!$('map').hidden&&FR%6==0)drawMap()}
let mapImg;function drawMap(){const c=$('map'),g=c.getContext('2d'),S=840,k=S/SIZE,T=(x,z)=>[(x+SIZE/2)*k,(z+SIZE/2)*k];if(!mapImg){mapImg=document.createElement('canvas');mapImg.width=mapImg.height=S;const q=mapImg.getContext('2d'),d=q.createImageData(S,S);for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i+=4){const X=x/k-SIZE/2,Z=y/k-SIZE/2,h=H(X,Z),l=(H(X+1,Z)-H(X-1,Z)+H(X,Z-1)-H(X,Z+1))*9,ct=Math.floor(h/3)!=Math.floor(H(X+.5,Z)/3)||Math.floor(h/3)!=Math.floor(H(X,Z+.5)/3);const v=ct?-38:l,rd=Z>40&&Math.abs(X-roadX(Z))<2.4;d.data[i]=(rd?200:233)+v;d.data[i+1]=(rd?170:231)+v;d.data[i+2]=(rd?120:218)+v;d.data[i+3]=255}q.putImageData(d,0,0);q.fillStyle='#5b7a52';for(const t of TREE){q.beginPath();q.arc(...T(t.x,t.z),3,0,TAU);q.fill()}q.fillStyle='#39362f';for(const b of BOX)if(b.t!='rock'){const[a,e]=T(b.x0,b.z0);q.fillRect(a,e,Math.max(1.2,(b.x1-b.x0)*k),Math.max(1.2,(b.z1-b.z0)*k))}}
  g.drawImage(mapImg,0,0);g.textAlign='center';g.font='600 20px Saira,sans-serif';const mk=(x,z,t,c,o=-15)=>{const[a,b]=T(x,z);g.fillStyle=c;g.beginPath();g.arc(a,b,9,0,TAU);g.fill();g.lineWidth=5;g.strokeStyle='#eceadb';g.strokeText(t,a,b+o);g.fillText(t,a,b+o)};for(const[id,t]of[['radar','Radar'],['fuel','Drivstoff'],['docs','Hovedkvarter']])if(!MISS.done[id])mk(SITE[id].x,SITE[id].z,t,'#c23a18',id=='docs'?30:id=='radar'?-32:-15);mk(LZ.x,LZ.z,'Landingssone','#1c5f8a');const[a,b]=T(P.p.x,P.p.z);g.save();g.translate(a,b);g.rotate(-P.yaw);g.fillStyle='#111';g.beginPath();g.moveTo(0,-15);g.lineTo(10,11);g.lineTo(0,5);g.lineTo(-10,11);g.fill();g.restore();g.fillStyle='#111';g.fillText('N',S-30,36);g.fillRect(S-31,42,2,30)}
// ---------- Hovedløkke ----------
let lastT=0,slow=0,pr=1;
function gfx(){const q=CFG.gfx;pr=Math.min(devicePixelRatio||1,[.75,1,1.6][q]);renderer.setPixelRatio(pr);const s=[1024,2048,4096][q];if(sun.shadow.mapSize.x!=s){sun.shadow.mapSize.set(s,s);sun.shadow.map?.dispose();sun.shadow.map=null}size()}
function size(){const a=innerWidth,b=innerHeight;renderer.setSize(a,b,false);cam.aspect=vmC.aspect=a/b;cam.updateProjectionMatrix();vmC.updateProjectionMatrix();scK=''}
function tick(dt){now+=dt;STAT.t+=dt;updPlayer(dt);updWeapon(dt);updCam(dt);updBullets(dt);updNades(dt);updEnemies(dt);if(state=='play')updMission(dt)}
function frame_(t){requestAnimationFrame(frame_);const dt=Math.min(.05,(t-lastT)/1000||.016);const raw=t-lastT;lastT=t;FR++;
  if(state=='play'){edge(dt);tick(dt);if(state=='play')hud(dt)}
  else if(state=='menu'){now+=dt;const a=now*.02+.5;cam.position.set(Math.sin(a)*74+4,30,Math.cos(a)*74);cam.lookAt(4+Math.cos(a)*-22,6,Math.sin(a)*22);cam.fov=48;cam.updateProjectionMatrix();DISH.rotation.y+=dt*.5;$('hurt').style.opacity=$('fade').style.opacity=0}
  if(state!='pause'){updParticles(dt);skyMat.uniforms.t.value=now;const u=snowP.material.uniforms;u.t.value=now;u.c.value.copy(cam.position);u.w.value.copy(WIND);u.h.value=PT.material.uniforms.h.value=innerHeight*pr;blast.intensity*=Math.exp(-dt*7);flashL.intensity*=Math.exp(-dt*38)}
  sunFollow(state=='menu'?new V3(0,BY,0):cam.position);
  renderer.clear();renderer.render(scene,cam);if(state=='play'||state=='pause'){if(state=='play'&&!P.dead)drawGun(dt);if(!P.dead){renderer.clearDepth();renderer.render(vmS,vmC)}}
  // Senk oppløsningen litt hvis maskinen ikke henger med
  if(state=='play'&&raw>26&&raw<200){if(++slow>150&&pr>.6){pr=Math.max(.6,pr*.85);renderer.setPixelRatio(pr);size();slow=0}}else slow=Math.max(0,slow-1)}
// ---------- Styring ----------
let locked=false,cur={x:0,y:0,on:false};
function edge(dt){if(locked||!cur.on)return;const e=(v,m)=>v<m*.06?-1:v>m*.94?1:0;P.yaw-=e(cur.x,innerWidth)*dt*1.8;P.pitch=clamp(P.pitch-e(cur.y,innerHeight)*dt*1.1,-1.45,1.45)}
document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked&&!l&&state=='play'&&!P.dead)pause();locked=l});
addEventListener('mousemove',e=>{cur={x:e.clientX,y:e.clientY,on:true};if(state!='play'||P.dead)return;const s=.0021*CFG.sens*Math.tan(cam.fov*Math.PI/360)/Math.tan(35*Math.PI/180),mx=clamp(e.movementX,-300,300),my=clamp(e.movementY,-300,300);P.yaw-=mx*s;P.pitch=clamp(P.pitch-my*s,-1.45,1.45);vm.dx=(vm.dx||0)+mx;vm.dy=(vm.dy||0)+my});
$('c').addEventListener('mousedown',e=>{if(state!='play'||P.dead)return;if(!locked)lock();if(e.button==0)mouse.l=true;if(e.button==2)mouse.r=CFG.tap?!mouse.r:true;e.preventDefault()});
addEventListener('mouseup',e=>{if(e.button==0)mouse.l=false;if(e.button==2&&!CFG.tap)mouse.r=false});addEventListener('contextmenu',e=>{if(state!='menu')e.preventDefault()});
addEventListener('wheel',e=>{if(state!='play')return;const q=w();if(vm.wh&&performance.now()-vm.wh<180)return;vm.wh=performance.now();if(q.scope&&(P.ads>.2||mouse.r))zoom(e.deltaY<0?1:-1);else{swap((W+(e.deltaY>0?1:2))%3)}},{passive:true});
function zoom(d,loop){const q=w();if(!q.scope)return;const n=q.z+d;q.z=loop?n%q.scope.length:clamp(n,0,q.scope.length-1);scK='';SFX.click(0,.12,1800)}
function swap(i){if(i==W||vm.next!==undefined)return;w().rel=0;vm.next=i;P.ads=0}
addEventListener('keydown',e=>{if(e.code=='Escape'||e.code=='KeyP'){if(state=='play')pause();return}if(state!='play')return;if(/Space|Arrow|Tab|Key[A-Z]/.test(e.code)&&!e.ctrlKey&&!e.metaKey)e.preventDefault();if(e.repeat)return;keys[e.code]=1;if(P.dead)return;
  switch(e.code){case'KeyC':setStance(P.stance==1?0:1);break;case'KeyZ':setStance(P.stance==2?0:2);break;case'KeyR':reload();break;case'KeyV':if(!mouse.r){mouse.r=true;if(w().scope&&w().scope[w().z]==1)zoom(1)}else zoom(1,true);break;case'KeyX':mouse.r=!mouse.r;break;case'KeyB':if(w().auto){w().auto_=!w().auto_;SFX.click(0,.2)}break;case'KeyT':if(w().sup){w().supOn=!w().supOn;SFX.click(0,.25,1500)}break;case'Digit1':swap(0);break;case'Digit2':swap(1);break;case'Digit3':swap(2);break;
    case'KeyG':if(P.nades>0){P.nades--;throwNade(cam.position.clone().addScaledVector(fwd(),.5),null,true)}break;case'KeyH':if(P.band>0&&!(P.bandT>0)&&(P.bleed||P.hp<100)){P.bandT=3.6;SFX.reload(3)}break;case'KeyM':$('map').hidden=!$('map').hidden;if(!$('map').hidden)drawMap();break;
    case'Space':if(P.stance)setStance(P.stance-1);else if(P.ground&&P.stam>.12){P.v.y=3.7;P.ground=false;P.stam-=.1}break}});
addEventListener('keyup',e=>{delete keys[e.code]});addEventListener('blur',()=>{for(const k in keys)delete keys[k];pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});addEventListener('resize',()=>renderer&&cam&&size());
function menuUi(){for(const k of['diff','gfx','tap'])for(const b of $(k).children){b.setAttribute('aria-pressed',b.dataset.v==CFG[k]);b.onclick=()=>{CFG[k]=+b.dataset.v;saveCfg();menuUi();if(k=='gfx')gfx()}}$('sens').value=CFG.sens;$('vol').value=CFG.vol;vol=CFG.vol}
$('sens').oninput=e=>{CFG.sens=+e.target.value;saveCfg()};$('vol').oninput=e=>{CFG.vol=vol=+e.target.value;if(OUT)OUT.gain.value=vol*1.6;audioUi();saveCfg()};
$('test').onclick=()=>{audioOn();const go_=()=>{audioUi();SFX.shot(null,'ar')};AC&&AC.state!='running'?AC.resume().then(go_,audioUi):go_()};
$('start').onclick=()=>{lock();audioOn();show('play');newRun()};
// ---------- Oppstart ----------
async function boot(){
  if(!window.THREE){$('step').textContent='3D-motoren kunne ikke lastes. Sjekk nettforbindelsen og last siden på nytt.';return}
  const step=async(t,p)=>{$('step').textContent=t;$('load').querySelector('i').style.width=p+'%';await new Promise(r=>setTimeout(r,30))};
  try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'})}catch(e){$('step').textContent='Nettleseren støtter ikke 3D (WebGL). Prøv Chrome eller Edge på en PC.';return}
  renderer.autoClear=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.62;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(70,1,.06,1500);vmS=new THREE.Scene();vmC=new THREE.PerspectiveCamera(50,1,.01,200);
  await step('Lager materialer',15);makeMaterials();await step('Former fjellene',35);makeSky();makeTerrain();await step('Bygger basen',55);makeBase();flush();await step('Planter skogen',70);makeTrees(430);await step('Tegner kart for fienden',85);makeNav();
  makeParticles();blast=new THREE.PointLight(0xffa050,0,70);flashL=new THREE.PointLight(0xffc070,0,14);scene.add(blast,flashL);HELI=makeHeli();
  docMesh=new THREE.Mesh(merge([part(bx(.34,.05,.26),0,0,0,0x5a2a1c),part(bx(.28,.012,.2),.01,.032,0,0xf0ede2)]),new THREE.MeshStandardMaterial({vertexColors:true}));docMesh.position.set(SITE.docs.x,BY+.92,SITE.docs.z);docMesh.rotation.y=.4;scene.add(docMesh);
  const im=(g,c,n,o)=>{const m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,...o}),n);m.frustumCulled=false;DM.makeScale(0,0,0);for(let i=0;i<n;i++)m.setMatrixAt(i,DM);scene.add(m);return m};DEC=im(new THREE.CircleGeometry(.5,9),0x0c0c0c,120,{opacity:.85});const fg=new THREE.CircleGeometry(.5,14);fg.scale(.2,.62,1);fg.rotateX(-Math.PI/2);FOOT=im(fg,0x6f86a3,260,{opacity:.5});
  // Spillerens våpen og armer
  vmS.environment=scene.environment;vmSun=new THREE.DirectionalLight(0xffe2bd,3);vmS.add(vmSun,vmSun.target);for(const q of WPN){q.g=makeWeapon(q.id);q.g.visible=false;vmS.add(q.g)}
  const gg=gloveGeo(),sl=merge([{g:sleeveGeo(.5,.043,.068),c:0xffffff},part(cyl(.047,.047,.03,16),0,-.03,0,0x3b3f38)]);vm.arms={};for(const s of['L','R']){vm.arms['h'+s]=new THREE.Mesh(gg,MAT.body.clone());vm.arms['h'+s].material.map=null;vm.arms['a'+s]=new THREE.Mesh(sl,MAT.sleeve);if(s=='L')vm.arms.hL.scale.x=-1;vm.arms.hL&&(vm.arms.hL.material.side=2);vmS.add(vm.arms['h'+s],vm.arms['a'+s])}
  const br=new THREE.MeshStandardMaterial({color:0xc79a4a,metalness:.9,roughness:.3});vm.case=[];vm.ci=0;for(let i=0;i<8;i++){const m=new THREE.Mesh(cyl(.0045,.0045,.03,8),br);m.visible=false;vmS.add(m);vm.case.push({m,v:new V3(),t:0})}
  const fc=document.createElement('canvas');fc.width=fc.height=128;const q=fc.getContext('2d');q.translate(64,64);for(let i=0;i<9;i++){q.rotate(TAU/9);const g=q.createLinearGradient(0,0,0,-60);g.addColorStop(0,'#fff8d8');g.addColorStop(.35,'#ffb347cc');g.addColorStop(1,'#ff6a0000');q.fillStyle=g;q.beginPath();q.moveTo(-9,0);q.lineTo(0,-rnd(34,62));q.lineTo(9,0);q.fill()}vm.flash=new THREE.Mesh(new THREE.PlaneGeometry(.26,.26),new THREE.MeshBasicMaterial({map:canTex(fc),transparent:true,blending:2,depthWrite:false,toneMapped:false}));vm.flash.visible=false;vmS.add(vm.flash);
  WPN.forEach(q=>{q.mags=[];q.cur=q.mag;q.ch=1});placePlayer();gfx();menuUi();await step('Gjør klar',95);renderer.compile(scene,cam);show('menu');$('load').remove();requestAnimationFrame(frame_)}
boot();
