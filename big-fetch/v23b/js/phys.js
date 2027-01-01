// Rapier world: the held stick, falling buildings, thrown cars and ragdolls.
import * as THREE from 'three';
import R from '../../vendor/rapier.js';
import { META, LEAF } from './models.js';
const V3=THREE.Vector3,Q4=THREE.Quaternion,M4=THREE.Matrix4;
const STAT=1,DOG=2,DYN=4,STICK=8,RAG=16; const grp=(a,b)=>(a<<16)|b;
const cl=(x,a,b)=>Math.min(b,Math.max(a,x));
// each stick: how its model sits along x, where the jaws grip, its thickness
const RZ=new M4().makeRotationZ(-Math.PI/2);
export const STICKS=[
  {name:'a twig',len:.84,grip:.42,rad:.04,bite:.034,parts:[['stick0',new M4()]],mass:1},
  {name:'a bamboo pole',len:4.6,grip:2.45,rad:.09,bite:.060,parts:[['stick1',new M4().makeScale(4.6/3,1.15,1.15),0,1.5]],mass:1},
  {name:'a cherry tree',len:6.2,grip:1.15,rad:.30,bite:.26,tree:1,parts:[['cherry1',RZ.clone().premultiply(new M4().makeTranslation(-1.15,0,0)),0],['cherry1',RZ.clone().premultiply(new M4().makeTranslation(-1.15,0,0)),1],['roots',RZ.clone().premultiply(new M4().makeTranslation(-1.15,0,0)),0]],mass:1},
  {name:'a street light',len:7.4,grip:2.5,rad:.22,bite:.075,parts:[['lamp',RZ.clone().premultiply(new M4().makeTranslation(-2.5,0,0))]],mass:1},
  {name:'the train',len:56.4,grip:28.2,rad:1.4,bite:1.75,parts:[['train',new M4().makeRotationY(Math.PI/2).premultiply(new M4().makeTranslation(0,-1.9,0))]],mass:1,train:1},
  {name:'Tokyo Tower',len:130,grip:72,drag:11,rad:3.4,bite:3.1,parts:[['tokyotower',RZ.clone().premultiply(new M4().makeTranslation(-72,0,0))]],mass:1,taper:1},
  {name:'Skytree',len:250,grip:122,drag:10,rad:5,bite:6.6,parts:[['skytree',RZ.clone().premultiply(new M4().makeTranslation(-122,0,0))]],mass:1,taper:1}];
export class Phys{
  static async init(){await R.init();}
  constructor(){this.w=new R.World({x:0,y:-9.8,z:0});this.w.timestep=1/60;const f=this.w.createRigidBody(R.RigidBodyDesc.fixed());this.w.createCollider(R.ColliderDesc.cuboid(4000,10,4000).setTranslation(0,-10,0).setFriction(.9).setCollisionGroups(grp(STAT,DYN|STICK|RAG)),f);
    this.dyn=[];this.stat=new Map();this.dog=[];this.S=0;this.stick=null;this.rag=[];}
  scale(S){if(Math.abs(S/this.S-1)<.05)return;this.S=S;this.rate=Math.pow(S,-.24);if(S<1)this.rate=1;this.g=9.8*Math.pow(Math.max(S,1),.52);this.w.integrationParameters.lengthUnit=Math.max(.3,S*.6);this.w.gravity={x:0,y:-this.g,z:0};
    for(const b of this.dog)this.w.removeRigidBody(b.b);this.dog=[['chest',.32],['hips',.30],['head',.30],['flP',.12],['frP',.12],['blP',.12],['brP',.12]].map(([n,r])=>{const b=this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());this.w.createCollider(R.ColliderDesc.ball(r*S).setFriction(.6).setCollisionGroups(grp(DOG,DYN|RAG)),b);return{n,b};});this.fresh=true;}
  moveDog(dog){for(const d of this.dog){dog.N[d.n].getWorldPosition(_v);if(this.fresh)d.b.setTranslation(_v,true);else d.b.setNextKinematicTranslation(_v);}this.fresh=false;}
  // solid boxes only for things the dog cannot break yet
  land(V,I){const b=this.w.createRigidBody(R.RigidBodyDesc.fixed());this.w.createCollider(R.ColliderDesc.trimesh(V,I).setFriction(.9).setCollisionGroups(grp(STAT,DYN|STICK|RAG)),b);}
  wall(key,x,y,z,w,h,d,a){let s=this.stat.get(key);if(s){s.t=this.tick;return;}const b=this.w.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x,y+h/2,z).setRotation(_q.setFromAxisAngle(UP,a)));this.w.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setFriction(.5).setCollisionGroups(grp(STAT,DYN|STICK|RAG)),b);this.stat.set(key,{b,t:this.tick});}
  dropWall(k){const s=this.stat.get(k);if(s){this.w.removeRigidBody(s.b);this.stat.delete(k);}}
  sweep(){for(const [k,s] of this.stat)if(this.tick-s.t>50){this.w.removeRigidBody(s.b);this.stat.delete(k);}}
  box(p,q,half,o={}){ // free rigid body; parts are drawn from its transform
    const b=this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setLinearDamping(o.ld??.12).setAngularDamping(o.ad??.35).setCcdEnabled(!!o.ccd));
    const vol=half[0]*half[1]*half[2]*8;this.w.createCollider(R.ColliderDesc.cuboid(...half).setFriction(.65).setRestitution(o.rest??.12).setMass(o.mass||vol*.25).setCollisionGroups(grp(DYN,o.f??(STAT|DOG|DYN|STICK|RAG))),b);
    if(o.v)b.setLinvel(o.v,true);if(o.w)b.setAngvel(o.w,true);const d={b,half,t:0,ttl:o.ttl||9,parts:o.parts,kind:o.kind,own:o.own,pv:new V3(),sz:Math.max(...half)*2,data:o.data};this.dyn.push(d);if(this.dyn.length>(this.cap||120)){const i=this.dyn.findIndex(e=>!e.kind);if(i>=0){this.kill(this.dyn[i]);this.dyn.splice(i,1);}}return d;}
  prop(k,x,y,z,a,s,c,r,v,w,o={}){const m=META[k].size,lo=META[k].lo||[-m[0]/2,0,-m[2]/2],h=[Math.max(.02,m[0]*s/2),Math.max(.02,m[1]*s/2),Math.max(.02,m[2]*s/2)];const tree=!!LEAF[k];if(tree){h[0]*=.42;h[2]*=.42;}
    const cx=tree?0:(lo[0]+m[0]/2)*s,cy=(lo[1]+m[1]/2)*s,cz=tree?0:(lo[2]+m[2]/2)*s;_q.setFromAxisAngle(UP,a);_v.set(cx,cy,cz).applyQuaternion(_q);const L=new M4().makeScale(s,s,s).setPosition(-cx,-cy,-cz);const parts=[[k,L,c,r]];if(tree)parts.push([k,L,o.leafCol,r,1]);
    return this.box({x:x+_v.x,y:y+_v.y+.02,z:z+_v.z},_q,h,{v,w,parts,...o});}
  kill(d){if(d.b){this.w.removeRigidBody(d.b);d.b=null;}}
  // ---- the stick
  grab(i,p,q){this.drop(3);const s=STICKS[i],L=s.len,g=s.grip;const b=this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation(q).setGravityScale(0).setCcdEnabled(true).setAngularDamping(.2));
    const add=(x,h,r)=>this.w.createCollider(R.ColliderDesc.cuboid(h,r,r).setTranslation(x,0,0).setMass(L*.1).setFriction(.35).setRestitution(.1).setCollisionGroups(grp(STICK,STAT|DYN|RAG)),b);
    const st=this.stick={i,s,b,cars:[],J:[],pts:[],pv:[]};
    if(s.train){add(0,9.2,1.4);for(const e of[-1,1]){_v.set(e*18.9,0,0).applyQuaternion(q).add(p);const c=this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(_v.x,_v.y,_v.z).setRotation(q).setAngularDamping(.5).setLinearDamping(.12).setGravityScale(.8));this.w.createCollider(R.ColliderDesc.cuboid(9.1,1.35,1.35).setMass(1.2).setFriction(.3).setCollisionGroups(grp(STICK,STAT|DYN|RAG)),c);st.J.push(this.w.createImpulseJoint(R.JointData.spherical({x:e*9.45,y:0,z:0},{x:-e*9.45,y:0,z:0}),b,c,true));st.cars.push({b:c,e});}}
    else if(s.taper){add(-g+L*.10,L*.10,s.rad*2.4);add(-g+L*.35,L*.15,s.rad*1.1);add(-g+L*.75,L*.25,s.rad*.45);}
    else add(L/2-g,L/2,s.rad);
    const n=s.train?15:13;for(let k=0;k<n;k++){st.pts.push(new V3());st.pv.push(new V3());}st.t=0;return st;}
  drop(keep){const s=this.stick;if(!s)return;const m=new M4();const mk=(b,parts)=>{const p=b.translation(),q=b.rotation(),h=s.s.train?[9.2,1.4,1.4]:[s.s.len/2,s.s.rad,s.s.rad];const off=s.s.train?0:s.s.len/2-s.s.grip;_q.copy(q);_v.set(off,0,0).applyQuaternion(_q);const v=b.linvel(),w=b.angvel();
      this.box({x:p.x+_v.x,y:p.y+_v.y,z:p.z+_v.z},_q,h,{v,w,ttl:keep==null?1e9:24,kind:keep==null?'stick':'oldstick',data:s.i,parts:parts.map(([n,M,lf])=>[n,M.clone().premultiply(m.makeTranslation(-off,0,0)),lf?BLO:WH,.3,lf]),ad:1.2});};
    mk(s.b,s.s.parts);for(const j of s.J)this.w.removeImpulseJoint(j,true);for(const c of s.cars){mk(c.b,this.carParts(c.e));this.w.removeRigidBody(c.b);}this.w.removeRigidBody(s.b);this.stick=null;}
  carParts(e){return[['trainF',new M4().makeRotationY(e*Math.PI/2).setPosition(0,-1.9,0)]];}
  // Jaws pull the stick to the mouth with limited strength, so weight and swing are real.
  hold(mp,mq,mv,mw,dt){const s=this.stick;if(!s)return;const b=s.b,p=b.translation(),r=b.rotation(),S=this.S,rt=this.rate;s.t+=dt;const ease=Math.min(1,s.t*rt/.9);
    const v=b.linvel(),w=b.angvel();_v.set(mp.x-p.x,mp.y-p.y,mp.z-p.z);s.err=_v.length();_v.multiplyScalar(20*rt);_v.clampLength(0,S*(8+40*ease)*rt);_v.add(mv);_a.set(_v.x-v.x,_v.y-v.y,_v.z-v.z).clampLength(0,S*(60+500*ease)*rt*rt*dt+1e-4);b.setLinvel({x:v.x+_a.x,y:v.y+_a.y,z:v.z+_a.z},true);
    _q.set(r.x,r.y,r.z,r.w).invert().premultiply(mq);if(_q.w<0)_q.set(-_q.x,-_q.y,-_q.z,-_q.w);const an=2*Math.acos(cl(_q.w,-1,1)),k=Math.sin(an/2);_v.set(_q.x,_q.y,_q.z).multiplyScalar(k>1e-4?an/k:0);const long=cl(s.s.len/(S*4),.5,2.2);
    _v.multiplyScalar(11*rt/Math.sqrt(long)).add(mw);_a.set(_v.x-w.x,_v.y-w.y,_v.z-w.z).clampLength(0,(20+130*ease)*rt*rt/long*dt);b.setAngvel({x:w.x+_a.x,y:w.y+_a.y,z:w.z+_a.z},true);}
  sample(){const s=this.stick;if(!s)return;const P=s.pts,W=s.pv,n=P.length;const f=(b,x,i)=>{const p=b.translation(),q=b.rotation(),v=b.linvel(),w=b.angvel();_v.set(x,0,0).applyQuaternion(_q.set(q.x,q.y,q.z,q.w));P[i].set(p.x+_v.x,p.y+_v.y,p.z+_v.z);W[i].set(v.x+w.y*_v.z-w.z*_v.y,v.y+w.z*_v.x-w.x*_v.z,v.z+w.x*_v.y-w.y*_v.x);};
    if(s.s.train){for(let i=0;i<5;i++){f(s.cars[0].b,-9+i*4.5,i);f(s.b,-9+i*4.5,5+i);f(s.cars[1].b,-9+i*4.5,10+i);}}else for(let i=0;i<n;i++)f(s.b,-s.s.grip+s.s.len*(i+.3)/(n-.4),i);}
  // ---- ragdoll from a rig pose. k = scale over a 1.7 m person
  ragdoll(rig,v,spin,k=1){const J=rig.world(k),bodies=[];const defs=[['torso',[.17,.30,.13],[0,.27,0],3],['head',null,[0,.19,0],1],['uL',[.06,.14,.06],[0,-.12,0],.5],['uR',[.06,.14,.06],[0,-.12,0],.5],['fL',[.05,.16,.05],[0,-.14,0],.4],['fR',[.05,.16,.05],[0,-.14,0],.4],['tL',[.085,.19,.085],[0,-.18,0],.9],['tR',[.085,.19,.085],[0,-.18,0],.9],['sL',[.065,.21,.08],[0,-.20,.02],.7],['sR',[.065,.21,.08],[0,-.20,.02],.7]];const B={};
    for(const [n,h,o,m] of defs){const M=J[n];M.decompose(_v,_q,_s);const b=this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(_v.x,_v.y,_v.z).setRotation(_q).setLinvel(v.x*(1+.1*Math.random()),v.y,v.z).setAngvel(spin).setAngularDamping(.9).setLinearDamping(.1));const c=(h?R.ColliderDesc.cuboid(h[0]*k,h[1]*k,h[2]*k):R.ColliderDesc.ball(.18*k)).setTranslation(o[0]*k,o[1]*k,o[2]*k).setMass(m*k*k*k*.06).setFriction(.7).setRestitution(.15).setCollisionGroups(grp(RAG,STAT|DOG|STICK|DYN));this.w.createCollider(c,b);B[n]=b;bodies.push([n,b]);}
    const jn=(a,b,p)=>this.w.createImpulseJoint(R.JointData.spherical({x:p[0]*k,y:p[1]*k,z:p[2]*k},{x:0,y:0,z:0}),B[a],B[b],true);const hn=(a,b,p,lo,hi)=>{const d=R.JointData.revolute({x:0,y:p*k,z:0},{x:0,y:0,z:0},{x:1,y:0,z:0});d.limitsEnabled=true;d.limits=[lo,hi];this.w.createImpulseJoint(d,B[a],B[b],true);};
    jn('torso','head',[0,.56,0]);jn('torso','uL',[.23,.47,0]);jn('torso','uR',[-.23,.47,0]);hn('uL','fL',-.25,-2.4,.05);hn('uR','fR',-.25,-2.4,.05);jn('torso','tL',[.095,0,0]);jn('torso','tR',[-.095,0,0]);hn('tL','sL',-.36,-.05,2.3);hn('tR','sR',-.36,-.05,2.3);
    const r={bodies,B,rig,k,t:0,still:0};this.rag.push(r);return r;}
  freeRag(r){for(const [,b] of r.bodies)this.w.removeRigidBody(b);r.bodies=[];const i=this.rag.indexOf(r);if(i>=0)this.rag.splice(i,1);}
  step(){this.tick=(this.tick||0)+1;this.w.step();if(this.tick%20===0)this.sweep();}
  mat(b,out){const p=b.translation(),q=b.rotation();return out.compose(_v.set(p.x,p.y,p.z),_q.set(q.x,q.y,q.z,q.w),ONE);}
}
const _v=new V3(),_a=new V3(),_s=new V3(),_q=new Q4(),UP=new V3(0,1,0),ONE=new V3(1,1,1),WH=[1,1,1],BLO=[1,.40,.57];
