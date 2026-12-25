// The dog: skinned body with shell fur, and every movement worked out in code.
import * as THREE from 'three';
import { U, patch, geo, unb64 } from './gfx.js';
export const COATS = {
  shiba:{name:'Ginger',base:'#d08a3e',white:'#fff1dc',dark:'#b06a2a'}, black:{name:'Black and tan',base:'#2a2426',white:'#e6b27a',dark:'#171417'},
  cream:{name:'Cream',base:'#f0d3a2',white:'#fffaf0',dark:'#e4bd84'}, choc:{name:'Chocolate',base:'#6e3f26',white:'#d9a273',dark:'#4f2a19'}, snow:{name:'Snow',base:'#eef0f4',white:'#ffffff',dark:'#cfd4de'} };
const lerp=(a,b,t)=>a+(b-a)*t, cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);};
const LEGS=[['bl','',0,-1],['br','',.5,-1],['fl','',.25,1],['fr','',.75,1]];
export class Dog {
  constructor(data, q) {
    this.g=new THREE.Group(); this.S=1; this.ph=0; this.t=Math.random()*9; this.k={}; this.st={u:0,turn:0,air:0,vy:0,carry:0,mouth:0,sit:0,lookY:0,lookP:0,squash:0,happy:.6,brace:0};
    const bones=this.bones=[],N=this.N={}; data.bones.forEach(([n,p,pos],i)=>{const b=new THREE.Bone();b.name=n;b.userData.rest=new THREE.Vector3(...pos);const pr=p<0?new THREE.Vector3():bones[p].userData.rest;b.position.copy(b.userData.rest).sub(pr);b.userData.p0=b.position.clone();if(p>=0)bones[p].add(b);bones.push(b);N[n]=b;});
    const inv=bones.map(b=>new THREE.Matrix4().makeTranslation(-b.userData.rest.x,-b.userData.rest.y,-b.userData.rest.z)); const sk=new THREE.Skeleton(bones,inv);
    const g0=geo(data.body); g0.setAttribute('skinIndex',new THREE.BufferAttribute(unb64(data.body.si,Uint8Array),4)); g0.setAttribute('skinWeight',new THREE.BufferAttribute(unb64(data.body.sw,Uint8Array),4,true));
    const g=new THREE.InstancedBufferGeometry(); for(const k in g0.attributes)g.setAttribute(k,g0.attributes[k]); g.setIndex(g0.index); g.instanceCount=q.fur;
    this.u={uBase:{value:new THREE.Color()},uWhite:{value:new THREE.Color()},uDark:{value:new THREE.Color()},uShells:{value:q.fur},uWind:{value:new THREE.Vector3()},uLen:{value:.082}};
    const vHead=`attribute vec4 col;varying vec4 vC;varying vec3 vR;varying float vS;uniform float uShells,uLen;uniform vec3 uWind;`;
    const vBody=`{float s=(float(gl_InstanceID))/max(uShells-1.,1.);vS=s;vC=col;vR=position;float L=uLen*col.a;vec3 dn=normalize(normal.xyz+vec3(0.,-.45,-.55)*s*.8+uWind*s*s);transformed+=dn*L*s;}`;
    this.mat=patch(new THREE.MeshStandardMaterial({roughness:.92,metalness:0}),{key:'fur',uniforms:this.u,vHead,vBody,
      fHead:`varying vec4 vC;varying vec3 vR;varying float vS;uniform vec3 uBase,uWhite,uDark;`,
      fColor:`{bool inside=vC.r>.9&&vC.g>.9;vec3 q=vR*108.;vec3 id=floor(q),f=fract(q);float best=9.,rnd=0.;
        for(int i=0;i<8;i++){vec3 o=vec3(i&1,(i>>1)&1,(i>>2)&1)+step(.5,f)-1.;vec3 h=h33(id+o);float d=length(o+.15+h*.7-f);if(d<best){best=d;rnd=h.x;}}
        float len=.45+.55*rnd;if(vS>0.){if(inside||vC.a<.03)discard;float w=(1.-vS/len);if(w<=0.||best>.62*pow(w,.55)+.06)discard;}
        float clump=.5+.5*vn(vR.xy*9.+vR.z*7.);vec3 c=mix(uBase,uDark,clamp(vC.g*.75+(clump-.5)*.18,0.,1.));float wm=smoothstep(.38,.62,vC.r+(rnd-.5)*.22);c=mix(c,uWhite,wm);
        c*=mix(.52,1.12,pow(vS,.8))*(.9+.2*rnd);if(inside)c=vec3(.33,.035,.05);diffuseColor.rgb=c;ao_=vC.b*mix(.6,1.,vS);}`,
      fLight:`{vec3 V=normalize(vViewPosition);float rim=pow(1.-clamp(dot(normal,V),0.,1.),3.);vec3 sv=(viewMatrix*vec4(uSunDir,0.)).xyz;float back=pow(max(dot(-V,sv)*.5+.5,0.),2.);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*rim*(uHor*.55+uSunCol*back*1.1)*ao_*vS;reflectedLight.indirectDiffuse+=diffuseColor.rgb*(uHor*.30+vec3(.10,.08,.07))*uNight*ao_;}`});
    this.mat.uniforms_=this.u;
    const m=this.mesh=new THREE.SkinnedMesh(g,this.mat); m.frustumCulled=false; m.add(bones[0]); m.bind(sk,new THREE.Matrix4()); m.receiveShadow=true; m.castShadow=false; this.g.add(m);
    const g1=g0; const sh=this.shadow=new THREE.SkinnedMesh(g1,new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false})); sh.frustumCulled=false; sh.bind(sk,new THREE.Matrix4()); sh.castShadow=true; this.g.add(sh);
    const std=(c,r=.5,e=0)=>patch(new THREE.MeshStandardMaterial({color:c,roughness:r,emissive:e?c:0,emissiveIntensity:e}),{key:'std'});
    const add=(b,geom,mat,p,s,r)=>{const o=new THREE.Mesh(geom,mat);o.position.set(...p).sub(N[b].userData.rest);if(s)o.scale.set(...s);if(r)o.rotation.set(...r);o.castShadow=true;N[b].add(o);return o;};
    const sph=new THREE.SphereGeometry(1,24,18), blk=std('#160d0a',.12), wht=new THREE.MeshBasicMaterial({color:new THREE.Color(1.6,1.6,1.6)});
    this.eyes=[]; for(const s of [1,-1]){const e=add('head',sph,blk,[s*.143,1.305,.868],[.052,.060,.034],[-.12,s*.42,0]);const h=new THREE.Mesh(sph,wht);h.position.set(-.30+.0*s,.40,.78);h.scale.setScalar(.24);e.add(h);const h2=new THREE.Mesh(sph,wht);h2.position.set(.32,-.32,.86);h2.scale.setScalar(.10);e.add(h2);this.eyes.push(e);}
    add('head',sph,std('#1a1210',.28),[0,1.212,1.052],[.060,.044,.040],[.2,0,0]);
    // tongue
    const tg=new THREE.SphereGeometry(1,16,12); this.tongue=add('jaw',tg,std('#f0687c',.42),[0,1.098,.90],[.050,.014,.115],[.12,0,0]); this.tongue.castShadow=false;
    // collar and tag
    const col=new THREE.Mesh(new THREE.TorusGeometry(.272,.036,12,48),std('#e0303a',.55)); col.rotation.x=1.02; col.scale.set(1,1,1.5); col.position.set(0,.99,.455).sub(N.neck.userData.rest); col.castShadow=true; N.neck.add(col); this.collar=col;
    const tag=this.tag=new THREE.Mesh(new THREE.CylinderGeometry(.062,.062,.016,28).rotateX(Math.PI/2),patch(new THREE.MeshStandardMaterial({color:'#ffc93a',roughness:.28,metalness:.55,emissive:'#7a4a00',emissiveIntensity:.5}),{key:'std'})); tag.position.set(0,.815,.685).sub(N.neck.userData.rest); tag.castShadow=true; N.neck.add(tag);
    this.mouth=new THREE.Object3D(); this.mouth.position.set(0,1.105,.93).sub(N.head.userData.rest); N.head.add(this.mouth);
    this.len=LEGS.map(([a,b])=>{const A=N[a+b+'U'].userData.rest,K=N[a+b+'L'].userData.rest,P=N[a+b+'P'].userData.rest;return{H:A,a:Math.hypot(K.y-A.y,K.z-A.z),b:Math.hypot(P.y-K.y,P.z-K.z),ra:Math.atan2(K.z-A.z,-(K.y-A.y)),rb:Math.atan2(P.z-K.z,-(P.y-K.y)),P};});
    this.coat('shiba');
  }
  coat(k){const c=COATS[k]||COATS.shiba;this.u.uBase.value.set(c.base);this.u.uWhite.value.set(c.white);this.u.uDark.value.set(c.dark);}
  // spring helper: each named value eases toward its target
  e(n,t,r,dt){const v=this.k[n]??t;return this.k[n]=v+(t-v)*(1-Math.exp(-r*dt));}
  update(dt) {
    const s=this.st,N=this.N; this.t+=dt; const t=this.t,u=this.e('u',s.u,10,dt),mv=ss(.05,.5,u),run=ss(3,5.5,u),air=this.e('air',s.air,14,dt),sit=this.e('sit',s.sit,7,dt),turn=this.e('turn',s.turn,7,dt),sl=this.e('sl',s.slide||0,16,dt),dz=this.e('dz',s.daze||0,20,dt),dk=this.e('dk',s.duck||0,6,dt);
    const Ls=.62+.27*u, f=u/Ls, d=lerp(.62,.34,ss(1.2,5,u)); this.f=f; this.ph=(this.ph+f*dt)%1; const ph=this.ph,T=Math.PI*2;
    const breath=Math.sin(t*2.6)*.5+.5, sq=this.e('sq',s.squash,22,dt);
    const bob=mv*lerp(Math.abs(Math.sin(ph*T))*.045,Math.sin(ph*T+.6)*.085,run)-run*.05;
    const lift=-sit*.235-sq*.22+bob-(1-mv)*(1-sit)*.01*(1-breath)-s.brace*.12-sl*(.40+bob)-dk*.30-dz*.10;
    N.root.position.copy(N.root.userData.p0).add(V.set(0,lift,0));
    const rp=(run*mv*Math.sin(ph*T+1.9)*.13-sit*.62+air*cl(-s.vy*.09,-.5,.55)-s.carry*0)*(1-sl)-sl*.05-dz*.42; const roll=-turn*.16*mv, yaw=0;
    N.root.rotation.set(rp,yaw,roll+mv*(1-run)*Math.sin(ph*T)*.03);
    const flex=run*mv*Math.sin(ph*T-.2)*.24; const hp=flex-sit*.25+sq*.1, cp=-flex*.8+sit*.10; N.hips.rotation.set(hp,-turn*.18,mv*Math.sin(ph*T)*.05); N.chest.rotation.set(cp,turn*.22,0);
    const ly=this.e('ly',cl(s.lookY+turn*.35,-1.2,1.2),8,dt), lp=this.e('lp',s.lookP,8,dt), hb=mv*(1-run*.3)*Math.sin(ph*T*(run>.5?1:2)+.8)*.05; const bodyP=rp+cp;
    N.neck.rotation.set(-bodyP*.5+lp*.4+hb+dk*.55-dz*.2+run*.22+s.brace*.3,ly*.45,0); N.head.rotation.set(-bodyP*.45+lp*.6-hb-run*.20,ly*.55+dz*Math.sin(t*26)*.5,Math.sin(t*.7)*.05*(1-mv)+dz*Math.sin(t*26+1)*.35+(s.tilt?this.e('tilt',s.tilt,9,dt):this.e('tilt',0,9,dt)));
    const mo=this.e('mo',Math.max(s.mouth,s.carry?.32:0,(1-s.carry)*(.16+.16*Math.sin(t*9)*.5)*s.happy),26,dt); N.jaw.rotation.x=mo*.95; const out=(1-s.carry)*s.happy*cl(mo*3); this.tongue.position.z=.90-.74+out*.05; this.tongue.scale.z=.10+.04*out; this.tongue.rotation.x=.12+out*.35+Math.sin(t*9)*.05*out;
    const wagS=lerp(9,15,s.happy), wag=Math.sin(t*wagS)*lerp(.12,.55,s.happy)*(1-run*.6); N.tail1.rotation.set(.25*run+.12*sit,wag*.7,0);N.tail2.rotation.set(.1*run,wag*.45,0);N.tail3.rotation.set(0,wag*.35,0);N.tail4.rotation.set(0,wag*.3,0);
    const ef=run*.55+air*.35+dz*.9+dk*.5, et=mv*Math.sin(ph*T*2)*.07; N.earL.rotation.set(-ef+et,0,-.10-ef*.25+s.brace*-.3);N.earR.rotation.set(-ef+et,0,.10+ef*.25+s.brace*.3);
    // legs
    const pW=[0,.5,.25,.75],pT=[0,.5,.5,0],pG=[0,.14,.52,.66],tr=ss(1.2,2.6,u);
    LEGS.forEach(([a,b],i)=>{
      const L=this.len[i],front=i>1,par=front?cp+rp:hp+rp,sgn=i%2?-1:1; const off=lerp(lerp(pW[i],pT[i],tr),pG[i],run); const p=(ph+off)%1; let z,y; const amp=d*Ls;
      if(p<d){z=lerp(.5,-.5,p/d)*amp;y=0;}else{const k=(p-d)/(1-d);z=lerp(-.5,.5,k*k*(3-2*k))*amp;y=Math.sin(k*Math.PI)*(.10+.12*tr+.06*run);}
      z*=mv;y*=mv; if(p<d&&this.prev&&this.prev[i]>=d&&mv>.5&&air<.3&&this.onStep)this.onStep(i); (this.prev||(this.prev=[]))[i]=p;
      let fy=L.P.y+y,fz=L.P.z+z; if(sit){fz=lerp(fz,front?.30:-.02,sit);fy=lerp(fy,front?.11:.10,sit);}
      if(s.dig&&front){fy+=Math.max(0,Math.sin(t*18+i*3))*.2;fz+=Math.cos(t*18+i*3)*.12;}
      if(air>.01){const tk=cl(-s.vy*.12+.2,0,1);fy=lerp(fy,L.P.y+lift+lerp(front?.18:.02,.10,tk),air);fz=lerp(fz,L.P.z+(front?lerp(.36,.14,tk):lerp(-.34,.16,tk)),air);}
      if(sl>.01){fy=lerp(fy,(front?.16:.12)+Math.sin(t*22+i)*.03,sl);fz=lerp(fz,L.P.z+(front?.62:-.62),sl);}
      // joint position in dog space after root and torso pitch
      const R0=N.root.userData.rest,J=N[front?'chest':'hips'].userData.rest; const rot=(yy,zz,an)=>[yy*Math.cos(an)-zz*Math.sin(an),yy*Math.sin(an)+zz*Math.cos(an)];
      let [jy,jz]=rot(J.y-R0.y,J.z-R0.z,rp),[hy,hz]=rot(L.H.y-J.y,L.H.z-J.z,par); hy+=jy+R0.y+lift;hz+=jz+R0.z;
      const ty=fy-hy,tz=fz-hz,D=cl(Math.hypot(ty,tz),Math.abs(L.a-L.b)+.02,(L.a+L.b)*.998),ang=Math.atan2(tz,-ty); const A=Math.acos(cl((L.a*L.a+D*D-L.b*L.b)/(2*L.a*D),-1,1)),B=Math.acos(cl((L.a*L.a+L.b*L.b-D*D)/(2*L.a*L.b),-1,1)); const bend=front?-1:1;
      const au=ang+bend*A, al=au-bend*(Math.PI-B); const r1=-(au-L.ra)-par, r2=-(al-L.rb)-par-r1;
      N[a+b+'U'].rotation.set(r1,0,sgn*(roll*-.5+sit*(front?0:.16)+sl*(front?.85:.6)));N[a+b+'L'].rotation.set(r2,0,0);N[a+b+'P'].rotation.set(-(par+r1+r2)+(p>=d?mv*.55*Math.sin((p-d)/(1-d)*Math.PI):0)+air*.5,0,0);
    });
    const bl=(t%3.7)<.12||s.shut?.12:1; this.eyes.forEach(e=>e.scale.y=.060*bl);
    this.tag.rotation.z=Math.sin(t*7)*.12*mv; this.u.uWind.value.set(-turn*.3,-.05,-.5*run*mv-air*.2);
    this.g.scale.setScalar(this.S);
  }
}
const V=new THREE.Vector3();
