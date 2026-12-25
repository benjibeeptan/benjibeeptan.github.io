// The last two sticks are too big to carry level: the dog has them by the thin end and the foot ploughs up the street behind.
import * as THREE from 'three';
const V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const X=new V3(),Y=new V3(),Z=new V3(),UP=new V3(0,1,0),M=new THREE.Matrix4(),_v=new V3();
export const Drag={
  // where the jaws want the tower to point. It trails off to one side, swings with the head, and lags like the weight it is
  aimDrag(s,mp,q,dt){const rt=this.ph.rate,S=this.S,g=this.gaze,T=this.dg||(this.dg={});if(T.i!==s.i||s.t<.05){T.i=s.i;T.sd=T.sd||1;T.a=null;}
    if(Math.abs(g.y)>.45)T.sd=Math.sign(g.y);T.sm=(T.sm??T.sd)+(T.sd-(T.sm??T.sd))*(1-Math.exp(-dt*2.2));const want=this.yaw+(this.tw||0)+Math.PI+T.sm*.55+g.y*1.15;if(T.a==null)T.a=want;
    // follow the turn the long way round when the body spins, never by the short cut
    T.last=T.last??want;let d=want-T.last;d=wrap(d);T.goal=(T.goal??T.a)+d;T.last=want;const e=T.goal-T.a,m=13*rt;T.v=cl(e*7*rt**.5,-m,m);T.a+=T.v*dt;if(Math.abs(e)>9){T.goal=T.a+wrap(e);}
    const L=s.s.grip,lift=Math.max(0,g.p)*S*1.5,gy=Math.max(0,this.world.hill(mp.x+Math.sin(T.a)*L*.9,mp.z+Math.cos(T.a)*L*.9));const sp=cl((mp.y-gy-s.s.drag-lift)/L,-.6,.8),cp=Math.sqrt(1-sp*sp);
    X.set(-Math.sin(T.a)*cp,sp,-Math.cos(T.a)*cp);Z.crossVectors(X,UP).normalize();Y.crossVectors(Z,X);q.setFromRotationMatrix(M.makeBasis(X,Y,Z));},
  // what the foot does to the road
  plough(dt){const s=this.ph.stick;if(!s||!s.s.drag||s.t<.4){this.snd.hum('drag','rainL',0);return;}const p=s.pts[0],v=s.pv[0],S=this.S,rt=this.ph.rate,F=this.fx,R=s.i===6?17:19,gy=Math.max(0,this.world.hill(p.x,p.z)),on=p.y-gy<R*1.25,h=Math.hypot(v.x,v.z),k=on?cl(h/(S*2.2*rt)):0;
    this.snd.hum('drag','rainL',k*.95,.38,0,520);if(!on){this.fur=null;return;}if(k<.06)return;
    if(!this.fur){this.fur=[p.x,p.z];this.shake(.5);this.snd.play('crash',.9,.6,[p.x,p.z]);F.dust(p.x,gy,p.z,R,8);}
    const dx=p.x-this.fur[0],dz=p.z-this.fur[1],l=Math.hypot(dx,dz),wet=this.world.water(p.x,p.z)<0;if(l>9){const n=Math.min(8,Math.floor(l/9));for(let i=1;i<=n;i++){const x=this.fur[0]+dx*i/n,z=this.fur[1]+dz*i/n;if(!wet){this.ruin.stamp(3,x,z,R*.95);this.ruin.stamp(1,x,z,R*1.5);}
        if(i%2){const c=Math.random()<.5?[.30,.27,.24]:[.42,.41,.40],nx=-dz/l,nz=dx/l,sd=Math.random()<.5?1:-1;F.rocks(x+nx*sd*R*.6,gy+2,z+nz*sd*R*.6,R*.20,3,nx*sd*R*1.1+v.x*.12,R*(.8+k),nz*sd*R*1.1+v.z*.12,c);}}
      this.fur=[p.x,p.z];if(Math.random()<.30)this.snd.real('crumble',.5*k,rnd(.7,.95),[p.x,p.z],{max:2,gap:.5});if(Math.random()<.16)this.snd.real('rebar',.45,rnd(.6,.85),[p.x,p.z],{max:1});}
    if(Math.random()<dt*34*k)F.dust(p.x+rnd(-R,R)*.6,gy,p.z+rnd(-R,R)*.6,R*(wet?.45:.62),2,wet?[.8,.92,1]:[.52,.46,.40]);if(!wet&&Math.random()<dt*26*k)F.sparks(p.x+rnd(-R,R)*.5,gy+1,p.z+rnd(-R,R)*.5,R*2.0,6,[1.4,.8,.25]);
    if(k>.3)this.sh=Math.max(this.sh||0,.16*k);
    // the foot is wide: clear what the thin sample line misses
    const W=this.world;W.near(W.bcell,p.x,p.z,R+16,b=>{if(b.top<=0||h<S*.35*rt)return;const x=p.x-b.x,z=p.z-b.z;if(Math.abs(b.ca*x-b.sa*z)<b.w/2+R*.8&&Math.abs(b.sa*x+b.ca*z)<b.d/2+R*.8&&!(b.plT>this.t)){b.plT=this.t+.22;this.hitB(b,0,_v.copy(v).setY(4).clampLength(0,S*3).clone());}});
    const T=[];W.near(W.cells,p.x,p.z,R+2,o=>{if(!o.food)T.push(o);});for(const o of T.slice(0,10))this.launch(o,_v.set(v.x*.5+rnd(-6,6),rnd(8,20),v.z*.5+rnd(-6,6)).clone());for(const c of this.cars)if(c.on&&Math.hypot(c.x-p.x,c.z-p.z)<R)this.flingCar(c,_v.set(v.x*.5,rnd(8,18),v.z*.5).clone());for(const q of this.people)if(q.on&&q.st!=='rag'&&Math.hypot(q.x-p.x,q.z-p.z)<R)this.hitP(q,_v.set(v.x*.5,10,v.z*.5).clone());},
};
