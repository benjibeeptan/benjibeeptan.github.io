// Dust, fire, sparks, petals and small rubble.
import * as THREE from 'three';
import { U, patch } from './gfx.js';
import { Bag } from './models.js';
export class FX{
  constructor(scene,cap=700){this.cap=cap;this.p=[];this.scene=scene;const g=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1,1));
    this.A=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.B=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);this.C=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);g.setAttribute('a',this.A);g.setAttribute('b',this.B);g.setAttribute('c',this.C);g.instanceCount=0;this.g=g;
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U},vertexShader:`attribute vec4 a,b,c;varying vec4 vB,vC;varying vec2 q;varying float vR;varying vec3 vW;void main(){vB=b;vC=c;q=uv*2.-1.;vR=c.y;vec4 p=viewMatrix*vec4(a.xyz,1.);float s=sin(c.y),k=cos(c.y);vec2 o=position.xy*a.w;o=vec2(o.x*k-o.y*s,o.x*s+o.y*k);if(c.x>2.5)o.x*=.55;p.xy+=o;vW=a.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader:`varying vec4 vB,vC;varying vec2 q;varying float vR;varying vec3 vW;uniform vec3 uSunCol,uSunDir,uHor,uZen;uniform float uNight;
       float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
       void main(){float r=length(q);float k=vC.x;if(k<.5){float d=n(q*2.2+vR*9.)*.6+n(q*5.+vR*3.)*.4;float a=smoothstep(1.,.25,r+(d-.5)*.9)*vB.a;if(a<.01)discard;float c=cos(vR),s=sin(vR);vec2 u=vec2(q.x*c-q.y*s,q.x*s+q.y*c);float l=.62+.38*u.y+(d-.5)*.5;vec3 col=vB.rgb*(uHor*.55+uZen*.2+uSunCol*.55*l*mix(1.,.5,uNight));gl_FragColor=vec4(col,a);}
        else if(k<1.5){float d=n(q*2.5+vR*7.+vC.z)*.7+n(q*6.)*.3;float a=smoothstep(1.,.1,r+(d-.5)*1.1);if(a*vB.a<.01)discard;vec3 c=mix(vec3(1.4,.16,.02),vec3(3.4,2.1,.6),smoothstep(.25,.85,a*vB.a+d*.2));gl_FragColor=vec4(c,a*vB.a);}
        else if(k<2.5){float a=exp(-r*r*5.)*vB.a;gl_FragColor=vec4(vB.rgb*3.,a);}
        else if(k<3.5){float a=step(r,.95)*vB.a;if(a<.05)discard;gl_FragColor=vec4(vB.rgb*(uHor*.6+uSunCol*.35),a);}
        else{float a=smoothstep(.78,.9,r)*smoothstep(1.,.93,r)*vB.a;gl_FragColor=vec4(vB.rgb*(uHor+uSunCol*.4),a);}}`});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=20;scene.add(this.mesh);
    this.rock=[];this.rub=[];this.rn=0;this.ease=0;const mk=()=>['chunk1','chunk2','chunk3','chunk4','cw1','cw2','cw3','cw4','cw5'].map(n=>new Bag(n,scene,{cap:512}));this.bags=mk();
    // rubble that has come to rest is only sent to the graphics chip again when some is added
    this.still=mk();}
  add(k,x,y,z,s,o={}){if(this.p.length>=this.cap)this.p.shift();this.p.push({k,x,y,z,s,vx:o.vx||0,vy:o.vy||0,vz:o.vz||0,g:o.g||0,dr:o.dr??1,gr:o.gr||0,t:0,l:o.l||1,c:o.c||[.8,.74,.66],a:o.a??.6,r:Math.random()*6.28,w:o.w||0});}
  dust(x,y,z,s,n=4,c,sp=1){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=s*(.3+Math.random()*.7)*sp;this.add(0,x+Math.cos(a)*s*.3,y+s*.2*Math.random(),z+Math.sin(a)*s*.3,s*(.6+Math.random()*.5),{vx:Math.cos(a)*v,vz:Math.sin(a)*v,vy:s*.35*Math.random()*sp,dr:2,gr:s*.8,l:(.9+Math.random()*.8)*(1+Math.sqrt(s)*.12),c,a:.55,w:(Math.random()-.5)*.6});}}
  // earth thrown up when something is torn out of it
  soil(x,y,z,s,vx=0,vz=0,n=1){this.rocks(x,y+.1,z,s*.34,7*n|0,vx*.35,s*1.1,vz*.35,[.115,.062,.031],.8,0);this.dust(x,y,z,s*.55,4,[.50,.36,.24],1.2);for(let i=0;i<16*n;i++){const a=Math.random()*6.28,v=s*(.5+Math.random()*1.5);this.add(3,x+Math.cos(a)*s*.3,y+.1,z+Math.sin(a)*s*.3,s*(.03+Math.random()*.06),{vx:Math.cos(a)*v+vx*.3,vy:s*(1+Math.random()*2.2),vz:Math.sin(a)*v+vz*.3,g:s*3+4,dr:.5,l:.7+Math.random()*.7,c:Math.random()<.6?[.27,.17,.10]:[.40,.27,.16],a:1,w:(Math.random()-.5)*12});}}
  boom(x,y,z,s){for(let i=0;i<9;i++){const a=Math.random()*6.28,b=Math.random()*2-1,v=s*2.2*Math.random();this.add(1,x,y,z,s*(.6+Math.random()*.6),{vx:Math.cos(a)*v,vy:b*v+s,vz:Math.sin(a)*v,dr:4,gr:s*1.6,l:.45+Math.random()*.35,a:1,w:1});}
    for(let i=0;i<5;i++)this.add(0,x,y,z,s,{vx:(Math.random()-.5)*s*2,vy:s*(1+Math.random()),vz:(Math.random()-.5)*s*2,dr:2,gr:s*1.3,l:1.6,c:[.32,.30,.32],a:.6});this.sparks(x,y,z,s*3,10);this.add(2,x,y,z,s*4,{l:.18,c:[1,.75,.4],a:.9});}
  sparks(x,y,z,v,n=8,c=[1,.7,.25]){for(let i=0;i<n;i++){const a=Math.random()*6.28,b=Math.random()*1.2-.2;this.add(2,x,y,z,v*.07,{vx:Math.cos(a)*v*(.5+Math.random()),vy:b*v,vz:Math.sin(a)*v*(.5+Math.random()),g:v*1.6,dr:.8,l:.4+Math.random()*.4,c,a:1});}}
  ring(x,y,z,s,c=[1,.95,.85]){this.add(4,x,y,z,s*.4,{gr:s*3.4,dr:0,l:.4,c,a:.7});}
  rocks(x,y,z,s,n,vx,vy,vz,col,r=.5,kd,B){for(let i=0;i<n;i++){if(this.rock.length>560)this.rock.shift();const q=()=>(Math.random()-.5);const k=s*(.25+Math.random()*Math.random()*.9);this.rock.push({x:x+q()*s*2*r*2,y:Math.max(.1,y+q()*s*2),z:z+q()*s*2*r*2,vx:vx+q()*s*3.2,vy:vy+Math.random()*s*2.2,vz:vz+q()*s*3.2,s:k,rx:Math.random()*6,ry:Math.random()*6,wx:q()*9,wy:q()*9,t:0,l:3+Math.random()*3,sf:B?B.sf:undefined,rc:B&&B.rc,k:kd!=null?kd:B?(k>s*.62?4+(Math.random()*4|0):Math.random()<.45?8:Math.random()<.8?0:5):Math.random()<.42?0:Math.random()<.5?1:Math.random()<.5?2:3,c:col,b:0});}}
  rubble(M,k,c,rc,sf){if(this.rub.length>850)this.rub.splice(0,40);this.rub.push([M.clone().elements,k,c,rc,sf]);this.rd_=1;}
  update(dt,g,grav,groundY){const P=this.p,A=this.A.array,B=this.B.array,C=this.C.array;let n=0;
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.l){P[i]=P[P.length-1];P.pop();continue;}const d=Math.exp(-p.dr*dt);p.vx*=d;p.vy=p.vy*d-p.g*dt;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.s+=p.gr*dt*(1-p.t/p.l);p.r+=p.w*dt;}
    const cp=U.uCam.value;P.sort((a,b)=>((b.x-cp.x)**2+(b.z-cp.z)**2)-((a.x-cp.x)**2+(a.z-cp.z)**2));
    // when the picture falls behind, the far half of the dust goes first
    const skip=P.length*this.ease*.5|0;for(let i=skip;i<P.length;i++){const p=P[i],j=n++*4,f=p.t/p.l;A[j]=p.x;A[j+1]=p.y;A[j+2]=p.z;A[j+3]=p.s;B[j]=p.c[0];B[j+1]=p.c[1];B[j+2]=p.c[2];B[j+3]=p.a*Math.min(1,p.t*14)*(1-f*f);C[j]=p.k;C[j+1]=p.r;C[j+2]=p.t*3;}
    this.g.instanceCount=n;this.mesh.visible=n>0;for(const t of[this.A,this.B,this.C]){t.clearUpdateRanges();t.addUpdateRange(0,n*4);t.needsUpdate=true;}
    for(const b of this.bags)b.begin();const R=this.rock;
    for(let i=R.length-1;i>=0;i--){const r=R[i];r.t+=dt;if(r.b<4){r.vy-=grav*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.rx+=r.wx*dt;r.ry+=r.wy*dt;const f=r.s*.35;if(r.y<f&&groundY(r.x,r.z)>-1){r.y=f;r.vy*=-.32;r.vx*=.6;r.vz*=.6;r.wx*=.6;r.wy*=.6;r.b++;}else if(r.y<-3){R[i]=R[R.length-1];R.pop();continue;}}
      if(r.t>r.l+1){if(r.s>1.2&&r.b>=3){_e.set(r.rx,r.ry,0);_m.makeRotationFromEuler(_e).scale(_v.setScalar(r.s)).setPosition(r.x,r.y*.6,r.z);this.rubble(_m,r.k,r.c,r.rc,r.sf);}R[i]=R[R.length-1];R.pop();continue;}
      const s=r.s>1.2?r.s:r.s*Math.min(1,(r.l+1-r.t)*2);_e.set(r.rx,r.ry,0);_m.makeRotationFromEuler(_e).scale(_v.setScalar(Math.max(.001,s))).setPosition(r.x,r.y,r.z);this.bags[r.k].put(_m.elements,r.c,r.k>3?20+r.l:0,r.rc,r.sf);}
    for(const b of this.bags)b.end();if(this.rd_&&--this.rn<0){this.rd_=0;this.rn=8;for(const b of this.still)b.begin();for(const r of this.rub)this.still[r[1]].put(r[0],r[2],r[1]>3?20.5:0,r[3],r[4]);for(const b of this.still)b.end();}}
}
const _m=new THREE.Matrix4(),_e=new THREE.Euler(),_v=new THREE.Vector3();
