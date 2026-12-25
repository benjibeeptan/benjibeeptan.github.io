// Trees push back. A small dog bounces off and the whole tree shudders; a middling dog needs two goes, or a dash; a big one goes through and feels it.
import * as THREE from 'three';
const V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),_m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_q=new THREE.Quaternion(),_ax=new V3(),_s=new V3();
export const Timber={
  // set a tree rocking, dir = the way it is shoved
  rock(o,dx,dz,k){let w=this.rocks.find(w=>w.o===o);if(!w){if(this.rocks.length>7)this.still(this.rocks[0]);w={o,l:0,v:0};this.rocks.push(w);o.wb=1;this.world.dirty=true;}w.dx=dx;w.dz=dz;w.v+=k*3.4;w.t=0;},
  still(w){w.o.wb=0;this.world.dirty=true;this.rocks.splice(this.rocks.indexOf(w),1);},
  rocking(dt){for(let i=this.rocks.length-1;i>=0;i--){const w=this.rocks[i];w.t+=dt;const c=w.o.crk?.05:0;w.v+=(-95*(w.l-c)-4.6*w.v)*dt;w.l+=w.v*dt;if(Math.abs(w.v)>.5&&Math.random()<dt*14)this.petals1(w.o);if(w.t>1.8&&Math.abs(w.v)<.05&&!w.o.crk||w.t>12)this.still(w);}},
  petals1(o){const c=o.k.startsWith('cherry')?[1,.62,.76]:[.45,.62,.25],s=o.sz*.32;this.fx.add(3,o.x+rnd(-s,s),o.sz*rnd(.5,.9),o.z+rnd(-s,s),.13,{vx:rnd(-1,1),vy:-rnd(.6),vz:rnd(-1,1),g:.9,dr:1.4,l:rnd(2,3.6),c,a:1,w:rnd(-5,5)});},
  drawRock(B,L,LC,W){for(const w of this.rocks){const o=w.o;_q.setFromAxisAngle(_ax.set(w.dz,0,-w.dx),w.l);_m.makeRotationFromQuaternion(_q).multiply(_m2.makeRotationY(o.a)).scale(_s.setScalar(o.s)).setPosition(o.x,o.y||0,o.z);B(o.k).put(_m.elements,o.c||W,o.r||0);L(o.k).put(_m.elements,LC[o.k],o.r||0);}},
  // solid trunk, dog stops. sp: speed it came in with
  thump(o,sp){const S=this.S,p=this.pos,rt=this.ph.rate;if(o.pt>this.t||sp<S*1.1)return;o.pt=this.t+.45;const dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l,k=cl(sp/(S*this.uMax*1.35),.25,1);this.rock(o,-nx,-nz,k*.62*cl(S/1.1,.35,1.3));this.petals(o.x,o.sz*.62,o.z,o.sz*.32,o.k);if(k>.55)this.petals(o.x,o.sz*.55,o.z,o.sz*.36,o.k);
    this.snd.real('wood',.5+.5*k,rnd(.72,.86),[o.x,o.z],{gap:.1});this.snd.real('leaf',.3+.4*k,rnd(.8,1),[o.x,o.z],{gap:.1});this.shake(.12+.3*k);this.stop=Math.max(this.stop||0,.03+.03*k);this.sq=Math.max(this.sq||0,k);this.fx.dust(p.x-nx*S*.8,.1,p.z-nz*S*.8,S*.3,3);
    // pushed back, always, and a stagger if it was fast
    const v=S*(1.3+1.9*k)*rt;if(!(this.daze>0)){this.vel.x=nx*v;this.vel.z=nz*v;this.daze=.16+.2*k;this.dz0=this.daze;}if(this.dashT>0)this.dashT=0;this.react('bonk',{gain:.6+.4*k},.3);},
  // may this tree be knocked over right now? Returns true if it stays up this time
  holds(o,sp){const S=this.S;if(S>7||o.sz<S*1.05||this.dashT>0||this.slide>0)return false;if(o.crk)return o.crk>this.t;o.crk=this.t+.5;this.thump(o,Math.max(sp,S*2));this.snd.real('tree',.7,1.2,[o.x,o.z],{gap:.1});return true;},
  // it goes over, and the dog feels the weight of it
  shoved(o,sp){const S=this.S,k=cl(o.sz/(S*4.2));if(k<.08)return;this.vel.multiplyScalar(1-.42*k);this.shake(.08+.34*k);this.sq=Math.max(this.sq||0,k*.8);if(k>.2){this.stop=Math.max(this.stop||0,.02+.04*k);this.snd.real('wood',.4+.5*k,rnd(.6,.75),[o.x,o.z],{gap:.12});this.react('bonk',{gain:.35+.4*k},.5);}},
};
