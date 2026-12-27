// Frostlinjen: fiendenes sanser, taktikk og bevegelse
const EN=[],SQ={last:new V3(),t:-99,alarm:0,contact:0,reinf:false};let now=0,DIFF=1;
const DF=[{acc:.042,see:.55,dmg:.6,react:1},{acc:.028,see:.9,dmg:.9,react:.65},{acc:.017,see:1.25,dmg:1.25,react:.4}];
const df=()=>DF[DIFF];
function floorAt(x,z,y){let h=H(x,z);for(const b of BOX)if(b.y1>h&&b.y1<=y+.5&&x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)h=b.y1;return h}
function spawn(x,z,o={}){const n=o.y?[x,z]:near(x,z)||[x,z];const e={p:new V3(n[0],o.y??0,n[1]),yaw:rnd(TAU),hp:100,st:'calm',det:0,spd:0,want:0,phase:rnd(6),crouch:0,crouchA:0,aim:0,aimA:0,pitch:0,fall:0,fdir:1,froll:1,flinch:0,kick:0,leanA:0,look:0,reload:0,mag:30,path:null,pi:0,route:o.route,ri:0,wait:rnd(1,5),tower:!!o.y,next:rnd(.2),target:null,sub:'',subT:0,fireT:0,burst:0,last:new V3(),lastT:-99,sees:false,seenFor:0,cover:null,cycles:0,supp:0,role:EN.length%3,nade:rnd(12,30),stepD:0,...o.set};
  if(!o.y)e.p.y=floorAt(e.p.x,e.p.z,H(e.p.x,e.p.z)+.4);e.b=makeSoldier();EN.push(e);return e}
const eye=(e,o=new V3())=>o.set(e.p.x,e.p.y+lerp(1.62,1.12,e.crouchA),e.p.z);
// Hvor mye granbar som dekker siktlinjen
function foliage(a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz;let n=0;if(l<16)return 0;for(const t of TREE){const k=((t.x-a.x)*dx+(t.z-a.z)*dz)/l;if(k<.02||k>1)continue;const y=lerp(a.y,b.y,k)-(t.h-t.r*36);if(y<.9||y>7)continue;const q=(t.x-a.x-dx*k)**2+(t.z-a.z-dz*k)**2;if(q<1.7*(1-y/9))n++}return n}
const T1=new V3(),T2=new V3(),T3=new V3();
function sight(e){if(P.dead)return 0;eye(e,T1);P.eye(T2);const d=T1.distanceTo(T2),rg=e.tower&&e.st!='combat'?112:e.tower?210:e.st=='combat'?190:e.st=='alert'?120:92;if(d>rg)return 0;
  const a=Math.atan2(-(T2.x-T1.x),-(T2.z-T1.z)),off=Math.abs(((a-e.yaw-e.look*.6+Math.PI*3)%TAU)-Math.PI);if(off>(e.st=='combat'?1.7:1.05)&&d>2.5)return 0;
  let vis=0;if(clear(T1,T2))vis+=.5;T3.copy(T2).y-=P.stance==2?.1:.5;if(clear(T1,T3))vis+=.5;if(!vis)return 0;const f=foliage(T1,T2);if(f>2)return 0;vis*=[1,.42,.16][f];
  return vis*[1,.62,.26][P.stance]*(P.speed>3?1.5:P.speed>.4?1:.4)*(1-(d/rg)**1.4*.85)*(off>.6?.5:1)*(d<12?3:1)}
function go(e,x,z,sp){const p=path(e.p.x,e.p.z,x,z);e.path=p;e.pi=1;e.want=sp;return!!p}
function engage(e,quiet){if(e.hp<=0)return;const first=e.st!='combat';e.st='combat';if(first){e.sub='';e.subT=0;e.path=null;e.fireT=now+df().react*rnd(.8,1.6);if(!quiet){SFX.shout(eye(e));if(!SQ.contact)SQ.contact=now}}}
function spot(e){e.last.copy(P.p);e.lastT=now;SQ.last.copy(P.p);SQ.t=now}
// Lyd fienden kan høre
function heard(p,r,danger){for(const e of EN){if(e.hp<=0)continue;const d=e.p.distanceTo(p);if(d>r)continue;if(e.st=='combat'){if(danger&&now-e.lastT>3){e.last.copy(p);e.lastT=now-2}continue}
  e.st='alert';e.wait=0;const j=d*.12;e.target=new V3(p.x+rnd(-j,j),0,p.z+rnd(-j,j));e.path=null;e.alertT=now;e.det=Math.max(e.det,danger?.6:.35);e.yawT=Math.atan2(-(p.x-e.p.x),-(p.z-e.p.z))}}
function pickCover(e){const me=e.last,flank=e.role==1,base=Math.atan2(e.p.x-me.x,e.p.z-me.z);let best=null,bs=1e9;const c=COVER.filter(c=>{const d=Math.hypot(c.x-e.p.x,c.z-e.p.z),q=Math.hypot(c.x-me.x,c.z-me.z);return d<38&&q>11&&q<110&&!EN.some(o=>o!=e&&o.hp>0&&o.cover&&Math.hypot(o.cover.x-c.x,o.cover.z-c.z)<2.5)});
  for(const k of c){const d=Math.hypot(k.x-e.p.x,k.z-e.p.z),q=Math.hypot(k.x-me.x,k.z-me.z),a=Math.abs(((Math.atan2(k.x-me.x,k.z-me.z)-base+Math.PI*3)%TAU)-Math.PI);k.sc=d*.8+Math.abs(q-(e.role==2?55:28))*.7-(flank?Math.min(a,1.2)*26:0)+rnd(8)}
  c.sort((a,b)=>a.sc-b.sc);for(const k of c.slice(0,9)){const y=floorAt(k.x,k.z,e.p.y+.6);T1.set(k.x,y+.75,k.z);T2.copy(me).y+=1.4;if(clear(T1,T2))continue;T1.y=y+1.55;const s=k.sc+(clear(T1,T2)?0:14);if(s<bs){bs=s;best=k}}return best}
function think(e){
  const v=sight(e);e.sees=v>.02;
  if(e.st!='combat'){e.det=clamp(e.det+(e.sees?v*df().see*(e.st=='alert'?1.7:1)*.15:-.03),0,1);if(e.sees)e.yawT=e.det>.3?Math.atan2(-(P.p.x-e.p.x),-(P.p.z-e.p.z)):e.yawT;
    if(e.det>=1){spot(e);engage(e)}else if(e.det>.45&&e.st=='calm'){e.st='alert';e.alertT=now;e.target=P.p.clone();e.path=null;e.wait=1.2}}
  if(e.st=='calm'){e.aim=0;e.crouch=0;if(e.tower){if((e.wait-=.2)<0){e.wait=rnd(3,7);e.yawT=e.yaw+rnd(-1.4,1.4)}return}
    if(!e.path){if((e.wait-=.2)<0){if(e.route){e.ri=(e.ri+1)%e.route.length;go(e,...e.route[e.ri],1.35);e.wait=rnd(2,8)}else{e.wait=rnd(4,9);e.yawT=e.yaw+rnd(-1.5,1.5)}}}}
  else if(e.st=='alert'){e.aim=.6;e.crouch=0;if(e.tower){if(now-e.alertT>25)e.st='calm';return}
    if((e.wait-=.2)<0&&!e.path){if(now-e.alertT>55&&!SQ.contact){e.st='calm';e.det=0;return}const t=e.target||P.p;if(Math.hypot(t.x-e.p.x,t.z-e.p.z)>3&&!e.arr){go(e,t.x,t.z,2.3);e.arr=true;e.wait=1}else{e.arr=false;e.wait=rnd(2,4);e.yawT=e.yaw+rnd(-1.8,1.8);const n=near(t.x+rnd(-22,22),t.z+rnd(-22,22));if(n)e.target=new V3(n[0],0,n[1])}}}
  else combat(e)}
function combat(e){
  if(e.sees){spot(e);e.seenFor+=.2}else{e.seenFor=0;if(SQ.t>e.lastT&&SQ.t<now-.8){e.last.copy(SQ.last);e.lastT=SQ.t}}
  // Radio til laget
  if(now-SQ.contact>3.5&&now-e.lastT<6)for(const o of EN)if(o.hp>0&&o.st!='combat'&&o.p.distanceTo(e.p)<42){o.last.copy(SQ.last);o.lastT=SQ.t;engage(o,true)}
  const age=now-e.lastT,d=e.p.distanceTo(e.last);e.yawT=Math.atan2(-(e.last.x-e.p.x),-(e.last.z-e.p.z));
  if(age>28&&!e.tower){e.st='alert';e.alertT=now;e.target=e.last.clone();e.path=null;e.det=.4;e.wait=rnd(2);return}
  e.subT-=.2;e.supp=Math.max(0,e.supp-.12);
  if(e.mag<=0&&e.reload<=0){e.reload=2.6;e.sub='hide';e.subT=2.8;SFX.reload(2.4,eye(e))}
  if(e.tower){if(e.sub!='peek'&&e.subT<0){e.sub='peek';e.subT=rnd(3,6)}else if(e.subT<0||e.supp>.8){e.sub='hide';e.subT=rnd(1.2,3)}e.crouch=e.sub=='hide'?1:0;e.aim=1;return}
  // Granat mot en som sitter fast i dekning
  if(now>e.nade&&d<34&&d>11&&age<9&&!e.sees&&!e.path){e.nade=now+rnd(25,45);throwNade(eye(e),e.last,false);SFX.shout(eye(e));return}
  const moving=EN.filter(o=>o.hp>0&&o.st=='combat'&&o.sub=='move').length,n=EN.filter(o=>o.hp>0&&o.st=='combat').length;
  if(!e.sub||(e.cycles>=(e.role==2?5:2)&&e.sub=='hide'&&e.subT<0&&moving<Math.max(1,n*.4))){e.cycles=0;const c=pickCover(e);if(c&&go(e,c.x,c.z,4.7)){e.cover=c;e.sub='move';e.subT=14}else{e.sub='peek';e.subT=3;e.cover=null}return}
  if(e.sub=='move'){e.crouch=0;e.aim=0;if(!e.path||e.subT<0){e.path=null;e.sub='hide';e.subT=rnd(.4,1.2)}else if(e.sees&&d<13){e.path=null;e.sub='peek';e.subT=3}return}
  if(e.sub=='hide'){e.crouch=1;e.aim=.7;if(e.subT<0&&e.supp<.6&&e.reload<=0){e.sub='peek';e.subT=rnd(2.4,4.8);e.fireT=Math.max(e.fireT,now+df().react*rnd(.4,1))}return}
  e.aim=1;e.crouch=e.cover&&e.cover.low||!e.cover?0:0;if(!e.cover&&d>25)e.crouch=1;
  if(e.subT<0||e.supp>1){e.sub='hide';e.subT=rnd(.9,2.2)+e.supp;e.cycles++}
  else if(!e.sees&&age>5&&age<26&&e.cycles>1){const t=near(e.last.x+rnd(-7,7),e.last.z+rnd(-7,7));if(t&&moving<Math.max(1,n*.35)&&go(e,...t,2.6)){e.sub='move';e.subT=9;e.cover=null;e.cycles=0}}}
function enemyFire(e){if(e.st!='combat'||now<e.fireT||e.reload>0||e.mag<=0||P.dead)return;const age=now-e.lastT;if(e.sub=='hide'||e.sub=='move'&&!e.sees||!e.sees&&age>7||e.crouchA>.5&&e.sub=='peek'&&e.cover)return;
  eye(e,T1).y-=.1;P.eye(T2);if(!e.sees)T2.copy(e.last).y+=.9;else T2.y-=P.stance==2?.08:rnd(.05,.6);const d=T1.distanceTo(T2),off=Math.abs(((Math.atan2(-(T2.x-T1.x),-(T2.z-T1.z))-e.yaw+Math.PI*3)%TAU)-Math.PI);if(off>.2||e.aimA<.8)return;
  T3.subVectors(T2,T1).normalize();if(EN.some(o=>{if(o==e||o.hp<=0)return false;VV.subVectors(o.p,e.p);const k=VV.dot(T3);return k>0&&k<d&&VV.lengthSq()-k*k<.6}))return void(e.fireT=now+.4);
  if(!e.sees){const h=ray(T1.x,T1.y,T1.z,T3.x,T3.y,T3.z,7);if(h)return}
  if(e.burst<=0)e.burst=d>90?pick([1,2]):d>35?pick([2,3,4]):pick([3,4,5,6]);
  const s=df().acc*(1+(e.sees?1.6*Math.exp(-e.seenFor*.7):2.2)+e.spd*.5+e.supp*1.5+P.speed*.14)*(d<15?1.6:1)*(d>80?.75:1);T3.x+=(rnd(-1,1)+rnd(-1,1))*s*.6;T3.y+=(rnd(-1,1)+rnd(-1,1))*s*.5+9.8*d/(2*715*715);T3.z+=(rnd(-1,1)+rnd(-1,1))*s*.6;T3.normalize();
  const m=T1.clone().addScaledVector(T3,.8);shoot(m,T3.clone(),715,rnd(26,40)*df().dmg,e);e.kick=1;e.mag--;SFX.shot(m,'ar');puff(m,T3.clone().multiplyScalar(3),.35,1,.05,FIRE,.9);puff(m,T3.clone().multiplyScalar(1.5),.15,1.2,.6,WHITE,.25);flash(m);
  e.burst--;e.fireT=now+(e.burst>0?.1:rnd(.5,1.5)*(1+df().react))}
function hurtEnemy(e,dmg,zone,dir){if(e.hp<=0)return;e.hp-=dmg;e.flinch=1;e.supp+=.7;
  if(e.hp<=0){e.fdir=Math.sin(e.yaw)*-dir.x+Math.cos(e.yaw)*-dir.z>0?1:-1;e.froll=pick([-1,1])*rnd(.4,1);e.path=null;e.want=0;e.aim=0;e.deadT=now;STAT.kills++;if(zone=='hode')STAT.heads++;
    for(const o of EN)if(o.hp>0&&o.p.distanceTo(e.p)<45&&clear(eye(o,T1),T2.copy(e.p).setY(e.p.y+1))){if(o.st=='calm'||o.st=='alert'){o.st='alert';o.alertT=now;o.target=e.p.clone();o.det=Math.max(o.det,.55);o.path=null;o.arr=false;o.wait=.6;o.yawT=Math.atan2(dir.x,dir.z);SFX.shout(eye(o))}}}
  else{spot(e);e.last.addScaledVector(VV.set(rnd(-1,1),0,rnd(-1,1)),5);engage(e)}}
function updEnemies(dt){
  for(const e of EN){const b=e.b;if(e.hp<=0){if(e.fall<1){e.fall=Math.min(1,e.fall+dt*(1.1+e.fall*3.2));if(e.fall==1)SFX.step(e.p,true)}e.spd*=Math.exp(-dt*6);if(now-e.deadT<2){pose(b,e,dt);b.root.position.copy(e.p)}continue}
    if((e.next-=dt)<0){e.next+=.2;think(e)}
    let mv=0;if(e.path){const q=e.path[e.pi];if(!q){e.path=null}else{const dx=q[0]-e.p.x,dz=q[1]-e.p.z,l=Math.hypot(dx,dz);if(l<.35)e.pi++;else{mv=e.want;const s=Math.min(l,e.spd*dt);e.p.x+=dx/l*s;e.p.z+=dz/l*s;if(!(e.st=='combat'&&e.sees&&e.want<3))e.yawT=Math.atan2(-dx,-dz)}}}
    e.spd=lerp(e.spd,mv,1-Math.exp(-dt*7));
    for(const o of EN)if(o!=e&&o.hp>0&&!e.tower&&!o.tower){const dx=e.p.x-o.p.x,dz=e.p.z-o.p.z,l=dx*dx+dz*dz;if(l<.6&&l>.001){const k=dt*1.5/Math.sqrt(l);if(free(e.p.x+dx*k,e.p.z+dz*k)){e.p.x+=dx*k;e.p.z+=dz*k}}}
    if(!e.tower)e.p.y=lerp(e.p.y,floorAt(e.p.x,e.p.z,e.p.y),1-Math.exp(-dt*14));
    if(e.yawT!==undefined){const a=((e.yawT-e.yaw+Math.PI*3)%TAU+TAU)%TAU-Math.PI;e.yaw+=clamp(a,-dt*(e.st=='calm'?2.2:6),dt*(e.st=='calm'?2.2:6))}
    e.look=e.st=='calm'?Math.sin(now*.6+e.phase*0+e.role*2)*.5:0;e.crouchA=lerp(e.crouchA,e.crouch,1-Math.exp(-dt*8));e.aimA=lerp(e.aimA,e.spd>3.4?0:e.aim,1-Math.exp(-dt*8));
    if(e.aim>0){const d=Math.hypot(e.last.x-e.p.x,e.last.z-e.p.z);e.pitch=lerp(e.pitch,e.st=='combat'?clamp(Math.atan2(e.last.y+.9-e.p.y-1.5,d),-.8,.6):0,1-Math.exp(-dt*6))}else e.pitch*=.95;
    if(e.reload>0&&(e.reload-=dt)<=0)e.mag=30;e.phase+=dt*e.spd*2.6/(.62+e.spd*.12);if((e.stepD+=e.spd*dt)>(e.spd>3?1.5:.75)){e.stepD=0;if(e.p.distanceTo(LIS.p)<34)SFX.step(e.p,e.spd>3,e.p.y-H(e.p.x,e.p.z)<.06)}
    enemyFire(e);const near_=e.p.distanceToSquared(LIS.p);b.root.position.copy(e.p);b.root.rotation.y=e.yaw;if(near_<150*150||P.zoom>2||FR%3==0)pose(b,e,dt)}
}
