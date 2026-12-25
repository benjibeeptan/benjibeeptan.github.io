// Mecha Tokage, the last boss: it bursts out of the road while the dog is dragging Skytree home.
// It borrows the robot's joints, shield and falls (robot.js) and adds a tail, a jaw, a neck fan and its own attacks.
import * as THREE from 'three';
import { Rig } from './people.js';
const V3=THREE.Vector3,Q4=THREE.Quaternion,M4=THREE.Matrix4,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),sm=x=>{x=cl(x);return x*x*(3-2*x);};
const NT=9,_m=new M4(),_p=new V3(),_q=new Q4(),_s=new V3(),_a=new V3(),_z=new V3(0,0,-1);
export const Lizard={
  lizard(){const S=this.S,a=Math.atan2(this.owner.x-this.pos.x,this.owner.z-this.pos.z),D=Math.min(S*6,Math.hypot(this.owner.x-this.pos.x,this.owner.z-this.pos.z)*.6),r=new Rig('liz'),L=this.world.HW-90;this.lizT=0;this.lizD=1;
    Object.assign(r,{k:'mech',liz:1,nm:'Mecha Tokage',rig:r,kk:58,x:cl(this.pos.x+Math.sin(a)*D,-L,L),z:cl(this.pos.z+Math.cos(a)*D,-L,L),a:a+Math.PI,hp:8,cd:2.2,f:0,st:'rise',t:0,inv:4,intro:0,vx:0,vz:0,last:'',sh:0,y:-100,fr:0,jw:0});r.world(58);this.enemies.push(r);this.radio('rb_lizard',1);this.say('Something is under the road!');this.snd.real('thunder',1,.5);},
  lizUp(){return this.enemies.some(e=>e.liz&&e.st!=='rag'&&!e.dead);},
  // up through the tarmac, roaring
  rise(e,dt){const K=e.kk,F=this.fx,d=e.t;e.t+=dt;const t=e.t,k=sm((t-1.2)/1.6),gy=Math.max(0,this.world.hill(e.x,e.z));e.y=gy-K*1.95*(1-k);this.shake(.35*(1-cl(t-2.8)));const on=x=>d<x&&t>=x;
    e.p={lean:.25*(1-k)-.22*sm((t-2.7)/.4)*(1-sm((t-4)/.4)),al:-1.6*(1-k)-.5,ar:-1.6*(1-k)-.5,el:-.9,er:-.9,alz:.5+.4*k,arz:.5+.4*k,ll:-.15,lr:.12,kl:.3,kr:.3,hx:-.45*sm((t-2.6)/.4)};
    if(t<2.9&&Math.random()<dt*30){const a=rnd(6.28),q=K*rnd(.2,.55);F.dust(e.x+Math.cos(a)*q,gy,e.z+Math.sin(a)*q,K*.2,3,[.5,.44,.38]);F.rocks(e.x+Math.cos(a)*q,gy+2,e.z+Math.sin(a)*q,K*.12,4,Math.cos(a)*K*.5,K*(.7+k),Math.sin(a)*K*.5,[.33,.31,.29]);}
    if(on(.05)||on(.6)||on(1.2)){for(let i=0;i<4;i++)this.ruin.stamp(3,e.x+rnd(-1,1)*K*.3,e.z+rnd(-1,1)*K*.3,K*(.5+t*.35));this.snd.real('crumble',1,.6,[e.x,e.z],{reach:80});}
    if(on(1.2)){this.snd.play('boom',1,.5);F.ring(e.x,gy+3,e.z,K*1.4);for(let i=0;i<5;i++)this.ruin.fire(e.x+rnd(-1,1)*K*.8,.2,e.z+rnd(-1,1)*K*.8,rnd(3,6),90);const T=[];this.world.near(this.world.bcell,e.x,e.z,K*.7,b=>{if(b.top>0)T.push(b);});for(const b of T)this.hitB(b,0,new V3(b.x-e.x,20,b.z-e.z).setLength(K*.6));}
    if(on(2.7)){this.snd.real('roar',1.6,.62);this.snd.real('blizard',1.4,.8);this.pop_('Mecha Tokage!',1);this.say('A robot lizard?! Hit it with Skytree!');this.ui.boss(1,false,e.nm);F.ring(e.x,K*1.3,e.z,K*1.6,[1,.4,.8]);this.jolt(2);}
    e.jw=sm((t-2.6)/.2)*(1-sm((t-3.9)/.3));e.fr=e.jw;if(t>4.2){e.st='arm';e.t=0;e.inv=0;}e.world(K);this.tail(e,dt);},
  // a rope of plates: it drags behind, or whips straight when it spins
  tail(e,dt){if(e.rag&&(e.st==='tum'||e.st==='rag'))this.ph.mat(e.rag.B.torso,e.J.torso);const K=e.kk,J=e.J.torso,L=.235*K,T=e.tl||(e.tl=Array.from({length:NT+1},()=>new V3())),O=e.to||(e.to=T.map(()=>new V3())),gy=Math.max(0,this.world.hill(e.x,e.z));_p.set(0,-.10,-.12).multiplyScalar(K).applyMatrix4(J);_a.set(0,-.35,-1).transformDirection(J);const first=!e.tOn;e.tOn=1;
    const st=e.st==='tail'?cl((e.t-.5)*4)*cl((2.1-e.t)*4):0;for(let i=0;i<=NT;i++){if(first){T[i].copy(_p).addScaledVector(_a,L*i);O[i].copy(T[i]);continue;}if(!i){T[0].copy(_p);continue;}const v=T[i].clone().sub(O[i]).multiplyScalar(Math.exp(-dt*3.2));O[i].copy(T[i]);v.y-=K*7*dt*dt*(1-st);v.clampLength(0,K*.5);T[i].add(v);const w=Math.sin(this.t*2.2-i*.55)*.30*dt*K*(1-st)*(e.st==='tum'?0:1);T[i].x+=Math.cos(e.a)*w;T[i].z-=Math.sin(e.a)*w;
      const n=_s.copy(_p).addScaledVector(_a.set(0,-.30,-1).transformDirection(J),L*i);if(st)n.y=gy+K*(.34-.02*i);T[i].lerp(n,(st?.75*st:.10)/(1+i*(st?.10:.45)));}
    for(let k=0;k<5;k++)for(let i=1;i<=NT;i++){const r=K*.15*(1-i/NT*.8);_a.subVectors(T[i],T[i-1]);const l=_a.length()||1;T[i].addScaledVector(_a,(L/l-1)*(i===1?1:.8));if(i>1)T[i-1].addScaledVector(_a,-(L/l-1)*.2);if(e.st!=='rise'&&T[i].y<gy+r)T[i].y=gy+r;}
    if(e.st!=='rise')for(let i=3;i<=NT;i+=3){const v=T[i].distanceTo(O[i])/Math.max(dt,1e-3);if(v>K*.5){const b=this.inB(T[i].x,T[i].z,4,T[i].y);if(b)this.hitB(b,this.floorAt(b,T[i].y),_a.subVectors(T[i],O[i]).divideScalar(Math.max(dt,1e-3)).clampLength(0,K*1.2).setY(8).clone());if(T[i].y<gy+K*.2&&Math.random()<dt*14)this.fx.dust(T[i].x,gy,T[i].z,K*.10,2);}}},
  drawLiz(e,B){const K=e.kk,T=e.tl;const jaw=_m.makeRotationX((e.jw||0)*.62);const h=e.J.head,put=(n,M,s=K)=>{const q=M.clone().scale(_s.setScalar(s));B(n).put(q.elements,null,e.r);};
    put('l_torso',e.J.torso);for(const[a,b]of[['uL','l_uarm'],['uR','l_uarm'],['fL','l_farm'],['fR','l_farm'],['tL','l_thigh'],['tR','l_thigh'],['sL','l_shin'],['sR','l_shin']])put(b,e.J[a]);put('l_head',h);put('l_jaw',h.clone().multiply(new M4().makeTranslation(0,.075*K,.10*K)).multiply(jaw));
    const f=.42+.95*(e.fr||0),fm=h.clone().multiply(new M4().makeTranslation(0,.06*K,.02*K)).scale(new V3(K*f,K*f,K*(1.6-f*.6)));B('l_frill').put(fm.elements,null,e.r);
    if(T&&e.tOn)for(let i=0;i<NT;i++){_a.subVectors(T[i+1],T[i]);const l=_a.length();if(l<.01)continue;_a.divideScalar(l);const z=_a.clone().negate(),x=new V3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),w=K*.30*(1-i/NT*.86);const M=new M4().makeBasis(x.multiplyScalar(w),y.multiplyScalar(w),z.multiplyScalar(l*1.05)).setPosition(T[i]);B('l_tail').put(M.elements,null,e.r);}},
  // attacks the robot does not have; the breath, the charge and the missiles are shared
  lizMove(e,dt,dx,dz,d,angry){const S=this.S,K=e.kk,rt=this.ph.rate,F=this.fx;if(e.st!=='tail')return false;const p0=e.t;e.t+=dt*rt*(angry?2.6:2.1);const t=e.t,w=sm(t/.5),o=sm((t-2.0)/.3);if(t>.5&&t<2.1){const v=(t-.5)/1.6;e.a+=dt*rt*(angry?2.6:2.1)*(Math.PI*2/1.6)*1.0;}
    e.p={lean:(.45*w)*(1-o),ty:(-.7*w*(1-sm((t-.5)/.2)))*(1-o),al:.6*w*(1-o),ar:.6*w*(1-o),el:-1,er:-1,alz:.9*w*(1-o)+.2,arz:.9*w*(1-o)+.2,ll:-.35*w*(1-o),lr:.3*w*(1-o),kl:.6*w*(1-o),kr:.6*w*(1-o),y:-.12*w*(1-o),hx:-.35*w*(1-o)};
    if(p0<.5&&t>=.5){this.snd.play('swish',1,.45);this.snd.real('roar',1,.8);}if(t>.5&&t<2.1){this.shake(.1);if(Math.random()<dt*20)F.dust(e.x+rnd(-K,K),0,e.z+rnd(-K,K),K*.16,2);if(!e.hitd&&e.tl)for(let i=2;i<=NT;i++){const q=e.tl[i];if(Math.hypot(q.x-this.pos.x,q.z-this.pos.z)<S*.62&&this.pos.y<K*.32){e.hitd=1;if(this.dashT>0){this.pop_('Dodged!');break;}this.hurt(14);const ux=this.pos.x-e.x,uz=this.pos.z-e.z,l=Math.hypot(ux,uz)||1;if(this.fling(ux/l,uz/l,1.3,.9)){this.pop_('Tail whip!');F.ring(this.pos.x,S*.6,this.pos.z,S*.7);this.snd.play('clang',.9,.5);}break;}}}
    if(t>2.4)this.rest(e,angry);e.world(K);return true;},
};
