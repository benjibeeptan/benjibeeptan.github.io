// The robot samurai's body: a shield, a real ragdoll when it is hit, and the climb back to its feet.
import * as THREE from 'three';
import { U, NOISE } from './gfx.js';
const V3=THREE.Vector3,Q4=THREE.Quaternion,M4=THREE.Matrix4,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),sm=x=>{x=cl(x);return x*x*(3-2*x);};
export const BOSS=8;
const _p=new V3(),_v=new V3(),_q=new Q4(),_s=new V3(),ONE=new V3(1,1,1);
const PARTS=['torso','head','uL','uR','fL','fR','tL','tR','sL','sR'];
const LINK={head:['torso',0,.56,0],uL:['torso',.23,.47,0],uR:['torso',-.23,.47,0],fL:['uL',0,-.25,0],fR:['uR',0,-.25,0],tL:['torso',.095,0,0],tR:['torso',-.095,0,0],sL:['tL',0,-.36,0],sR:['tR',0,-.36,0]};
// points that can touch the ground: part, offset, thickness
const FEET=[['torso',0,0,0,.14],['torso',0,.5,0,.16],['head',0,.2,0,.17],['fL',0,-.30,0,.06],['fR',0,-.30,0,.06],['sL',0,0,0,.09],['sR',0,0,0,.09],['sL',0,-.43,0,0],['sR',0,-.43,0,0]];
// poses on the way up. al/ar: arms (minus is forward), ll/lr: thighs (minus is forward), kl/kr: knees
const push={lean:1.32,al:-1.45,ar:-1.55,el:-.25,er:-.35,alz:.35,arz:.35,ll:-.15,lr:-.05,kl:.35,kr:.25,hx:-.5},
 four={lean:1.15,al:-1.2,ar:-1.25,el:-.1,er:-.1,alz:.2,arz:.2,ll:-1.25,lr:-.35,kl:1.5,kr:1.25,hx:-.55},
 sit={lean:-.35,al:.75,ar:.85,el:-.15,er:-.1,alz:.35,arz:.4,ll:-1.25,lr:-1.05,kl:.9,kr:.5,hx:.35},
 roll={lean:.35,al:-.5,ar:-.9,el:-.6,er:-.3,alz:.35,arz:.5,ll:-1.7,lr:-.9,kl:2.0,kr:2.0,hx:-.1},
 knee={lean:.42,al:-1.15,ar:-.55,el:-.7,er:-.3,alz:.12,arz:.3,ll:-1.5,lr:.12,kl:1.45,kr:1.55,hx:.15},
 rise={lean:.62,al:-.75,ar:-.7,el:-.5,er:-.4,alz:.25,arz:.35,ll:-1.0,lr:-.15,kl:1.05,kr:.75,hx:-.35},
 sway={lean:-.10,al:.25,ar:.3,el:-.5,er:-.6,alz:.55,arz:.6,ll:-.22,lr:.18,kl:.2,kr:.2,hx:.15},
 stand={lean:.04,al:-.1,ar:-.5,el:-.4,er:-.7,alz:.2,arz:.2,ll:-.08,lr:.08,kl:.1,kr:.1,hx:0};
const PRONE=[[0,push],[.75,push],[1.35,four],[2.0,knee],[2.7,rise],[3.15,sway],[3.7,stand]],SUPINE=[[0,sit],[.8,sit],[1.35,roll],[2.0,knee],[2.7,rise],[3.15,sway],[3.7,stand]];
function key(L,t){let i=0;while(i<L.length-2&&t>L[i+1][0])i++;const a=L[i],b=L[i+1],k=sm((t-a[0])/(b[0]-a[0])),o={};for(const n in a[1])o[n]=lerp(a[1][n],b[1][n],k);return o;}
export const Robot={
  // every kind of hit ends up here. pw: how hard, Q: how well wound up
  strike(e,v,pw,Q=0,at){const S=this.S,K=e.kk,rt=this.ph.rate;if(e.st==='rag')return;const dir=new V3(v.x,0,v.z);if(dir.lengthSq()<1e-6)dir.set(Math.sin(this.yaw),0,Math.cos(this.yaw));dir.normalize();if(e.rgr){if(this.sidestep(e,dir,Q)){e.inv=Math.max(e.inv,.35);return;}pw*=.6;}this.beamOff(e);e.inv=.34;
    // a boss tires: after a minute of fighting it takes twice the damage, after two, three times
    e.t0=e.t0??this.t;const tire=1+Math.min(3,(this.t-e.t0)/60);
    if(e.st==='tum'){e.jug=(e.jug||0)+1;e.hp-=pw*.5*tire;this.pop_(e.jug>1?`Juggle ×${e.jug+1}!`:'Juggle!');this.send(e,dir,pw*.85,Q);}
    else if(e.sh>0){const s0=e.sh;e.sh-=pw*(1+Q);e.shT=this.t;(e.shD||(e.shD=new V3())).copy(dir).negate();if(at)e.shD.set(at.x-e.x,at.y-K*.85,at.z-e.z).normalize();
      if(e.sh<=0){e.sh=0;e.hp-=.2;this.shatter(e);if(Q>.4||pw-s0>.45){e.hp-=pw*.6*tire;this.send(e,dir,pw,Q);}else this.stag(e,dir,1);}else{this.snd.play('clang',.7,1.3,[e.x,e.z]);this.stag(e,dir,.5);}}
    /* the Ranger rides out a plain hit: only a proper wind-up, or catching him while he reloads, puts him on his back */else if(e.rgr&&(Q<.45||e.flT>this.t)&&e.st!=='reload'&&e.hp-pw*tire>0){e.hp-=pw*tire*.8;this.stag(e,dir,.8);e.inv=1.9;this.snd.play('clang',.8,.9,[e.x,e.z]);}
    else{if(e.rgr)e.flT=this.t+13;e.hp-=pw*tire*(e.st==='reload'?1.5:1);this.send(e,dir,pw,Q);}
    this.ui.boss(e.hp/BOSS,e.sh>0,e.nm);if(e.hp<=0){if(e.rag){this.ph.freeRag(e.rag);e.rag=null;}this.bossDown(e,dir.multiplyScalar(S*2));}},
  shatter(e){const K=e.kk,F=this.fx;this.pop_('Shield smashed!');this.pay(3e9,'Shield smashed',true);this.snd.real('glass',1.2,.6);this.snd.real('glass',1,.45,null,{gap:0,wait:.05});this.snd.play('boom',.8,1.1);F.ring(e.x,K*.85,e.z,K*1.3,[.4,.95,1]);
    for(let i=0;i<70;i++){const a=rnd(6.28),b=rnd(-.6,1),c=Math.sqrt(1-b*b*.8),R=K*.8;F.add(3,e.x+Math.cos(a)*c*R,K*.85+b*K,e.z+Math.sin(a)*c*R,K*rnd(.03,.09),{vx:Math.cos(a)*c*K*rnd(.6,2),vy:b*K+rnd(K),vz:Math.sin(a)*c*K*rnd(.6,2),g:K*2.4,dr:.3,l:rnd(.7,1.6),c:[.5,1.5,1.9],a:.9,w:rnd(-9,9)});}},
  // off its feet: every joint goes loose and it flies
  send(e,dir,pw,Q){const S=this.S,rt=this.ph.rate,K=e.kk,L=e.rgr?.62:1,h=L*S*(3.9+2.1*Math.min(pw,1.5)+1.6*Q)*rt,u=L*S*(2.2+.8*Math.min(pw,1.5)+1.1*Q)*rt,v={x:dir.x*h,y:u,z:dir.z*h},sp=(1.2+Q*1.6)*(Math.random()<.25?-1:1)*(1+Math.random()*.5),w={x:dir.z*sp+rnd(-.5,.5),y:rnd(-1.3,1.3),z:-dir.x*sp+rnd(-.5,.5)};
    if(e.st==='tum'&&e.rag)for(const[,b]of e.rag.bodies){const q=b.linvel();b.setLinvel({x:v.x+q.x*.2,y:v.y,z:v.z+q.z*.2},true);b.setAngvel(w,true);}
    else{if(!e.J.torso.elements[13])e.world(K);e.y=Math.max(e.y||0,1);const J=e.J,w0=e.world;if(e.st==='up')e.world=()=>J;e.rag=this.ph.ragdoll(e,v,w,K);delete e.world;for(const[,b]of e.rag.bodies){b.setAngularDamping(1.4);b.setLinearDamping(.05);}e.jug=0;}
    e.st='tum';e.t=0;e.lie=0;e.hits=0;e.pv=u;e.vx=e.vz=0;e.go=e.hitd=0;this.snd.real('homer',1.1,.6);this.snd.play('boom',.8,.8);this.fx.ring(e.x,K*.9,e.z,S*.9);this.shake(1);if(Q>.3||pw>1)this.slow=.7;if(Q>.42)this.pop_('Home run!');},
  // knocked, not felled: it tips, throws its arms out and steps to catch itself
  stag(e,dir,k){const S=this.S,rt=this.ph.rate,f=dir.x*Math.sin(e.a)+dir.z*Math.cos(e.a),s=dir.x*Math.cos(e.a)-dir.z*Math.sin(e.a);e.st='stag';e.t=0;e.go=e.hitd=0;e.lf=e.ls=0;e.wf=f*3.6*k;e.ws=s*3.6*k;e.vx=dir.x*S*2.6*k*rt;e.vz=dir.z*S*2.6*k*rt;e.f=e.f||0;},
  // returns true while the body, not the plan of attack, is in charge
  body(e,dt,angry){const S=this.S,K=e.kk,rt=this.ph.rate,F=this.fx,W=this.world;
    if(e.st==='stag'){e.t+=dt;const w=5.2;e.wf+=(-w*w*e.lf-2.6*e.wf)*dt;e.ws+=(-w*w*e.ls-2.6*e.ws)*dt;e.lf+=e.wf*dt;e.ls+=e.ws*dt;const v=Math.hypot(e.vx,e.vz),sg=e.vx*Math.sin(e.a)+e.vz*Math.cos(e.a)<0?-1:1;e.x+=e.vx*dt;e.z+=e.vz*dt;const q=Math.exp(-dt*2.2);e.vx*=q;e.vz*=q;const pf=e.f;e.f+=sg*dt*(2+v/K*7);const g=cl(v/(K*.8));e.gait(e.f,.25*g);const p=e.p;for(const n of['ll','lr','kl','kr'])p[n]*=.25+.75*g;p.lean=e.lf;p.roll=-e.ls;p.al=-.4-e.lf*2.2-e.wf*.25;p.ar=-.5-e.lf*2.0-e.wf*.22;p.alz=.35+Math.abs(e.ls)*1.6+Math.max(0,e.ls)*.8;p.arz=.35+Math.abs(e.ls)*1.6+Math.max(0,-e.ls)*.8;p.hx=-e.lf*.8;p.tx=-e.lf*.3;
      if(Math.floor(pf/Math.PI)!==Math.floor(e.f/Math.PI)&&g>.15){this.snd.play('step',.8,.5,[e.x,e.z]);this.shake(.2);F.dust(e.x,0,e.z,9,4);}const b=this.inB(e.x,e.z,8);if(b)this.hitB(b,0,_v.set(e.vx,4,e.vz).clone());if(e.rgr&&e.t>.55){e.cd=.05;e.pot=.05;e.am=Math.max(e.am,6);this.tumble(e,Math.random()<.5?1:-1,.6);e.world(K);return true;}if(e.t>1.15&&v<K*.25){e.st='come';e.cd=angry?.15:.45;}e.world(K);return true;}
    if(e.st==='tum'){e.t+=dt;const B=e.rag.B,q=B.torso.translation(),v=B.torso.linvel(),sv=Math.hypot(v.x,v.y,v.z),gy=Math.max(0,W.hill(q.x,q.z)),low=q.y-gy<K*.42;e.x=q.x;e.z=q.z;e.y=Math.max(0,q.y-K*.8);
      const L=W.HW-25;if(Math.abs(q.x)>L&&q.x*v.x>0||Math.abs(q.z)>L&&q.z*v.z>0)for(const[,b]of e.rag.bodies){const o=b.linvel();b.setLinvel({x:Math.abs(q.x)>L&&o.x*q.x>0?-o.x*.3:o.x,y:o.y,z:Math.abs(q.z)>L&&o.z*q.z>0?-o.z*.3:o.z},true);}if(q.y<gy-K*.3)for(const[,b]of e.rag.bodies){const o=b.translation();b.setTranslation({x:o.x,y:o.y+K*.8,z:o.z},true);}
      // straight through whatever is in the way
      if(sv>S*.45*rt)for(const n of['torso','head','sL','sR','fL']){const o=B[n].translation(),b=this.inB(o.x,o.z,K*.13,Math.max(0,o.y));if(b){this.hitB(b,this.floorAt(b,Math.max(0,o.y)),_v.set(v.x*.7,Math.max(5,v.y*.4),v.z*.7).clone());for(const[,c]of e.rag.bodies){const l=c.linvel();c.setLinvel({x:l.x*.975,y:l.y,z:l.z*.975},true);}}}
      // arms and legs thrash while it is in the air
      if(!low&&e.t<4)for(const[n,k]of[['uL',1],['uR',-1],['tL',-1],['tR',1],['sL',1],['sR',-1]]){const o=B[n].angvel(),a=k*Math.sin(e.t*9+k)*dt*26;B[n].setAngvel({x:o.x+a*Math.cos(e.a),y:o.y,z:o.z-a*Math.sin(e.a)},true);}
      if(e.pv<-S*.55*rt&&v.y>e.pv*.35&&low){const k=cl(-e.pv/(S*2.6*rt),.25,1);e.hits++;this.shake(k);F.dust(q.x,gy,q.z,K*.42*k,12);F.ring(q.x,gy+2,q.z,K*.9*k);this.ruin.stamp(3,q.x,q.z,K*.75*k);this.snd.play('crash',.95*k,.6,[q.x,q.z]);this.snd.real('metal',1.1*k,.5,[q.x,q.z],{reach:40});this.snd.play('boom',.7*k,.6,[q.x,q.z]);const T=[];W.near(W.cells,q.x,q.z,K*.6*k,o=>{if(!o.food)T.push(o);});for(const o of T.slice(0,22)){const dx=o.x-q.x,dz=o.z-q.z,l=Math.hypot(dx,dz)||1;this.launch(o,_v.set(dx/l*K*.5,K*.7*k,dz/l*K*.5).clone());}for(const c of this.cars)if(c.on&&Math.hypot(c.x-q.x,c.z-q.z)<K*.6*k)this.flingCar(c,_v.set((c.x-q.x)*.6,K*.7*k,(c.z-q.z)*.6).clone());}
      e.pv=v.y;for(let n=dt*(low?10:40);n>Math.random();n--)F.add(0,q.x+rnd(-.12,.12)*K,q.y+rnd(-.1,.2)*K,q.z+rnd(-.12,.12)*K,K*.15,{l:2.4,gr:K*.15,vy:K*.05,dr:.5,c:Math.random()<.6?[.20,.20,.22]:[.5,.48,.48],a:.6});
      if(low&&sv>S*.35*rt){if(Math.random()<dt*40)F.sparks(q.x+rnd(-.3,.3)*K,gy+1,q.z+rnd(-.3,.3)*K,K*.7,5);if((e.sk=(e.sk||0)-dt)<0){e.sk=.07;this.ruin.stamp(1,q.x,q.z,K*.34);F.dust(q.x,gy,q.z,K*.2,2);}if(!(e.scr>this.t)){e.scr=this.t+.9;this.snd.real('skid',.7,.45,[q.x,q.z],{reach:40});}}
      e.lie=low&&sv<S*.22*rt+1.5?e.lie+dt:0;
      if(e.lie>.25&&Math.random()<dt*9){const n=PARTS[2+(Math.random()*8|0)],o=B[n].angvel();B[n].setAngvel({x:o.x+rnd(-3,3),y:o.y+rnd(-2,2),z:o.z+rnd(-3,3)},true);const c=B[n].translation();F.sparks(c.x,c.y+2,c.z,K*.35,5,[.5,1.2,1.8]);this.snd.play('zip',.4,.5,[e.x,e.z]);}
      if(e.lie>(e.rgr?.2:angry?.6:1.0)||e.t>(e.rgr?4:7))this.wake(e);return true;}
    if(e.st==='up'){const d=e.t;e.t+=dt*(e.rgr?2.3:angry?1.45:1.1);const t=e.t;e.p=key(e.up,t);if(t>2.9){const w=sm((3.7-t)/.8);e.p.lean+=Math.sin(t*6)*.10*w;e.p.roll=Math.sin(t*4.3+1)*.09*w;}this.pull(e,t);
      const on=x=>d<x&&t>=x;if(on(.5)||on(1.3))this.snd.real('metal',.6,.42,[e.x,e.z],{reach:40});if(on(1.95)||on(2.9)||on(3.3)){this.snd.play('step',1,.45,[e.x,e.z]);this.shake(.35);F.dust(e.x,e.y,e.z,K*.25,6);}if(on(.6)){if(e.liz)this.snd.real('growl',1.2,.55);else this.snd.real(['bbot_up','bbot_ow','bbot_on'][Math.random()*3|0],1.1);}if(on(.9)&&!e.liz)this.radio('r_m3');if(Math.random()<dt*7){const m=e.J[PARTS[Math.random()*10|0]].elements;F.sparks(m[12],m[13],m[14],K*.3,4,[.5,1.2,1.8]);}if(Math.random()<dt*9){const m=e.J.torso.elements;F.add(0,m[12]+rnd(-5,5),m[13]+K*.4,m[14]+rnd(-5,5),K*.12,{l:2,gr:K*.15,vy:K*.18,c:[.25,.25,.27],a:.5});}
      if(t>=3.7){if(e.rgr){e.am=14;e.pot=.1;e.cd=.1;this.tumble(e,Math.random()<.5?1:-1,.9);return true;}e.st='arm';e.t=0;this.snd.play('charge',.9,.7);}return true;}
    if(e.st==='arm'){const d=e.t;e.t+=dt*(angry?1.35:1);const t=e.t,c=sm(t/.55),o=sm((t-.62)/.16),b=sm((t-1.15)/.4);const w=c*(1-o),x=o*(1-b);e.p={lean:.34*w-.20*x,y:-.13*w-.05*x,al:-1.25*w+.15*x,ar:-1.3*w+.15*x-.5*b,el:-2.0*w-.35*x-.3*b,er:-2.0*w-.35*x-.6*b,alz:-.25*w+1.25*x+.15*b,arz:-.25*w+1.25*x+.15*b,ll:-.35*w-.18*x,lr:.2*w+.18*x,kl:.6*w+.15*x,kr:.55*w+.15*x,hx:.35*w-.3*x};e.world(K);
      if(t<.62){for(let i=0;i<2;i++){const a=rnd(6.28),r=K*rnd(.5,1.1);F.add(2,e.x+Math.cos(a)*r,K*rnd(.2,1.6),e.z+Math.sin(a)*r,K*.045,{vx:-Math.cos(a)*r*2.6,vz:-Math.sin(a)*r*2.6,dr:0,l:.34,c:[.35,.95,1.2],a:1});}}
      if(d<.62&&t>=.62){e.sh=1;e.shT=this.t;e.shD=new V3(0,1,0);e.shB=this.t;this.ui.boss(e.hp/BOSS,true,e.nm);this.pop_('Shield up!',1);this.snd.play('laser',.8,.55);if(e.liz)this.snd.real('roar',1.2,.7);else this.snd.real('bbot_shield',1.2,1,null,{free:1});this.snd.real('sonic',.8,.7);if(Math.random()<.5)this.radio('rb_shield');this.shake(.7);for(const k of[.8,1.4,2.1])F.ring(e.x,K*(.1+k*.12),e.z,K*k,[.4,.95,1.1]);F.dust(e.x,e.y,e.z,K*.5,14);
        const dx=this.pos.x-e.x,dz=this.pos.z-e.z,l=Math.hypot(dx,dz)||1;if(l<S*2.2+K*.4&&this.mode==='play'&&!this.air){this.vel.set(dx/l*S*3.4*rt,0,dz/l*S*3.4*rt);this.jolt(1.5);}}
      if(t>1.55){e.st='come';e.cd=angry?.1:.35;}return true;}
    return false;},
  // from wherever the fall left it: remember every joint, then work out which way is up
  wake(e){const K=e.kk,J=e.J;for(const[n,b]of e.rag.bodies)this.ph.mat(b,J[n]);this.ph.freeRag(e.rag);e.rag=null;e.q0={};for(const n of PARTS){J[n].decompose(_p,_q,_s);e.q0[n]=_q.clone();if(n==='torso')e.p0=_p.clone();}
    const up=new V3(0,1,0).applyQuaternion(e.q0.torso),fw=new V3(0,0,1).applyQuaternion(e.q0.torso);if(Math.abs(up.y)>.75)e.a=Math.atan2(fw.x,fw.z);else e.a=fw.y<0?Math.atan2(up.x,up.z):Math.atan2(-up.x,-up.z);e.up=fw.y<.1?PRONE:SUPINE;e.x=e.p0.x;e.z=e.p0.z;e.y=Math.max(0,this.world.hill(e.x,e.z));e.st='up';e.t=0;e.inv=.15;const b=this.inB(e.x,e.z,K*.2,2);if(b)this.hitB(b,0,new V3(0,8,0));},
  // blend the fallen joints into the climbing pose, keep the limbs attached, and rest the lowest point on the ground
  pull(e,t){const K=e.kk,J=e.J,h=K*e.h,Q={},P={},y0=e.y;e.world(K);const T={torso:[.25,.9],head:[0,.6],uL:[0,.55],uR:[.12,.6],fL:[.1,.55],fR:[.2,.6],tL:[.5,.8],tR:[.35,.9],sL:[.55,.8],sR:[.4,.9]};
    for(const n of PARTS){J[n].decompose(_p,_q,_s);const[a,d]=T[n];Q[n]=e.q0[n].clone().slerp(_q,sm((t-a)/d));}
    P.torso=new V3(e.x,e.p0.y,e.z);for(const n in LINK){const[p,x,y,z]=LINK[n];P[n]=new V3(x,y,z).multiplyScalar(h).applyQuaternion(Q[p]).add(P[p]);}
    let lo=1e9;for(const[n,x,y,z,r]of FEET)lo=Math.min(lo,_v.set(x,y,z).multiplyScalar(h).applyQuaternion(Q[n]).y+P[n].y-r*h);const up=(y0-lo)*sm(t/.35);
    for(const n of PARTS){P[n].y+=up;J[n].compose(P[n],Q[n],ONE);}J.root.copy(J.torso);},
  _shield(){const g=new THREE.IcosahedronGeometry(1,5);this.shM=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...U,k:{value:1},hit:{value:9},born:{value:9},hd:{value:new V3(0,1,0)}},
      vertexShader:'varying vec3 p,n,w;void main(){p=position;n=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
      fragmentShader:`varying vec3 p,n,w;uniform vec3 uCam,hd;uniform float uTime,k,hit,born;${NOISE}
       float hex(vec2 u){u*=vec2(1.,1.1547);vec2 a=mod(u,vec2(1.,2.))-vec2(.5,1.),b=mod(u-vec2(.5,1.),vec2(1.,2.))-vec2(.5,1.);a.y*=.866;b.y*=.866;vec2 g=dot(a,a)<dot(b,b)?a:b;g=abs(g);return smoothstep(.40,.49,max(g.x,g.x*.5+g.y*.866));}
       void main(){vec3 d=normalize(p),v=normalize(uCam-w);float f=pow(1.-abs(dot(normalize(n),v)),2.6);vec2 u=vec2(atan(d.z,d.x)*2.87,d.y*5.2);float e=hex(u*1.4)*smoothstep(1.,.8,abs(d.y));float a=acos(clamp(dot(d,normalize(hd)),-1.,1.));float r=exp(-pow((a-hit*3.2)*5.,2.))*exp(-hit*2.2)+exp(-a*a*7.)*exp(-hit*3.);float up=smoothstep(born*3.2-1.15,born*3.2-1.35,d.y);if(up<.01)discard;float rim=exp(-pow((d.y-(born*3.2-1.25))*9.,2.));
        vec3 c=mix(vec3(1.6,.25,.12),vec3(.18,.85,1.3),smoothstep(.15,.75,k));float fl=.75+.25*sin(uTime*3.+d.y*9.)*mix(.4,1.,k);float al=(f*.62+e*(.035+.34*f+1.6*r)+r*.5)*fl*up+rim*1.4;gl_FragColor=vec4(c*al*1.5,1.);}`}));this.shM.frustumCulled=false;this.shM.renderOrder=18;this.shM.visible=false;this.scene.add(this.shM);},
  drawShield(){if(!this.shM)this._shield();const m=this.shM,e=this.enemies.find(e=>e.k==='mech'&&e.sh>0&&e.st!=='rag'&&e.st!=='tum'&&e.st!=='rise');m.visible=!!e;if(!e)return;const K=e.kk;m.position.set(e.x,(e.y||0)+K*.84,e.z);m.scale.set(K*.78,K*1.12,K*.78);const u=m.material.uniforms;u.k.value=e.sh;u.hit.value=this.t-(e.shT??-9);u.born.value=this.t-(e.shB??-9);if(e.shD)u.hd.value.copy(e.shD);},
};
