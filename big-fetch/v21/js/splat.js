// Now and then somebody the dog hits flies straight at the camera, smacks into the glass and slides off.
import * as THREE from 'three';
const M4=THREE.Matrix4,V3=THREE.Vector3,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const FLY=.42,HOLD=.75,SLIDE=1.0,X=new V3(),Y=new V3(),Z=new V3(),P=new V3(),A=new V3(),_m=new M4(),_r=new M4(),_s=new V3();
export const Splat={
  // only while the dog is a large dog: any smaller and people don't fly, any bigger and they are ants
  splat(p){const S=this.S;if(S<1.3||S>12||p.k||this.mode!=='play'||(this.splT||0)>this.t||this.calmCam&&Math.random()<.5)return false;const n=this.people.filter(q=>q.st==='splat').length;if(n>1||Math.random()>(n?.3:.13))return false;
    if(!n)this.splT=0;p.st='splat';p.on=false;p.y=0;p.coo=0;p.sp={t:0,x:p.x,y:1,z:p.z,u:(this.splU=-(this.splU||(Math.random()<.5?-1:1)))*rnd(.16,.44),v:rnd(.02,.3),rz:rnd(-.7,.7),wob:Math.random()*6};this.snd.play('whoosh',.6,1.2);return true;},
  splats(dt){for(const p of this.people){if(p.st!=='splat')continue;const s=p.sp,d=s.t;s.t+=dt;
      if(d<FLY&&s.t>=FLY){this.snd.real('hit',1.1,.8);this.snd.real('fall',1,1.1);this.shake(.5);this.splT=this.t+7;if(!this.shout('splat',p,1))this.snd.real('ow',1,1);}
      if(s.t>FLY+HOLD+SLIDE){const c=this.gfx.cam.position;p.st='up';p.t=0;p.on=true;p.y=0;p.sp=null;const f=this.gfx.cam.getWorldDirection(A);p.x=c.x+f.x*this.S*1.4;p.z=c.z+f.z*this.S*1.4;this.fx.dust(p.x,0,p.z,.3,2);this.snd.real('fall',.5,1,[p.x,p.z]);}}},
  // the body is posed at the origin, then moved to a place on the lens
  drawSplat(r,B){const s=r.sp,c=this.gfx.cam,S=this.S,t=s.t,D=S*.42,H=2*D*Math.tan(c.fov*Math.PI/360),W=H*c.aspect,k1=H*.58/1.7/r.h;c.matrixWorld.extractBasis(X,Y,Z);
    const q=cl(t/FLY),e=q*q,on=t>=FLY,h=t-FLY,sl=cl((h-HOLD)/SLIDE),stick=on?cl(h/HOLD)*.05:0,fall=sl*sl*1.5+sl*.12;
    const u=cl(s.u,-.5+.2*H/W,.5-.2*H/W);P.copy(c.position).addScaledVector(Z,-D).addScaledVector(X,W*u).addScaledVector(Y,H*(s.v-.5+.42-stick-fall));
    if(!on){A.set(s.x,s.y,s.z);P.lerpVectors(A,P,e);P.y+=Math.sin(q*Math.PI)*S*.5;}
    const k=lerp(1,k1,on?1:e),f=r.f=(r.f||0)+.3;if(on){const w=h<HOLD?Math.sin(h*26)*.12*Math.exp(-h*5):Math.sin(t*20)*.25*sl;r.p={y:0,al:0,ar:0,alz:2.25+w,arz:2.05-w,el:-.1,er:-.1,ll:-.1,lr:.05,lz:.42,kl:.25,kr:.12,hy:.75,hx:.05};}else r.p={al:-2.6+Math.sin(f)*.6,ar:-2.6-Math.sin(f)*.6,el:-.3,er:-.3,alz:.5,arz:.5,ll:Math.sin(f)*.6,lr:-Math.sin(f)*.6,lz:.2,kl:.6,kr:.6};
    const ox=r.x,oy=r.y,oz=r.z,oa=r.a;r.x=r.y=r.z=r.a=0;r.world(k);r.x=ox;r.y=oy;r.z=oz;r.a=oa;
    const sq=on?1-.55*Math.exp(-h*9):1;_m.makeBasis(X,Y,Z).multiply(_r.makeRotationZ(s.rz+(on?0:(1-q)*7))).scale(_s.set(1+(1-sq)*.35,1+(1-sq)*.25,sq*.75)).multiply(_r.makeTranslation(0,-.85*k*r.h,0)).setPosition(0,0,0);
    A.set(0,-.85*k*r.h,0).applyMatrix4(_m);_m.setPosition(P.x+A.x,P.y+A.y,P.z+A.z);for(const n in r.J)r.J[n].premultiply(_m);r.draw(B,k);
    r.x=P.x;r.z=P.z;},
};
