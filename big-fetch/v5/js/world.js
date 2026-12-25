// Mini Tokyo: ground, water, buildings, street things, and what is near enough to draw.
import * as THREE from 'three';
import { U, patch, NOISE } from './gfx.js';
import { Bag, G, META, LEAF, worldMat, rgb } from './models.js';
export const FAM={P:[8,10],M:[14,12],T:[24,24],H:[9,8]};
const hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};
const LC={cherry1:rgb('#ffa9c6'),cherry2:rgb('#ffc4d8'),tree1:rgb('#6fa544'),tree2:rgb('#93b84c'),pine1:rgb('#3f7a48')};
const CELL=40;
export class World{
  constructor(scene,L,tex,q){
    this.scene=scene;this.L=L;this.q=q;this.HW=L.HW;this.cols=L.cols.map(rgb);this.bags={};this.leaf={};this.dirty=true;this.cells=new Map();this.items=[];this.nearR=q.near;
    this._maps(tex);this._ground(tex);this._water(tex);this._build();
  }
  bag(n,o){return this.bags[n]||(this.bags[n]=new Bag(n,this.scene,o));}
  _maps(t){const c=document.createElement('canvas'),i=t.m1.image;c.width=i.width;c.height=i.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);this.sd=x.getImageData(0,0,c.width,c.height).data;x.drawImage(t.m2.image,0,0);this.sd2=x.getImageData(0,0,c.width,c.height).data;this.sn=c.width;}
  at(x,z,ch,d=this.sd){const n=this.sn,i=Math.min(n-1,Math.max(0,((x+this.HW)/(2*this.HW)*n)|0)),j=Math.min(n-1,Math.max(0,((z+this.HW)/(2*this.HW)*n)|0));return(d[(j*n+i)*4+ch]/255-.5)*20;}
  road(x,z){return this.at(x,z,0);} grass(x,z){return this.at(x,z,1);} water(x,z){return this.at(x,z,2);} path(x,z){return this.at(x,z,0,this.sd2);}
  _ground(t){
    const u={m1:{value:t.m1},m2:{value:t.m2},hw:{value:this.HW}};
    const mat=patch(new THREE.MeshStandardMaterial({roughness:.95}),{key:'ground',uniforms:u,fHead:`uniform sampler2D m1,m2;uniform float hw;uniform float uTime;
      float ln(vec2 p,float s,float w){vec2 g=abs(fract(p/s)-.5)*s,f=fwidth(p)+1e-4;vec2 k=smoothstep(s*.5-w-f,s*.5-w+f*.2,g);float fade=1.-smoothstep(s*.12,s*.5,max(f.x,f.y));return max(k.x,k.y)*fade;}`,
      fColor:`{vec2 p=vWP.xz;vec2 uvm=(p+hw)/(2.*hw);vec3 a=(texture2D(m1,uvm).rgb-.5)*20.;vec3 b=texture2D(m2,uvm).rgb;float pa=(b.r-.5)*20.;
        float far_=smoothstep(hw-20.,hw+30.,max(abs(p.x),abs(p.y)));
        float fw=max(fwidth(p.x),fwidth(p.y));float n1=vn(p*.13),n2=fbm(p*.9),n3=vn(p*9.)*(1.-smoothstep(.05,.25,fw)),n4=vn(p*47.)*(1.-smoothstep(.01,.05,fw));float e=max(.04,fw*.8);
        // paving
        vec3 pav=mix(vec3(.50,.465,.42),vec3(.60,.56,.50),n1);pav*=.92+.10*n2+.06*n4;pav*=1.-.20*ln(p,1.2,.025)-.0*b.b;pav=mix(pav,pav*vec3(1.04,.93,.86),b.b*step(.5,h21(floor(p/1.2))));
        // grass
        vec3 gr=mix(vec3(.175,.31,.065),vec3(.33,.45,.12),fbm(p*.11+3.));gr*=.78+.32*n2+.30*(n3-.4)+.35*(n4-.4);
        float pet=smoothstep(.80,.86,h21(floor(p*7.)))*smoothstep(.42,.7,fbm(p*.06+8.));vec2 pf=fract(p*7.)-.5;gr=mix(gr,vec3(.95,.55,.68),pet*smoothstep(.40,.22,length(pf*vec2(1.,1.6)))*(1.-smoothstep(.10,.5,fw)));gr=mix(gr,vec3(.80,.44,.54),.20*smoothstep(.5,.8,fbm(p*.06+8.))*smoothstep(.1,.5,fw));
        // gravel path
        vec3 gv=mix(vec3(.62,.50,.35),vec3(.72,.60,.44),n1)*(.86+.18*n2+.2*n4);
        // asphalt
        vec3 as=vec3(.105,.108,.122)*(.86+.22*n2+.35*(n4-.3)+.12*n1);as*=1.-.12*smoothstep(.3,.0,abs(a.r+1.2));
        vec3 c=pav;float g=smoothstep(e,-e,a.g);c=mix(c,gr,g);float ed=smoothstep(.16+e,.16,abs(pa))*step(-.5,-a.g);c=mix(c,gv,smoothstep(e,-e,pa));c=mix(c,vec3(.52,.49,.45),ed*.6*(1.-smoothstep(.1,.6,fw)));
        c=mix(c,as,smoothstep(e,-e,a.r));float kb=smoothstep(.0,.02+e,a.r)*smoothstep(.26+e,.24,a.r);c=mix(c,vec3(.66,.64,.60),kb*(1.-smoothstep(.12,.5,fw)));
        float wk=smoothstep(.9,.6,a.b);c=mix(c,vec3(.58,.56,.52),wk);
        {vec3 o_=mix(mix(gr,vec3(.20,.33,.12),.5),vec3(.44,.42,.38),smoothstep(.38,.5,fbm(p*.006+2.)));o_=mix(o_,vec3(.17,.17,.19),ln(p,46.,4.5));c=mix(c,o_,far_);}
        ao_=mix(.45,1.,b.g)*mix(1.,.86,smoothstep(.9,.0,a.r)*step(0.,a.r));if(a.b<0.&&far_<.5)discard;if(p.y>hw-14.+0.*p.x&&p.x>40.)discard;diffuseColor.rgb=c;}`});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),mat);m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);this.ground=m;
    // road paint
    const pm=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),patch(new THREE.MeshStandardMaterial({color:'#e9e6dc',roughness:.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,transparent:true}),{key:'paint',fColor:`{float w=fbm(vWP.xz*2.3);diffuseColor.a=.62+.4*w-.0;}`}),this.L.paint.length);const M=new THREE.Matrix4(),S=new THREE.Matrix4();
    this.L.paint.forEach(([x,z,a,w,l],i)=>pm.setMatrixAt(i,M.makeRotationY(a).setPosition(x,.012,z).multiply(S.makeScale(w,1,l))));pm.receiveShadow=true;pm.frustumCulled=false;pm.renderOrder=1;this.scene.add(pm);this.paint=pm;
    // quay walls and bridge decks
    const V=[],N=[],I=[];const wall=(a,b,y0,y1)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,k=V.length/3;V.push(a[0],y1,a[1],b[0],y1,b[1],b[0],y0,b[1],a[0],y0,a[1]);for(let i=0;i<4;i++)N.push(-dz/l,0,dx/l);I.push(k,k+1,k+2,k,k+2,k+3);};
    for(const q of this.L.quay)for(let i=0;i<q.length-1;i++)wall(q[i],q[i+1],-3.2,.02);
    for(const [x0,z0,x1,z1,w] of this.L.bridges){const l=Math.hypot(x1-x0,z1-z0),nx=-(z1-z0)/l*w,nz=(x1-x0)/l*w;for(const s of[1,-1]){wall([x0+nx*s,z0+nz*s],[x1+nx*s,z1+nz*s],-1.1,.95);wall([x0+nx*(s*.955),z0+nz*(s*.955)],[x1+nx*s*.955,z1+nz*s*.955],0,.95);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);
    const w=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({color:'#b5ad9d',roughness:.95,side:THREE.DoubleSide}),{key:'quay',fColor:`{float k=fract(vWP.y*1.6);diffuseColor.rgb*=.75+.25*smoothstep(.0,.08,k);diffuseColor.rgb*=mix(.55,1.,smoothstep(-2.,-.9,vWP.y));}`}));w.receiveShadow=true;this.scene.add(w);
  }
  _water(t){
    const mat=patch(new THREE.MeshStandardMaterial({roughness:.35}),{key:'water',uniforms:{m1:{value:t.m1},hw:{value:this.HW}},fHead:`uniform sampler2D m1;uniform float hw,uTime;`,
      fColor:`vec2 wp=vWP.xz;float wsd=(texture2D(m1,(wp+hw)/(2.*hw)).b-.5)*20.;if(max(abs(wp.x),abs(wp.y))>hw)wsd=-10.;float wd=length(vWP-uCam);float wl=1./(1.+wd*.012);
       vec2 wg=vec2(0.);for(int i=0;i<3;i++){float s=.35*pow(2.3,float(i));vec2 q=wp*s+uTime*vec2(.35,.2)*(1.+float(i)*.4)*(i==1?-1.:1.);float e_=.15;float h0=vn(q);wg+=vec2(vn(q+vec2(e_,0.))-h0,vn(q+vec2(0.,e_))-h0)/e_*.5/(1.+float(i)*.4)*(i==2?wl:1.);}
       vec3 wn=normalize(vec3(-wg.x*.17,1.,-wg.y*.17));vec3 wv=normalize(vWP-uCam),wr=reflect(wv,wn);wr.y=abs(wr.y);float wf=.03+.97*pow(1.-clamp(-dot(wv,wn),0.,1.),5.);
       vec3 wc=mix(vec3(.03,.20,.24),vec3(.02,.085,.17),smoothstep(-1.,-9.,wsd))*(.35+.65*length(uSunCol)*.6)*mix(1.,.35,uNight);float fo=smoothstep(-1.5,-.1,wsd+.5*sin(uTime*1.2+wp.x*.7+wp.y*.5)+.5*vn(wp*2.+uTime*.4));
       diffuseColor.rgb=vec3(fo*.55);glow_=mix(wc,skyCol(wr),wf)*(1.-fo*.5)+uSunCol*(smoothstep(.9975,.9995,dot(wr,uSunDir))*7.+pow(max(dot(wr,uSunDir),0.),70.)*.55);`});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),mat);m.position.y=-1.5;m.receiveShadow=true;m.frustumCulled=false;this.scene.add(m);
  }
  _build(){
    const L=this.L;this.b=L.b.map((r,i)=>{const [t,g,rf,n,c,rc,x,z,a,com]=r,f=t[0],mod=t,mh=META[t].size[1],gh=g?META[g].size[1]:mh;const o={i,f,t,g,rf,x,z,a,ca:Math.cos(a),sa:Math.sin(a),w:f==='H'?META[t].size[0]:FAM[f][0],d:f==='H'?META[t].size[2]:FAM[f][1],mh,gh,n:f==='H'?1:n,top:f==='H'?1:n,rr:hash(i,3),col:this.cols[c],rc:this.cols[rc],com,signs:[]};o.h=f==='H'?mh:gh+(n-1)*mh;o.r=Math.hypot(o.w,o.d)/2;
      if(com&&f!=='H'&&f!=='T'){const k=1+((hash(i,5)*com)|0);let y=gh+.2;for(let s=0;s<k&&y<o.h-3;s++){const sh=Math.min(6.5,3.6+hash(i,s+9)*3.4);o.signs.push([s%2?-1:1,y,sh,(hash(i,s+20)*16)|0]);y+=s%2?sh+.6:.4;}}
      if((rf==='RP3'||rf==='RM3')&&com)o.ad=(hash(i,31)*12)|0;return o;});
    this.bcell=new Map();for(const b of this.b)this._in(this.bcell,b.x,b.z,b);
    for(const k in L.p)for(const [x,z,a,s,c] of L.p[k]){const sz=META[k].size;this.add({k,x,z,a,s,c:this.cols[c],r:hash(x,z),sz:Math.max(...sz)*s,tree:!!LEAF[k]});}
    this.land=L.land.map(([k,x,z,a,s])=>{const m=META[k].size;return{k,x,z,a,s,w:m[0]*s,h:m[1]*s,d:m[2]*s,alive:true,ca:Math.cos(a),sa:Math.sin(a)};});
    // train viaduct
    const lp=L.loop,n=lp.length;this.loop=lp;this.ls=[0];for(let i=1;i<=n;i++)this.ls.push(this.ls[i-1]+Math.hypot(lp[i%n][0]-lp[i-1][0],lp[i%n][1]-lp[i-1][1]));this.ll=this.ls[n];this.via=[];const k=Math.round(this.ll/9.8);for(let i=0;i<k;i++){const p=this.onLoop(i/k*this.ll);this.via.push({x:p.x,z:p.z,a:p.a,i,alive:true});}
    this._lod();
    // signs
    const sg=new THREE.BoxGeometry(1,1,1),uv=sg.attributes.uv;this.signGeo=sg;const st=this.signTex;
  }
  signsInit(tex){const g=new THREE.InstancedBufferGeometry().copy(new THREE.BoxGeometry(1,1,1));const cap=1500;this.sUV=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);g.setAttribute('suv',this.sUV);
    const mat=patch(new THREE.MeshStandardMaterial({roughness:.6}),{key:'sign',uniforms:{sg:{value:tex}},vHead:`attribute vec4 suv;varying vec2 vU;varying float vF;`,vBody:`vU=suv.xy+vec2(uv.x,uv.y)*suv.zw;vF=max(abs(normal.x),abs(normal.z))*step(abs(normal.y),.5)*(suv.w>.2?1.:step(.5,normal.z));`,fHead:`uniform sampler2D sg;varying vec2 vU;varying float vF;`,fColor:`{vec3 c=texture2D(sg,vU).rgb;c=mix(vec3(.12),c,step(.5,vF));diffuseColor.rgb=c*.9;glow_=c*(.10+1.25*uNight)*step(.5,vF);}`});
    this.signM=new THREE.InstancedMesh(g,mat,cap);this.signM.frustumCulled=false;this.signM.castShadow=true;this.signM.receiveShadow=true;this.signM.count=0;this.scene.add(this.signM);}
  sign(m,i){const M=this.signM;if(M.count>=1500)return;const k=M.count++;M.instanceMatrix.array.set(m.elements,k*16);const a=this.sUV.array,j=k*4;if(i<16){a[j]=(i%8)/8;a[j+1]=1-((i/8|0)+1)*320/1024;a[j+2]=1/8;a[j+3]=320/1024;}else{i-=16;a[j]=(i%4)/4;a[j+1]=1-(640+((i/4|0)+1)*128)/1024;a[j+2]=1/4;a[j+3]=1/8;}}
  onLoop(s){const n=this.loop.length;s=((s%this.ll)+this.ll)%this.ll;let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(this.ls[m]<=s)lo=m;else hi=m;}const a=this.loop[lo%n],b=this.loop[(lo+1)%n],t=(s-this.ls[lo])/(this.ls[lo+1]-this.ls[lo]);return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,a:Math.atan2(b[0]-a[0],b[1]-a[1])};}
  _in(map,x,z,o){const k=Math.floor(x/CELL)*1000+Math.floor(z/CELL);let c=map.get(k);if(!c)map.set(k,c=[]);c.push(o);o.cell=c;}
  add(o){this._in(this.cells,o.x,o.z,o);o.on=true;return o;}
  remove(o){const c=o.cell,i=c.indexOf(o);if(i>=0){c[i]=c[c.length-1];c.pop();}o.on=false;this.dirty=true;}
  near(map,x,z,r,f){const a=Math.floor((x-r)/CELL),b=Math.floor((x+r)/CELL),c=Math.floor((z-r)/CELL),d=Math.floor((z+r)/CELL);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=map.get(i*1000+j);if(l)for(let k=l.length-1;k>=0;k--)f(l[k]);}}
  _lod(){
    const mk=(cap,geo,mat)=>{const m=new THREE.InstancedMesh(geo,mat,cap);m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.count=0;this.scene.add(m);return m;};
    const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);this.lodA=new THREE.InstancedBufferAttribute(new Float32Array(this.b.length*4),4);g.setAttribute('iA',this.lodA);
    this.lod=mk(this.b.length,g,patch(new THREE.MeshStandardMaterial({roughness:.85}),{key:'lod',vHead:`attribute vec4 iA;varying vec4 vA;varying vec3 vL;varying vec3 vNN;`,vBody:`vA=iA;vNN=normal;vL=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`,fHead:`varying vec4 vA;varying vec3 vL;varying vec3 vNN;`,
      fColor:`{vec3 c=vA.rgb;if(abs(vNN.y)<.5){vec2 q=vec2(abs(vNN.x)>.5?vL.z:vL.x,vL.y);vec2 cs=vec2(2.5,3.3);vec2 id=floor(q/cs),f=fract(q/cs);float fw=fwidth(q.y)/3.3+fwidth(q.x)/2.5;float w=smoothstep(.12-fw,.12+fw,f.x)*smoothstep(.12-fw,.12+fw,1.-f.x)*smoothstep(.26-fw,.26+fw,f.y)*smoothstep(.12-fw,.12+fw,1.-f.y);w=mix(w,.46,smoothstep(.5,1.4,fw));
        float r=h21(id+floor(vA.a*91.)+vNN.xz*7.);float on=smoothstep(r-.02,r+.02,uNight*.72);c=mix(c*.94,vec3(.13,.21,.27)+uHor*.10,w);glow_=mix(vec3(1.,.62,.26),vec3(.75,.9,1.),step(.78,fract(r*13.7)))*on*w*(.2+.85*uNight);ao_=mix(.5,1.,smoothstep(0.,14.,vL.y));}else c*=.62;diffuseColor.rgb=c;}`}));
    // the rest of Tokyo, out past the edge of the map
    const far=[];for(let x=-1472;x<=1472;x+=23)for(let z=-1472;z<=1472;z+=23){const m=Math.max(Math.abs(x),Math.abs(z));if(m<662||Math.hypot(x,z)>1500)continue;if(z>600&&x>-30)continue;if(Math.round(x/23)%2===0&&Math.round(z/23)%2===0&&hash(x,z)<.5)continue;const r=hash(x*3,z*7);if(r<.12+.35*(m-660)/800)continue;if(HILLS.some(h=>Math.hypot(x-h[2],z-h[3])<h[0]*.97+16))continue;far.push([x+hash(z,x)*4-2,z+hash(x,z*2)*4-2,9+hash(x,z*5)*9,(r>.95?34:6)+hash(x*2,z)*(r>.8?26:9),9+hash(x*5,z)*9]);}
    const fg=g.clone(),fa=new Float32Array(far.length*4);fg.setAttribute('iA',new THREE.InstancedBufferAttribute(fa,4));const fm=new THREE.InstancedMesh(fg,this.lod.material,far.length),FM=new THREE.Matrix4(),pal=[[.80,.76,.70],[.62,.60,.58],[.72,.55,.44],[.86,.83,.78],[.50,.53,.58]];far.forEach(([x,z,w,h,d],i)=>{fm.setMatrixAt(i,FM.makeScale(w,h,d).setPosition(x,0,z));const c=pal[Math.floor(hash(i,9)*5)];fa.set([...c,hash(i,2)],i*4);});fm.frustumCulled=false;this.scene.add(fm);this.far=fm;
    const h=new THREE.BufferGeometry(),V=[],C=[],I=[];const box=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]],q=(a,b,c,d,m)=>{const k=V.length/3;V.push(...a,...b,...c,...d);for(let i=0;i<4;i++)C.push(m);I.push(k,k+1,k+2,k,k+2,k+3);};
    for(let i=0;i<4;i++){const a=box[i],b=box[(i+1)%4];q([b[0],0,b[2]],[a[0],0,a[2]],[a[0],.68,a[2]],[b[0],.68,b[2]],0);}const e=.58,t=.66;q([-e,t,e],[e,t,e],[.12,1,0],[-.12,1,0],1);q([e,t,-e],[-e,t,-e],[-.12,1,0],[.12,1,0],1);q([e,t,e],[e,t,-e],[.12,1,0],[.12,1,0],1);q([-e,t,-e],[-e,t,e],[-.12,1,0],[-.12,1,0],1);
    h.setAttribute('position',new THREE.Float32BufferAttribute(V,3));h.setAttribute('col',new THREE.Float32BufferAttribute(C.flatMap(()=>[1,1,1,.92]),4));h.setAttribute('mid',new THREE.Float32BufferAttribute(C.map(m=>m?6:1),1));h.setIndex(I);h.computeVertexNormals();this.hA=new THREE.InstancedBufferAttribute(new Float32Array(1200*4),4);this.hB=new THREE.InstancedBufferAttribute(new Float32Array(1200*4),4);h.setAttribute('iA',this.hA);h.setAttribute('iB',this.hB);this.lodH=mk(1200,h,worldMat);
  }
  // y of the underside of floor k
  floorY(b,k){return k<=0?0:b.gh+(k-1)*b.mh;}
  modName(b,k){return b.f==='H'?b.t:k===0?b.g:k>=b.n?b.rf:b.t;}
  putBuilding(b,near){
    const m=_m.elements;m[0]=b.ca;m[1]=0;m[2]=-b.sa;m[3]=0;m[4]=0;m[5]=1;m[6]=0;m[7]=0;m[8]=b.sa;m[9]=0;m[10]=b.ca;m[11]=0;m[12]=b.x;m[13]=0;m[14]=b.z;m[15]=1;
    if(b.top<=0)return;
    if(near){for(let k=0;k<b.top;k++){m[13]=this.floorY(b,k);this.bag(this.modName(b,k)).put(m,b.col,b.rr+k*.137,b.rc);}
      if(b.f!=='H'&&b.top===b.n){m[13]=b.h;this.bag(b.rf).put(m,b.col,b.rr,b.rc);if(b.ad!=null){_n.copy(_m);_n.multiply(_s.makeTranslation(0,3.8,b.d*.36+.2)).multiply(_s.makeScale(b.w*.9,4.,.12));this.sign(_n,16+b.ad);}}}
    else{const sH=b.f==='H',M=sH?this.lodH:this.lod,i=M.count++;const hh=sH?b.h:this.floorY(b,b.top);const a=M.instanceMatrix.array,j=i*16;a.set(m,j);a[j]*=b.w;a[j+2]*=b.w;a[j+5]=hh;a[j+8]*=b.d;a[j+10]*=b.d;a[j+13]=0;const A=sH?this.hA.array:this.lodA.array;A[i*4]=b.col[0];A[i*4+1]=b.col[1];A[i*4+2]=b.col[2];A[i*4+3]=b.rr;if(sH){const B=this.hB.array;B[i*4]=b.rc[0];B[i*4+1]=b.rc[1];B[i*4+2]=b.rc[2];}}
    for(const [s,y,h,ix] of b.signs){if(y+h>this.floorY(b,b.top)+.5)continue;m[13]=0;_n.copy(_m).multiply(_s.makeTranslation(s*(b.w/2-.35),y+h/2,b.d/2+.95)).multiply(_s.makeScale(.28,h,h/2.5));this.sign(_n,ix);}
  }
  cull(cam,S,shR,focus){
    for(const k in this.bags)this.bags[k].begin();for(const k in this.leaf)this.leaf[k].begin();this.lod.count=0;this.lodH.count=0;this.signM.count=0;
    _pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_pv);const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,sph=_sph;const near=this.nearR+S*2.2;
    const vis=(x,y,z,r)=>{sph.center.set(x,y,z);sph.radius=r;if(_f.intersectsSphere(sph))return true;const dx=x-focus.x,dz=z-focus.z;return dx*dx+dz*dz<(shR*.9+r)*(shR*.9+r);};
    this.nb=0;for(const b of this.b){if(b.top<=0)continue;const h=b.h/2;if(!vis(b.x,h,b.z,b.r+h+3))continue;const d=Math.hypot(b.x-cx,cy>b.h?cy-b.h:0,b.z-cz);this.putBuilding(b,d<near*(b.f==='T'?1.5:1));this.nb++;}
    const thr=this.q.small, m=_m;
    for(const [,c] of this.cells)for(let i=0;i<c.length;i++){const o=c[i],d=Math.hypot(o.x-cx,cy,o.z-cz);if(i===0&&d>1700)break;if(o.sz/d<thr)continue;if(!vis(o.x,o.sz*.5,o.z,o.sz))continue;m.makeRotationY(o.a);m.scale(_v.setScalar(o.s));m.setPosition(o.x,o.y||0,o.z);this.bag(o.k).put(m.elements,o.c,o.r);if(o.tree)(this.leaf[o.k]||(this.leaf[o.k]=new Bag(o.k,this.scene,{leaf:true}))).put(m.elements,LC[o.k],o.r);}
    for(const l of this.land)if(l.alive){m.makeRotationY(l.a);m.scale(_v.setScalar(l.s));m.setPosition(l.x,l.k==='ferris'?28*l.s:0,l.z);if(l.k==='ferris'){this.bag('ferrisleg').put(m.elements,null,0);m.multiply(_s.makeRotationZ(U.uTime.value*.1));}this.bag(l.k).put(m.elements,WHT,.3,WHT);}
    for(const v of this.via){if(!v.alive)continue;if(!vis(v.x,5,v.z,10))continue;m.makeRotationY(v.a);m.setPosition(v.x,0,v.z);const e=m.elements;this.bag('viaduct').put(e,null,0);if(v.i%2===0&&this.road(v.x,v.z)>.5)this.bag('pier').put(e,null,0);}
    for(const k in this.bags)this.bags[k].end();for(const k in this.leaf)this.leaf[k].end();
    for(const M of[this.lod,this.lodH,this.signM]){M.instanceMatrix.needsUpdate=true;M.visible=M.count>0;}this.lodA.needsUpdate=this.hA.needsUpdate=this.hB.needsUpdate=this.sUV.needsUpdate=true;
  }
}
const WHT=[1,1,1],_m=new THREE.Matrix4(),_n=new THREE.Matrix4(),_s=new THREE.Matrix4(),_v=new THREE.Vector3(),_pv=new THREE.Matrix4(),_f=new THREE.Frustum(),_sph=new THREE.Sphere();
// hills [radius, height, x, z, seed], all well outside the map (its corners reach 905 m)
const HILLS=[];{let s=3;for(let a=1.75;a<5.75;a+=.14){s+=1.7;const r=330+120*Math.sin(s),R=1560+170*Math.sin(s*3)+r*.35;HILLS.push([r,150+75*Math.sin(s*2.3),Math.cos(a)*R,Math.sin(a)*R,s]);}}
export function backdrop(scene){ // Mount Fuji and the hills around the plain
  const mk=(r,h,x,z,seed,snow)=>{const g=new THREE.ConeGeometry(r,h,64,24,true).translate(0,h/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/h,a=Math.atan2(p.getZ(i),p.getX(i)),k=1-y;const R=r*(snow?Math.pow(k,1.75)*.97+.05:k)*(1+.05*Math.sin(a*9+seed+y*5)*k+.04*Math.sin(a*17+seed*2));p.setX(i,Math.cos(a)*R);p.setZ(i,Math.sin(a)*R);if(!snow)p.setY(i,h*(y+.42*Math.sin(a*5+seed)*y*k*k+.2*Math.sin(a*11+seed*3)*y*k*k)*(y>.8?1-(y-.8)*(y-.8)*2.2:1));}g.computeVertexNormals();
    const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({color:snow?'#46587c':'#4d7350',roughness:1}),{key:snow?'fuji':'hill',fColor:snow?`{float a=atan(vWP.z-(${z.toFixed(1)}),vWP.x-(${x.toFixed(1)}));float s=smoothstep(-26.,26.,vWP.y-${(h*.62).toFixed(1)}-38.*sin(a*13.)-18.*sin(a*29.+1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.),s);}`:`{diffuseColor.rgb*=.7+.5*fbm(vWP.xz*.03);}`}));m.position.set(x,-4,z);m.frustumCulled=false;scene.add(m);};
  mk(1700,930,-3300,1180,2,true);for(const h of HILLS)mk(...h,false);}
