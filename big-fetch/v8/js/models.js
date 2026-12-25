// Every model from Blender, drawn through one material and instanced.
import * as THREE from 'three';
import { U, patch, geo, unb64 } from './gfx.js';
export const G={}, META={}, LEAF={};
const sMat = {
  vHead:`attribute vec4 col;attribute float mid;attribute vec4 iA;attribute vec4 iB;varying vec4 vC;varying float vM;varying vec4 vA;varying vec3 vB;uniform float uTime;`,
  vBody:`vC=col;vM=mid;vA=iA;vB=iB.rgb;if(mid>4.5&&mid<5.5){vec3 w=(instanceMatrix*vec4(position,1.)).xyz;transformed.xz+=sin(uTime*1.7+w.xz*.6)*.025*position.y;}`,
  fHead:`varying vec4 vC;varying float vM;varying vec4 vA;varying vec3 vB;vec3 lin3(vec3 c){return pow(c,vec3(2.2));}uniform float uTime;`,
  fColor:`vec3 c_=lin3(vC.rgb);int m_=int(vM+.5);ao_=vC.a;float refl_=0.;
    if(m_==1)c_*=vA.rgb;else if(m_==6)c_*=vB;else if(m_==3){float fl=1.;glow_=c_*(.35+1.9*uNight*uNight+.35*uNight)*fl;c_*=.75;}
    else if(m_==4){refl_=.35;}
    else if(m_>=100){float r=fract((float(m_)-100.)/156.*3.71+vA.a*7.13);float on=smoothstep(r-.02,r+.02,uNight*.80+(m_>=230?1.1:.0));vec3 warm=mix(vec3(1.,.62,.26),vec3(.75,.9,1.),step(.78,fract(r*13.7)));
      glow_=warm*on*(.25+1.05*uNight)*(.65+.35*fract(r*31.));c_*=mix(.42,.8,on);refl_=.75*(1.-on*.6);}
    diffuseColor.rgb=c_;`,
  fOut:`if(refl_>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vWP-uCam),rd=reflect(vd,wn);float fr=.22+.78*pow(1.-clamp(-dot(vd,wn),0.,1.),4.);rd.y=abs(rd.y);
      outgoingLight+=skyCol(rd)*refl_*fr*ao_*.8+uSunCol*refl_*pow(max(dot(rd,uSunDir),0.),90.)*4.*(1.-uNight*.7);}`,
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
  for(const k in d.leaves){const g=geo(d.leaves[k]);g.setAttribute('uv',new THREE.BufferAttribute(unb64(d.leaves[k].uv,Uint8Array),2,true));LEAF[k]=g;}}
// A growable bag of instances sharing one mesh.
export class Bag{
  constructor(name,scene,{leaf=false,shadow=true,cap=64,receive=true}={}){this.name=name;this.leaf=leaf;this.scene=scene;this.n=0;this.shadow=shadow;this.receive=receive;this._make(cap);}
  _make(cap){const old=this.mesh,g=new THREE.BufferGeometry(),src=this.leaf?LEAF[this.name]:G[this.name];if(!src)throw Error('no model '+this.name);for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(src.index);
    this.a=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.b=new THREE.InstancedBufferAttribute(new Uint8Array(cap*4),4,true);this.a.setUsage(THREE.DynamicDrawUsage);this.b.setUsage(THREE.DynamicDrawUsage);g.setAttribute('iA',this.a);if(!this.leaf)g.setAttribute('iB',this.b);
    const kind=this.name.startsWith('cherry')?'cherry':this.name.startsWith('pine')?'pine':'leaf';const m=this.mesh=new THREE.InstancedMesh(g,this.leaf?leafMat(kind):worldMat,cap);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.castShadow=this.shadow;m.receiveShadow=this.receive;m.count=0;this.cap=cap;
    if(old){m.instanceMatrix.array.set(old.instanceMatrix.array);this.a.array.set(this._a);this.b.array.set(this._b);this.scene.remove(old);old.dispose();}this._a=this.a.array;this._b=this.b.array;this.M=m.instanceMatrix.array;this.scene.add(m);}
  begin(){this.n=0;}
  put(m,c,r=0,c2){ // m: Matrix4 elements, c/c2: linear [r,g,b]
    if(this.n>=this.cap)this._make(this.cap*2);const i=this.n++;this.M.set(m,i*16);const a=this._a,j=i*4;a[j]=c?c[0]:1;a[j+1]=c?c[1]:1;a[j+2]=c?c[2]:1;a[j+3]=r;if(!this.leaf){const b=this._b;b[j]=c2?c2[0]*255:255;b[j+1]=c2?c2[1]*255:255;b[j+2]=c2?c2[2]*255:255;}return i;}
  end(){const m=this.mesh;m.count=this.n;m.visible=this.n>0;if(!this.n)return;for(const [t,k] of [[m.instanceMatrix,16],[this.a,4],[this.b,4]]){t.clearUpdateRanges();t.addUpdateRange(0,this.n*k);t.needsUpdate=true;}}
}
const _c=new THREE.Color(); export const rgb=h=>{_c.set(h);return[_c.r,_c.g,_c.b];};
