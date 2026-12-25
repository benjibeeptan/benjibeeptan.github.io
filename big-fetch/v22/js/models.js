// Every model from Blender, drawn through one material and instanced.
import * as THREE from 'three';
import { U, patch, geo, unb64, SURF } from './gfx.js';
export const G={}, META={}, LEAF={};
// iB.a says what the thing is made of: 0-15 a wall texture, 200+ see SURFACE
export const SURFACE={car:200,cloth:201,prop:202,trunk:204,old:205};
const KIND=n=>/^(car|taxi|police|kei|bus|train|drift|sport|van|scoot|limo)/.test(n)?200:/^(torso|head|uarm|farm|thigh|shin|pauldron)/.test(n)?201:LEAF[n]||n==='roots'||n==='pit'?204:/^(temple|pagoda|gate|castle|torii|stonelamp|shrine)/.test(n)?205:202;
const sMat = {
  vHead:`attribute vec4 col;attribute float mid;attribute vec4 iA;attribute vec4 iB;varying vec4 vC;varying float vM;varying vec4 vA;varying vec4 vB;varying vec3 vO,vON,vVX,vVY;varying float vUp;uniform float uTime;`,
  vBody:`vC=col;vM=mid;vA=iA;vB=iB;{vec3 X=instanceMatrix[0].xyz,Y=instanceMatrix[1].xyz;float sx=length(X);vO=position*vec3(sx,length(Y),length(instanceMatrix[2].xyz));vON=normal;vVX=(viewMatrix*vec4(X/sx,0.)).xyz;vVY=(viewMatrix*vec4(normalize(Y),0.)).xyz;vUp=normalize(Y).y>.9995?instanceMatrix[3].y:0.;}
    if(mid>4.5&&mid<5.5){vec3 w=(instanceMatrix*vec4(position,1.)).xyz;transformed.xz+=sin(uTime*1.7+w.xz*.6)*.025*position.y;}`,
  fHead:`${SURF}varying vec4 vC;varying float vM;varying vec4 vA;varying vec4 vB;varying vec3 vO,vON,vVX,vVY;varying float vUp;vec3 lin3(vec3 c){return pow(c,vec3(2.2));}uniform float uTime;float refl_=0.,rr_=.1;vec3 rt_=vec3(1.);
    vec3 dX_,dY_;
    // read a texture on whichever side of the box this pixel faces
    vec3 surfT(int l,float sz,float bump,float mx){vec3 a=abs(vON),p=vO+vec3(0.,vUp,0.);vec2 u,dx,dy;vec3 T,B,Z=cross(vVX,vVY);
      if(a.y>max(a.x,a.z)){u=p.xz;dx=dX_.xz;dy=dY_.xz;T=vVX;B=-Z;}else if(a.x>a.z){u=vec2(p.z,-p.y);dx=vec2(dX_.z,-dX_.y);dy=vec2(dY_.z,-dY_.y);T=Z;B=vVY;}else{u=vec2(p.x,-p.y);dx=vec2(dX_.x,-dX_.y);dy=vec2(dY_.x,-dY_.y);T=vVX;B=vVY;}
      u/=sz;dx/=sz;dy/=sz;vec3 n=textureGrad(tN,vec3(u,float(l)),dx,dy).xyz;nO_+=(T*(n.x*2.-1.)+B*(n.y*2.-1.))*bump;rg_=mix(rg_,n.z,mx);return textureGrad(tC,vec3(u,float(l)),dx,dy).rgb/tM[l];}
    vec3 roofT(float bump){vec3 p=vO;vec2 u,dx,dy;vec3 T,B,Z=cross(vVX,vVY);if(abs(vON.x)>abs(vON.z)){float s=sign(vON.x);u=vec2(-p.z*s,p.x*s);dx=vec2(-dX_.z*s,dX_.x*s);dy=vec2(-dY_.z*s,dY_.x*s);T=-Z*s;B=-vVX*s;}else{float s=sign(vON.z);u=vec2(p.x*s,p.z*s);dx=vec2(dX_.x,dX_.z)*s;dy=vec2(dY_.x,dY_.z)*s;T=vVX*s;B=-Z*s;}
      u/=2.;dx/=2.;dy/=2.;vec3 n=textureGrad(tN,vec3(u,12.),dx,dy).xyz;nO_+=(T*(n.x*2.-1.)+B*(n.y*2.-1.))*bump;rg_=n.z;return textureGrad(tC,vec3(u,12.),dx,dy).rgb/tM[12];}
    // a room behind the glass: back wall, side walls, floor, ceiling light, furniture and curtains
    vec3 room(float seed,float on,out float cur){vec3 a=abs(vON),p=vO;vec3 c=inverse(mat3(vVX,vVY,cross(vVX,vVY)))*normalize(-vViewPosition);vec3 rd;vec2 q;
      if(a.x>a.z){float s=sign(vON.x);q=vec2(-p.z*s,p.y);rd=vec3(-c.z*s,c.y,-c.x*s);}else{float s=sign(vON.z);q=vec2(p.x*s,p.y);rd=vec3(c.x*s,c.y,-c.z*s);}
      vec2 cs=vec2(2.8,3.3);vec2 id=floor((q+vec2(140.,33.))/cs),f=fract((q+vec2(140.,33.))/cs)*cs;float h=h21(id+floor(seed*83.)*3.1),h2=fract(h*17.3),h3=fract(h*61.7);
      cur=step(h2,.42)*smoothstep(.02,-.02,abs(f.x-cs.x*.5)-cs.x*(.5-h3*.42))*-1.+step(h2,.42);float D=2.6;rd.z=max(rd.z,.02);
      float tx=(rd.x>0.?cs.x-f.x:-f.x)/(rd.x>0.?max(rd.x,1e-4):min(rd.x,-1e-4)),ty=(rd.y>0.?cs.y-f.y:-f.y)/(rd.y>0.?max(rd.y,1e-4):min(rd.y,-1e-4)),tz=D/rd.z;float t=min(min(tx,ty),tz);vec3 hp=vec3(f,0.)+rd*t;
      vec3 wall=mix(vec3(.62,.56,.47),mix(vec3(.45,.55,.60),vec3(.66,.45,.36),step(.6,h3)),step(.45,h2));vec3 c0;
      if(t==tz){float sh=step(.35,h3)*step(hp.y,1.0+h2*1.1)*step(abs(hp.x-cs.x*(.3+.4*h3)),.55);c0=wall*mix(1.,.28,sh);c0=mix(c0,vec3(.25,.35,.5),step(.7,h2)*step(abs(hp.x-cs.x*.5),.42)*step(abs(hp.y-1.9),.3));}
      else if(t==ty){c0=rd.y>0.?vec3(.72)+vec3(1.3)*on*step(abs(hp.x-cs.x*.5),.35)*step(abs(hp.z-1.2),.7):vec3(.30,.21,.14);}else c0=wall*.72;
      c0*=mix(exp(-hp.z*.55)*.55,exp(-hp.z*.16),on);vec3 cu=mix(vec3(.75,.70,.62),vec3(.55,.62,.66),step(.5,h3))*(.72+.28*sin(f.x*26.));return mix(c0,cu*mix(.5,.9,on),clamp(cur,0.,1.));}`,
  fColor:`dX_=dFdx(vO+vec3(0.,vUp,0.));dY_=dFdy(vO+vec3(0.,vUp,0.));vec3 c_=lin3(vC.rgb);int m_=int(vM+.5),s_=int(vB.a*255.+.5);ao_=vC.a;rg_=.86;float near_=1.-smoothstep(120.,420.,-vViewPosition.z);
    if(m_==1){c_*=vA.rgb;if(s_<16){float z=s_==7?1.92:s_==8?1.02:s_==9?1.6:s_==10?1.3:s_==11?1.6:3.;c_*=mix(vec3(1.),surfT(s_,z,s_==10?.8:1.,1.),.35+.65*near_);if(s_==7||s_==8){refl_=.5;rr_=.25;}else if(s_==10){refl_=.55;rr_=.5;}
        float st=vn(vec2((abs(vON.x)>abs(vON.z)?vO.z:vO.x)*2.6,(vO.y+vUp)*.13));c_*=mix(1.,.86+.2*st,step(abs(vON.y),.5));}
      else if(s_==200){rg_=.22;refl_=1.;rr_=.05;rt_=mix(vec3(1.),c_,.25);nO_+=.012*(vVX*sin(vO.z*7.)+vVY*cos(vO.x*9.));}
      else if(s_==201){c_*=mix(vec3(1.),surfT(15,.34,.55,1.),.8);}else{rg_=.5;refl_=.35;rr_=.35;}}
    else if(m_==6){c_*=vB.rgb;if(s_<16)c_*=roofT(.9);}
    else if(m_==7){c_*=roofT(.9);refl_=.35;rr_=.4;}
    else if(m_==3){float fl=1.;glow_=c_*(.35+2.1*uNight*uNight+.45*uNight+.5*uStorm)*fl;c_*=.75;rg_=.4;}
    else if(m_==4){refl_=1.;rr_=.08;rg_=.25;rt_=mix(vec3(1.),c_*1.6+.12,.6);if(s_==200)c_*=.35;}
    else if(m_>=100){float r=fract((float(m_)-100.)/156.*3.71+vA.a*7.13);float wr=step(5.,vA.a);float on=smoothstep(r-.02,r+.02,uNight*.82+uStorm*.35+(m_>=230?1.1:.0))*(1.-wr);vec3 warm=mix(vec3(1.,.62,.28),vec3(.78,.9,1.),step(.74,fract(r*13.7)));
      float cu;vec3 rm=room(r+vA.a,on,cu);float fz=1.-smoothstep(60.,220.,-vViewPosition.z);rm=mix(vec3(.10,.13,.15)+.22*on,rm,fz);glow_=rm*warm*on*(.42+1.45*uNight)+rm*(uHor*.16+uSunCol*.05)*(1.-uNight*.8)*(1.-.9*wr)+wr*step(vA.a,18.)*step(.86,fract(r*9.3))*vec3(2.2,.55,.08)*(.6+.4*sin(uTime*7.+r*40.))*smoothstep(1.2,.0,fract(vO.y/3.3)*3.3);c_=vec3(.012,.018,.02)+cu*.05;rg_=.12;refl_=1.;rr_=.02;rt_=vec3(.93,1.,1.02);}
    else if(m_==0){float mxc=max(c_.r,max(c_.g,c_.b)),mnc=min(c_.r,min(c_.g,c_.b)),sat=(mxc-mnc)/(mxc+.001);
      if(s_<16){c_*=mix(vec3(1.),surfT(5,2.6,.6,.8),.7*near_+.1);}
      else if(s_==201)rg_=.62;
      else if(s_==204){c_*=surfT(14,1.3,1.1,1.);}
      else if(s_==200){rg_=.6;refl_=.25;rr_=.3;}
      else if(c_.r>c_.b*1.9&&c_.r>c_.g*1.25&&c_.g>c_.b*1.12&&mxc<.62){c_*=mix(vec3(1.),surfT(11,1.1,.9,1.),.85);}
      else if(sat<.30&&s_==205){c_*=surfT(mxc>.62?4:13,mxc>.62?3.:2.2,.9,1.);}
      else if(sat<.25&&mxc>.10){c_*=mix(vec3(1.),surfT(5,1.6,.5,.7),.6);}
      else{rg_=.42;refl_=.30;rr_=.3;}}
    if(uWet>.3&&vON.y>.5){float w=(uWet-.3)*1.4;c_*=1.-.35*w;rg_=mix(rg_,.15,w);refl_=max(refl_,.6*w);rr_=mix(rr_,.1,w);}
    if(s_<16||s_>=202||s_==200)glow_+=c_*lightMap(vWP.xz)*exp(-max(vWP.y,0.)*.17)*(uNight*uNight+.35*uStorm)*1.5*(.55+.45*max(vON.y,0.));
    {vec4 hm=harm(vWP.xz);float hy=exp(-max(vWP.y,0.)*.055);float so=hm.r*hy*smoothstep(-.15,.55,hm.r*hy+vn(vWP.xz*.9+vWP.y*.7)*.7-.25);c_*=1.-.86*so;glow_*=1.-.7*so;refl_*=1.-.8*so;rg_=mix(rg_,.95,so);if(vON.y>.6)c_=mix(c_,vec3(.33,.31,.29),hm.g*.55*hy);glow_+=(c_*.7+.05)*vec3(1.6,.52,.12)*hm.a*exp(-max(vWP.y,0.)*.10)*(.75+.25*sin(uTime*9.+vWP.x*.3+vWP.z*.2));}
    if(vA.a>5.&&vA.a<18.){float ch=vn(vO.xz*.7+vO.y*.9+vA.a);c_*=mix(.30,.78,ch);refl_*=.35;if(m_!=3&&m_<100)glow_*=.15;}/* burnt out */
    diffuseColor.rgb=c_;`,
  fOut:`if(refl_>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vWP-uCam),rd=reflect(vd,wn);float fr=mix(.045,1.,pow(1.-clamp(-dot(vd,wn),0.,1.),5.)*(1.-rr_*.8));if(m_==4)fr=max(fr,.42);if(m_>=100)fr=max(fr,.13);if(s_==200&&m_==1)fr=max(fr,.10);
      vec3 ev=envCol(rd,rr_);ev=(ev.x>=0.&&ev.x<6.&&ev.y<6.&&ev.z<6.)?ev:vec3(.4);outgoingLight=mix(outgoingLight,outgoingLight*(1.-fr*refl_),1.)+ev*rt_*refl_*fr*mix(ao_,1.,.35)+uSunCol*refl_*pow(max(dot(rd,uSunDir),0.),mix(900.,24.,rr_))*mix(9.,.35,sqrt(rr_))*(1.-uNight*.6)*(1.-uStorm)*SUNMASK*step(.5,ao_);}`,
};
export const worldMat=patch(new THREE.MeshStandardMaterial({roughness:.86}),{key:'world',...sMat});
export function leafTexture(kind){ // small clusters of petals or leaves on a transparent card
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let s=kind==='cherry'?5:kind==='pine'?9:3;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  const n=kind==='cherry'?46:kind==='pine'?90:52; for(let i=0;i<n;i++){const a=R()*6.283,r=Math.sqrt(R())*98,X=128+Math.cos(a)*r,Y=128+Math.sin(a)*r,l=.55+.45*(i/n)*(.8+.2*R());x.save();x.translate(X,Y);x.rotate(R()*6.28);
    if(kind==='cherry'){for(let k=0;k<5;k++){x.rotate(1.2566);const t=R();x.fillStyle=`rgb(${255*l|0},${(226+20*t)*l|0},${(234+14*t)*l|0})`;x.beginPath();x.ellipse(0,-11,7.5,11.5,0,0,7);x.fill();}x.fillStyle=`rgb(${236*l|0},${120*l|0},${150*l|0})`;x.beginPath();x.arc(0,0,4,0,7);x.fill();}
    else if(kind==='pine'){x.strokeStyle=`rgb(${210*l|0},${235*l|0},${190*l|0})`;x.lineWidth=4;for(let k=0;k<7;k++){x.rotate(.9);x.beginPath();x.moveTo(0,0);x.lineTo(0,-26);x.stroke();}}
    else{x.fillStyle=`rgb(${225*l|0},${250*l|0},${190*l|0})`;x.beginPath();x.ellipse(0,0,8.5,19,0,0,7);x.fill();}x.restore();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;return t;}
export const leafMats={};
function leafMat(kind){return leafMats[kind]||(leafMats[kind]=patch(new THREE.MeshStandardMaterial({map:leafTexture(kind),alphaTest:.42,side:THREE.DoubleSide,roughness:1}),{key:'leaf',
  vHead:`attribute vec4 col;attribute vec4 iA;varying vec4 vC;varying vec4 vA;uniform float uTime;`,
  vBody:`vC=col;vA=iA;{vec3 w=instanceMatrix[3].xyz;transformed+=vec3(sin(uTime*1.3+w.x+position.y*1.5),sin(uTime*2.1+position.x*3.+w.z)*.5,cos(uTime*1.1+w.z+position.y))*.045*(.4+col.r);}`,
  fHead:`varying vec4 vC;varying vec4 vA;`, fColor:`diffuseColor.rgb*=vA.rgb*(.86+.28*vC.r);ao_=mix(.35,1.,vC.g);`,
  fLight:`{vec3 V=normalize(vViewPosition);vec3 sv=(viewMatrix*vec4(uSunDir,0.)).xyz;reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*(.10+.55*pow(max(dot(-V,sv),0.),3.))*ao_*vC.g;}`}));}
export async function loadModels(url){const d=typeof url==='string'?await(await fetch(url)).json():url;for(const k in d.m){G[k]=geo(d.m[k]);META[k]=d.m[k].meta;}
  for(const k in d.leaves){const g=geo(d.leaves[k]);g.setAttribute('uv',new THREE.BufferAttribute(unb64(d.leaves[k].uv,Uint8Array),2,true));LEAF[k]=g;LEAF[k+'~']=thin(g);}}
// far trees: one card in four, each drawn larger, so the crown keeps its size
function thin(g){const p=g.attributes.position,q=p.array.slice(),I=[],ix=g.index.array;for(let i=0;i+5<ix.length;i+=24){const t=[...ix.slice(i,i+6)],u=[...new Set(t)];let c=[0,0,0];for(const j of u)for(let k=0;k<3;k++)c[k]+=q[j*3+k]/u.length;for(const j of u)for(let k=0;k<3;k++)q[j*3+k]=c[k]+(q[j*3+k]-c[k])*1.85;I.push(...t);}
  const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setAttribute('position',new THREE.BufferAttribute(q,3));o.setIndex(I);return o;}
// A growable bag of instances sharing one mesh.
export class Bag{
  constructor(name,scene,{leaf=false,shadow=true,cap=64,receive=true}={}){this.name=name;this.kd=KIND(name);this.leaf=leaf;this.scene=scene;this.n=0;this.shadow=shadow;this.receive=receive;this._make(cap);}
  _make(cap){const old=this.mesh,g=new THREE.BufferGeometry(),src=this.leaf?LEAF[this.name]:G[this.name];if(!src)throw Error('no model '+this.name);for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(src.index);
    this.a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.b=new THREE.InstancedBufferAttribute(new Uint8Array(cap*4),4,true);this.a.setUsage(THREE.DynamicDrawUsage);this.b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);if(!this.leaf)g.setAttribute('iB',this.b);
    const kind=this.name.startsWith('cherry')?'cherry':this.name.startsWith('pine')?'pine':'leaf';const m=this.mesh=new THREE.InstancedMesh(g,this.leaf?leafMat(kind):worldMat,cap);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=this.shadow;m.receiveShadow=this.receive;m.count=0;this.cap=cap;
    m.onBeforeShadow=(r,o,c,sc)=>{o.count=sc.userData.near?Math.min(this.n,this.n0??this.n):this.far0?0:Math.min(this.n,this.n1??this.n);};m.onAfterShadow=()=>{m.count=this.n;};
    if(old){m.instanceMatrix.array.set(old.instanceMatrix.array);this.a.array.set(this._a);this.b.array.set(this._b);this.scene.remove(old);old.dispose();}this._a=this.a.array;this._b=this.b.array;this.M=m.instanceMatrix.array;this.scene.add(m);}
  // n0: how many of the instances cast into the sharp shadow map round the dog, n1: into the wide one
  begin(){this.n=0;this.n0=this.n1=undefined;}
  put(m,c,r=0,c2,sf){ // m: Matrix4 elements, c/c2: linear [r,g,b]
    if(this.n>=this.cap)this._make(this.cap*2);const i=this.n++;this.M.set(m,i*16);const a=this._a,j=i*4;a[j]=c?c[0]:1;a[j+1]=c?c[1]:1;a[j+2]=c?c[2]:1;a[j+3]=r;if(!this.leaf){const b=this._b;b[j]=c2?c2[0]*255:255;b[j+1]=c2?c2[1]*255:255;b[j+2]=c2?c2[2]*255:255;b[j+3]=sf??this.kd;}return i;}
  end(){const m=this.mesh;m.count=this.n;m.visible=this.n>0;if(!this.n)return;for(const [t,k] of [[m.instanceMatrix,16],[this.a,4],[this.b,4]]){t.clearUpdateRanges();t.addUpdateRange(0,this.n*k);t.needsUpdate=true;}}
}
const _c=new THREE.Color(); export const rgb=h=>{_c.set(h);return[_c.r,_c.g,_c.b];};
