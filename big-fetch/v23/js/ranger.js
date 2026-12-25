// Robo Lone Ranger: a gunslinger in a tin hat. He turns up while the dog is carrying Tokyo Tower home and he does not let it come close:
// he circles, he shoots, he rolls out of the way, and he is only slow while he reloads. Joints, shield and falls come from robot.js.
import * as THREE from 'three';
import { Rig } from './people.js';
import { BOSS } from './robot.js';
const V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),sm=x=>{x=cl(x);return x*x*(3-2*x);},angd=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const _v=new V3(),_d=new V3();
const SAY={draw:'He is going to draw! Dash when he fires!',fan:'He never stops shooting! Get round the side!',dyna:'Dynamite! Keep moving!',reload:'He is out of bullets! Get him!'};
export const Ranger={
  ranger(){const S=this.S,o=this.owner,a=Math.atan2(o.x-this.pos.x,o.z-this.pos.z),D=Math.min(S*8,Math.hypot(o.x-this.pos.x,o.z-this.pos.z)*.7),L=this.world.HW-90,r=new Rig('mech');this.rgT=0;this.rgD=1;let q=null;
    // he waits where the dog cannot see him, then lands in the open
    for(let k=0;k<14;k++){const b=a+(k%2?-1:1)*k*.16,x=cl(this.pos.x+Math.sin(b)*D,-L,L),z=cl(this.pos.z+Math.cos(b)*D,-L,L);if(this.world.water(x,z)>12){q=[x,z];break;}}if(!q)q=[cl(this.pos.x+Math.sin(a)*D,-L,L),cl(this.pos.z+Math.cos(a)*D,-L,L)];
    Object.assign(r,{k:'mech',rgr:1,nm:'Robo Lone Ranger',rig:r,kk:44,x:q[0],z:q[1],a:a+Math.PI,hp:BOSS,cd:1.6,f:0,st:'land',t:0,inv:9,intro:0,sh:0,shT:-9,vx:0,vz:0,last:'',am:12,od:Math.random()<.5?1:-1,y:900,gl:0,gr:0});r.world(44);this.enemies.push(r);this.radio('r_rg',1);this.say('Something is falling out of the sky!');this.snd.play('jet',.6,.6);},
  bossUp(){return this.enemies.find(e=>(e.liz||e.rgr)&&e.st!=='rag'&&!e.dead);},
  // down from the sky on one knee, then he stands and tips his hat
  landing(e,dt){const K=e.kk,F=this.fx,d=e.t,gy=Math.max(0,this.world.hill(e.x,e.z));e.t+=dt;const t=e.t,on=x=>d<x&&t>=x,T=1.5,u=cl(t/T);e.y=gy+(1-u*u)*K*14;const k=sm((t-T-.9)/.7),tip=sm((t-T-1.7)/.3)*(1-sm((t-T-2.7)/.3));
    if(u<1){e.p={lean:.2,al:-.3,ar:-.3,el:-.5,er:-.5,alz:1.1,arz:1.1,ll:-.9,lr:.3,kl:1.3,kr:.9};if(Math.random()<dt*50)F.add(1,e.x+rnd(-4,4),e.y,e.z+rnd(-4,4),K*.16,{l:.3,gr:4,a:.9});if(t>.5&&Math.random()<dt*20)F.dust(e.x+rnd(-1,1)*K*.6,gy,e.z+rnd(-1,1)*K*.6,K*.1,1);}
    else e.p={lean:lerp(.55,.02,k),y:lerp(-.36,0,k),al:lerp(-.5,-.1,k),ar:lerp(.7,-.1,k)-2.45*tip,el:lerp(-.3,-.3,k),er:-.3-1.5*tip,alz:lerp(.2,.3,k),arz:lerp(.7,.3,k)-.2*tip,ll:lerp(-1.5,-.05,k),lr:lerp(.25,.05,k),kl:lerp(1.5,.1,k),kr:lerp(1.5,.1,k),hx:lerp(.45,0,k)+.3*tip};
    if(on(T)){this.shake(1);this.jolt(2);F.ring(e.x,gy+2,e.z,K*1.5);F.ring(e.x,gy+2,e.z,K*.9);F.dust(e.x,gy,e.z,K*.6,16);F.rocks(e.x,gy+3,e.z,K*.3,16,0,K*1.2,0,[.33,.31,.29]);for(let i=0;i<4;i++)this.ruin.stamp(3,e.x+rnd(-1,1)*K*.3,e.z+rnd(-1,1)*K*.3,K*rnd(.6,1));this.snd.play('boom',1,.55);this.snd.real('metal',1.2,.5);const L=[];this.world.near(this.world.bcell,e.x,e.z,K*.6,b=>{if(b.top>0)L.push(b);});for(const b of L)this.hitB(b,0,new V3(b.x-e.x,14,b.z-e.z).setLength(K*.7));}
    if(on(T+1.7)){this.pop_('Robo Lone Ranger!',1);this.say('A robot cowboy?! Dash when he draws!');this.ui.boss(1,false,e.nm);this.snd.real('bbot_town',1.3);}
    if(t>T+3.1){e.st='come';e.t=0;e.inv=0;e.cd=.4;}e.world(K);},
  gunAt(e,l,o=new V3()){return o.set(0,-.29-.62,.10).multiplyScalar(e.kk).applyMatrix4(l?e.J.fL:e.J.fR);},
  // arms that point at something. A straight arm hangs down, so forward is a quarter turn back
  aim(e,l,w){const up=-Math.atan2(1.27*e.kk+(e.y||0)-this.pos.y-this.S*.72,Math.hypot(this.pos.x-e.x,this.pos.z-e.z));const n=l?'al':'ar',m=l?'el':'er',z=l?'alz':'arz';e.p[n]=lerp(e.p[n],-1.52-up,w);e.p[m]=lerp(e.p[m],-.04,w);e.p[z]=lerp(e.p[z]??.2,-.05,w);},
  slug(e,l,sp,o={}){const S=this.S,rt=this.ph.rate**.75,K=e.kk,g=this.gunAt(e,l),p=this.pos,v=S*(o.v||5.2)*rt,D=Math.hypot(p.x-g.x,p.z-g.z)||1,T=D/v,ld=o.lead??.55,tx=p.x+this.vel.x*T*ld,tz=p.z+this.vel.z*T*ld;_d.set(tx-g.x,p.y+S*.72-g.y,tz-g.z).normalize();const a=rnd(-sp,sp)+(o.a||0),c=Math.cos(a),s=Math.sin(a);
    this.shoot({k:'slug',x:g.x,y:g.y,z:g.z,vx:(_d.x*c+_d.z*s)*v,vy:(_d.y+rnd(-sp,sp)*.25)*v,vz:(_d.z*c-_d.x*s)*v,r:K*.05,s:K*(o.big?.11:.065),dmg:o.dmg||4,l:4,big:o.big});
    this.fx.add(1,g.x,g.y,g.z,K*(o.big?.5:.26),{l:.12,a:1,gr:K*.6});this.fx.add(0,g.x,g.y,g.z,K*.12,{l:.9,gr:K*.18,vx:_d.x*K*.4,vz:_d.z*K*.4,a:.55,c:[.9,.88,.84]});this.fx.sparks(g.x,g.y,g.z,K*.22,3);this.snd.play('cannon',o.big?1:.55,o.big?.75:rnd(1.25,1.5),[e.x,e.z]);e[l?'gl':'gr']=1;e.am--;},
  // a sideways roll, away from the dog
  tumble(e,s,inv=.45){const dx=this.pos.x-e.x,dz=this.pos.z-e.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;e.st='roll';e.t=0;e.n=0;e.rx=uz*s*.9-ux*.45;e.rz=-ux*s*.9-uz*.45;const q=Math.hypot(e.rx,e.rz);e.rx/=q;e.rz/=q;e.inv=Math.max(e.inv,inv);this.beamOff(e);this.snd.play('whoosh',.8,.7,[e.x,e.z]);},
  // true if the blow meets thin air. A full wind-up always lands, and so does anything while he reloads . Nobody hits him while he is down
  sidestep(e,dir,Q){if(e.st==='tum')return true;if(e.st==='land'||e.st==='roll'||e.st==='up')return true;if(e.st==='reload'||e.st==='stag'||Q>.6||e.dkT>this.t)return false;const angry=e.hp<BOSS*.5;if(Math.random()>(angry?.75:.6))return false;e.dkT=this.t+1.1;this.tumble(e,Math.random()<.5?1:-1);this.pop_('Too slow!');return true;},
  // everything he does on his feet
  gunman(e,dt,dx,dz,d,angry){const S=this.S,K=e.kk,rt=this.ph.rate**.55/* quick hands for his size */,live=this.mode==='play',want=Math.atan2(dx,dz),ux=dx/(d||1),uz=dz/(d||1),fx=Math.sin(e.a),fz=Math.cos(e.a),L=this.world.HW-30;e.y=Math.max(0,this.world.hill(e.x,e.z));e.hl=e.st==='fan'||e.st==='dyna';
    e.gl=Math.max(0,e.gl-dt*5);e.gr=Math.max(0,e.gr-dt*5);const kick=()=>{e.p.al-=e.gl*.45;e.p.ar-=e.gr*.45;e.p.lean=(e.p.lean||0)-(e.gl+e.gr)*.05;};
    if(e.st==='shoulder'){e.st='roll';e.t=0;}
    const move=(vx,vz)=>{e.x=cl(e.x+vx*dt,-L,L);e.z=cl(e.z+vz*dt,-L,L);const b=this.inB(e.x+Math.sign(vx)*4,e.z+Math.sign(vz)*4,K*.14);if(b)this.hitB(b,0,_v.set(vx*.6,5,vz*.6).clone());};
    // the dog is coming: out of the way. Not while he reloads, and not twice in a row
    const closing=-(this.vel.x*ux+this.vel.z*uz);if(live&&e.st!=='roll'&&e.st!=='reload'&&e.st!=='draw'&&!(e.rlT>this.t)&&d<S*2.7+K*.3&&(this.dashT>0||closing>S*1.1*rt)){e.rlT=this.t+(angry?2.2:3);if(Math.random()<(angry?.85:.7))this.tumble(e,Math.random()<.5?1:-1);}
    if(e.st==='roll'){e.t+=dt*rt*2.1;const t=e.t,q=cl(t),v=S*5.6*rt*(1-q*.7);move(e.rx*v,e.rz*v);e.a+=angd(e.a,want)*dt*3;const c=Math.sin(q*Math.PI);e.y+=c*K*.22;e.p={lean:.9*c,roll:-c*1.1*Math.sign(e.rx*Math.cos(e.a)-e.rz*Math.sin(e.a)),y:-.18*c,al:-1.5,ar:-1.5,el:-.2,er:-.2,alz:.1,arz:.1,ll:-1.2*c,lr:-.6*c,kl:1.7*c,kr:1.5*c,hx:-.6*c};e.world(K);if(t>.35&&e.n<2&&e.am>0){e.n++;this.slug(e,e.n%2,.10);}if(Math.random()<dt*30)this.fx.dust(e.x,0,e.z,K*.18,2);if(t>1.1){e.st='come';e.cd=Math.min(e.cd,.35);this.shake(.3);this.snd.play('step',1,.5,[e.x,e.z]);}return;}
    if(e.st==='come'){const R=S*4.6,far=d>S*17;if(far&&live&&!this.air&&d>S*20){/* he keeps up */e.x+=ux*S*1.9*rt*dt;e.z+=uz*S*1.9*rt*dt;}
      e.a+=cl(angd(e.a,want)*4,-2.4,2.4)*dt;const v=S*(angry?2.3:1.9)*rt,rad=cl((d-R)/(S*1.6),-1,1),sx=uz*e.od,sz=-ux*e.od;if(!live||!(e.odT>this.t)){e.odT=this.t+rnd(1.6,3.6);if(Math.random()<.45)e.od*=-1;}let vx=(sx*(1-Math.abs(rad)*.6)+ux*rad)*v,vz=(sz*(1-Math.abs(rad)*.6)+uz*rad)*v;if(!live){vx=vz=0;}if(Math.abs(e.x+vx)>L||Math.abs(e.z+vz)>L)e.od*=Math.random()<.1?-1:1;move(vx,vz);
      const m=Math.hypot(vx,vz)/v||0,pf=e.f;e.f+=dt*(angry?6:5.2)*m;if(m>.2&&Math.floor(pf/Math.PI)!==Math.floor(e.f/Math.PI)){this.snd.play('step',.55,.55,[e.x,e.z]);this.fx.dust(e.x,0,e.z,K*.16,2);this.shake(.08);}e.gait(e.f,.2*m);e.p.ar=-.35;e.p.al=-.35;e.p.er=-1.1;e.p.el=-1.1;e.p.arz=.35;e.p.alz=.35;
      // pot shots on the move
      if(live&&e.am>3&&!this.fly&&d<S*13&&(e.pot=(e.pot??1)-dt)<0&&(this.calm||0)<this.t){e.pot=angry?rnd(.45,.8):rnd(.8,1.3);e.w=this.t+.35;e.wl=!e.wl;e.pw=1;}
      if(e.w>this.t){const q=1-(e.w-this.t)/.35;this.aim(e,e.wl,sm(q*3));if(q>.45&&e.pw){e.pw=0;e.world(K);this.slug(e,e.wl,.06);}}else if(e.w>this.t-.25)this.aim(e,e.wl,1-(this.t-e.w)*4);
      kick();e.world(K);
      if(live&&e.am<=3){this.start_(e,'reload');return;}
      if(e.cd<0&&live&&!this.fly&&(this.calm||0)<this.t&&Math.abs(angd(e.a,want))<.5){const o=[];if(d<S*2.0+K*.2)o.push('boot','boot');else if(d<S*15){o.push('volley','volley','fan','dyna');if(d>S*2.6)o.push('draw');}const c=o.filter(q=>q!==e.last);if(c.length)this.start_(e,c[Math.random()*c.length|0]);}return;}
    const turn=e.st==='draw'?(e.t<1?2.2:0):e.st==='reload'?.5:1.9;e.a+=cl(angd(e.a,want)*4,-turn,turn)*dt;
    if(e.st==='volley'){ // six aimed shots, left, right, left
      e.t+=dt*rt;const N=angry?8:6,g=angry?.17:.23,w=sm(e.t/.35);e.gait(0,0);Object.assign(e.p,{y:-.05,ll:-.35,lr:.35,kl:.3,kr:.2,lean:.02});this.aim(e,1,w);this.aim(e,0,w);kick();e.world(K);while(e.n<N&&e.t>.45+e.n*g){this.slug(e,e.n%2,.035);e.n++;}if(e.t>.45+N*g+.35)this.rest(e,angry);return;}
    if(e.st==='fan'){ // fanning the hammer: a wall of lead with gaps in it
      e.t+=dt*rt;const N=angry?15:11,w=sm(e.t/.5);e.gait(0,0);Object.assign(e.p,{y:-.10,ll:-.6,lr:.5,kl:.6,kr:.3,lean:.12,ty:-.25*w});this.aim(e,0,w);e.p.al=lerp(-.3,-1.35+.35*Math.sin(e.t*42)*(e.n>0&&e.n<N?1:0),w);e.p.el=lerp(-.3,-1.1,w);e.p.alz=-.35*w;kick();e.world(K);while(e.n<N&&e.t>.7+e.n*.085){const s=e.fs||1;this.slug(e,0,.02,{a:lerp(-.62,.62,e.n/(N-1))*s,lead:0,v:4.2});e.n++;e.am+=.45;}if(e.t>.7+N*.085+.4){e.fs=-(e.fs||1);this.rest(e,angry);}return;}
    if(e.st==='draw'){ // high noon: stillness, a red line, one enormous shot
      e.t+=dt*rt*(angry?1.25:1);const t=e.t,F=1.45,w=sm((t-F+.16)/.1),h=sm(t/.4);e.hot=t<F?cl(t/F):0;e.gait(0,0);Object.assign(e.p,{y:-.04*h,ll:-.12,lr:.12,lz:.18*h,kl:.12,kr:.12,al:.12,ar:.25*h,el:-.55*h-.2,er:-.75*h-.1,alz:.5*h,arz:.5*h,hx:.22*h});if(t<F-.16)e.p.er+=Math.sin(t*30)*.05*h;this.aim(e,0,w*(1-sm((t-F-.6)/.4)));kick();e.world(K);
      if(t<1.3&&t>.25){const g=_v.set(e.x+fx*K*.2,e.y+K*1.62,e.z+fz*K*.2).clone(),p=this.pos;_d.set(p.x+Math.sin(this.yaw)*S*.3,p.y+S*.7,p.z+Math.cos(this.yaw)*S*.3);e.aimP=(e.aimP||new V3()).lerp(_d,1-Math.exp(-dt*(t<1?9:0)));if(!e.go){e.go=1;e.aimP.copy(_d);}if(this.beam)this.beam.material.uniforms.tint.value.setRGB(1.6,.12,.06);this.beamOn(g.x,g.y,g.z,e.aimP.x,e.aimP.y,e.aimP.z,K*.008*(1+1.4*sm((t-1)/.3)));}else this.beamOff(e);
      if(t>1&&!e.tk){e.tk=1;this.snd.play('ding',.7,.6);this.snd.real('bbot_draw',1.3,1,null,{free:1});this.fx.add(2,e.x+fx*K*.3,e.y+K*1.62,e.z+fz*K*.3,K*.5,{l:.25,c:[1.6,.5,.1],a:1,dr:0});}
      if(t>=F&&!e.hitd){e.hitd=1;this.shake(.7);this.slug(e,0,0,{big:1,v:9.5,dmg:15,lead:0});const b=this.shots[this.shots.length-1],q=e.aimP;if(b&&q){_d.set(q.x-b.x,q.y-b.y,q.z-b.z).setLength(S*9.5*rt);b.vx=_d.x;b.vy=_d.y;b.vz=_d.z;}this.fx.ring(b.x,b.y,b.z,K*.6,[1,.7,.3]);this.snd.play('boom',.8,1.2,[e.x,e.z]);}
      if(t>F+1.05){e.tk=0;this.rest(e,angry);}return;}
    if(e.st==='dyna'){ // three bundles, lobbed at where the dog is going
      e.t+=dt*rt;const N=angry?4:3,w=sm(e.t/.3),c=(e.t-.4)%.42/.42;e.gait(0,0);Object.assign(e.p,{al:-2.7*w+(e.t>.4&&e.n<=N?1.6*sm(c*2.5):0),el:-.6,alz:.3,ar:-.4,er:-1,ty:.25*w-.4*(e.t>.4?sm(c*2.5):0),lean:-.05});e.world(K);while(e.n<N&&e.t>.5+e.n*.42){const g=this.gunAt(e,1),T=1.25/rt**.5+e.n*.12,q=(e.n+.3)/N,tx=this.pos.x+this.vel.x*T*q*1.1+rnd(-1,1)*S*.5,tz=this.pos.z+this.vel.z*T*q*1.1+rnd(-1,1)*S*.5,G=S*5.2*rt*rt;this.shoot({k:'dyna',x:g.x,y:g.y,z:g.z,vx:(tx-g.x)/T,vy:(0-g.y)/T+.5*G*T,vz:(tz-g.z)/T,g:G,r:K*.09,s:K*.17,dmg:9,l:9});this.marks.push({x:tx,z:tz,t:0,T,r:S*1.15});this.snd.play('whoosh',.6,.8,[e.x,e.z]);e.n++;}if(e.t>.5+N*.42+.5)this.rest(e,angry);return;}
    if(e.st==='boot'){ // too close: a boot in the chest
      e.t+=dt*rt*2.2;const t=e.t,w=sm(t/.6),k=sm((t-.75)/.14)*(1-sm((t-1.3)/.4));e.p={lean:.15*w-.5*k,ll:0,kl:.1,lr:.5*w*(1-k)-1.75*k,kr:1.4*w*(1-k)+.05*k,al:-.4-.5*k,ar:-.4+.7*k,el:-.9,er:-.9,alz:.6,arz:.6,y:-.03};e.world(K);if(t>.8&&!e.hitd){e.hitd=1;this.snd.play('swish',.9,.55);if(d<S*1.7+K*.45&&this.pos.y<K&&Math.abs(angd(e.a,want))<.9){if(this.dashT>0)this.pop_('Dodged!');else{this.hurt(9);if(this.fling(ux,uz,.95,.7)){this.snd.play('clang',.9,.6);this.fx.ring(this.pos.x,S*.7,this.pos.z,S*.7);}}}}if(t>1.9)this.rest(e,angry);return;}
    if(e.st==='reload'){ // the opening
      e.t+=dt*(angry?1.2:1);const t=e.t,T=3.1,w=sm(t/.35)*(1-sm((t-T+.3)/.3)),s=Math.sin(t*9);e.gait(0,0);Object.assign(e.p,{y:-.06*w,lean:.22*w,hx:.4*w,al:-1.0*w,ar:-.85*w-.12*s*w,el:-1.35*w,er:-1.5*w-.2*s*w,alz:-.2*w,arz:-.25*w,ll:-.2*w,lr:.15*w,kl:.25*w,kr:.15*w});e.world(K);
      if(!e.go){e.go=1;this.pop_('Out of bullets!',1);this.snd.real('bbot_reload',1.2,1,null,{free:1});const g=this.gunAt(e,0);for(let i=0;i<12;i++)this.fx.add(3,g.x+rnd(-3,3),g.y,g.z+rnd(-3,3),K*.035,{vx:rnd(-1,1)*K*.4,vy:K*rnd(.2,.6),vz:rnd(-1,1)*K*.4,g:K*1.9,dr:.2,l:1.6,c:[1.3,.85,.25],a:1,w:rnd(-9,9)});}
      if((e.ck=(e.ck||0)-dt)<0&&t<T-.4){e.ck=.24;this.snd.play('ding',.16,1.8,[e.x,e.z]);}if(t>T){e.am=angry?16:12;e.rlT=this.t+.6;this.rest(e,angry);e.cd=.1;}return;}
    this.rest(e,angry);},
  start_(e,k){e.st=e.last=k;e.t=0;e.n=0;e.hitd=0;e.go=0;e.tk=0;this.snd.play('charge',.6,k==='draw'?.6:1.3);if(!e['s_'+k]&&SAY[k]){e['s_'+k]=1;this.say(SAY[k]);}},
};
