// Mini Tokyo: ground, water, buildings, street things, and what is near enough to draw.
import * as THREE from 'three';
import { U, patch, NOISE, SURF } from './gfx.js';
import { Bag, G, META, LEAF, worldMat, rgb } from './models.js';
export const FAM={P:[8,10],M:[14,12],T:[24,24],H:[9,8]};
const PAL={4:['#f1e6cf','#f7f2e8','#e9c9a4','#d8a183','#b9cfd6','#f0b9a6','#e8d27e'],5:['#b9b4aa','#8f979f','#d2cabb','#6f7780','#a89c8c'],6:['#8a5a3a','#5f4636','#c59b6c','#7b8c86'],7:['#f4f1ea','#b5553c','#32506e','#2f7a78','#d9a23a','#8fae9c','#dcd3c4','#6b3f52'],8:['#4f86a0','#c96f4c','#f0ebe0','#7fa38a','#d9b24a','#a94a4a'],9:['#b0583c','#8c4634','#c98058','#a4684e'],10:['#3f6d8c','#c04a38','#5c6670','#e4e6e2','#2f7d74','#e0a63c'],11:['#9a6236','#6d4527','#c08a52'],T:['#8fa4b4','#c9ced2','#5d6f80','#d8c9b0','#46586a','#a9bcc4']};for(const k in PAL)PAL[k]=PAL[k].map(rgb);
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
  out(x,z){return Math.abs(x)>this.HW||Math.abs(z)>this.HW;}
  road(x,z){if(this.out(x,z)){const g=v=>Math.abs(v-46*Math.round(v/46));return this.hill(x,z)>1?20:Math.min(g(x),g(z))-4.5;}return this.at(x,z,0);} grass(x,z){if(this.out(x,z))return this.hill(x,z)>.5?-9:9;return this.at(x,z,1);}
  water(x,z){if(this.out(x,z))return Math.min(coast(x)-z,z<-this.HW?Math.abs(x-this.L.xr)-26:99,20);return this.at(x,z,2);} path(x,z){return this.out(x,z)?10:this.at(x,z,0,this.sd2);}
  // height of the ground: hills, the shrine mountain, and the decks of the red bridges
  hill(x,z){let y=0;if(this.hr>Math.hypot(x,z)&&x>-600){}else for(const h of ALLH){const d=Math.hypot(x-h[2],z-h[3]);if(d<h[0]*1.09)y=Math.max(y,hillY(h,x,z));}
    if(this.deck)for(const l of this.deck)if(l.alive){const dx=x-l.x,dz=z-l.z,u=(l.ca*dx-l.sa*dz)/l.s,v=(l.sa*dx+l.ca*dz)/l.s;if(Math.abs(u)<2.7&&Math.abs(v)<20.4)y=Math.max(y,(.3+3*(1-Math.pow(v/20,2)))*l.s+l.y);}return y;}
  onDeck(x,z,m=0){for(const l of this.deck)if(l.alive){const dx=x-l.x,dz=z-l.z;if(Math.abs(l.ca*dx-l.sa*dz)<2.7*l.s+m&&Math.abs(l.sa*dx+l.ca*dz)<20.4*l.s+m)return l;}return null;}
  _ground(t){
    const u={m1:{value:t.m1},m2:{value:t.m2},hw:{value:this.HW},xr:{value:this.L.xr}};
    const mat=patch(new THREE.MeshStandardMaterial({roughness:.95}),{key:'ground',uniforms:u,fHead:`${SURF}uniform sampler2D m1,m2;uniform float hw,xr;uniform float uTime,uRain,uSSR,uScale;uniform highp sampler2D tP;uniform mat4 uPV;float refl_=0.,rr_=.2;
      float cst(float x){return 372.-.10*(x-300.)+22.*sin(x/60.)+(x<120.?(120.-x)*1.35:0.);}
      float ln(vec2 p,float s,float w){vec2 g=abs(fract(p/s)-.5)*s,f=fwidth(p)+1e-4;vec2 k=smoothstep(s*.5-w-f,s*.5-w+f*.2,g);float fade=1.-smoothstep(s*.12,s*.5,max(f.x,f.y));return max(k.x,k.y)*fade;}
      vec2 pX_,pY_;vec3 nn_;
      // the same photo at two sizes, turned, so it never visibly repeats
      vec3 gT(vec2 p,int l,float s){float L=float(l);const mat2 R=mat2(.8,.6,-.6,.8);vec4 n=textureGrad(tN,vec3(p/s,L),pX_/s,pY_/s);vec3 a=textureGrad(tC,vec3(p/s,L),pX_/s,pY_/s).rgb;float t=s*4.3;vec3 b=textureGrad(tC,vec3(R*p/t+.37,L),R*pX_/t,R*pY_/t).rgb;nn_=n.xyz;return a*mix(vec3(1.),b/tM[l],.55);}
      vec4 ssr(vec3 o,vec3 d){float t=.25+.012*length(o-uCam);vec3 lp=o;for(int i=0;i<15;i++){vec3 q=o+d*t;vec4 c=uPV*vec4(q,1.);if(c.w<=0.)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=texture2D(tP,u).a;if(z<c.w&&z>c.w-t*.5-.4){vec3 a=lp,b=q;for(int k=0;k<4;k++){vec3 m=(a+b)*.5;vec4 e=uPV*vec4(m,1.);vec2 w=e.xy/e.w*.5+.5;if(texture2D(tP,w).a<e.w){b=m;u=w;}else a=m;}float f=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x)*smoothstep(1.,.86,u.y);return vec4(min(texture2D(tP,u).rgb,vec3(6.)),f);}lp=q;t*=1.5;}return vec4(0.);}`,
      fColor:`{vec2 p=vWP.xz;pX_=dFdx(p);pY_=dFdy(p);vec2 uvm=(p+hw)/(2.*hw);vec3 a=(texture2D(m1,uvm).rgb-.5)*20.;vec3 b=texture2D(m2,uvm).rgb;float pa=(b.r-.5)*20.;
        float mx_=max(abs(p.x),abs(p.y));if(mx_>hw){vec2 g=abs(p-46.*floor(p/46.+.5));float bk=h21(floor(p/46.)+7.);a=vec3(min(min(g.x,g.y)-4.5,abs(mx_-hw-5.)-7.),bk<.10?max(g.x,g.y)*0.+(5.8-min(g.x,g.y)):9.,min(cst(p.x)-p.y,p.y<-hw?abs(p.x-xr)-26.:99.));b=vec3(1.,1.,0.);pa=9.;}
        float far_=smoothstep(1215.,1290.,length(p));
        float fw=max(fwidth(p.x),fwidth(p.y));float n1=vn(p*.13),n2=fbm(p*.9);float e=max(.04,fw*.8);
        vec4 hm=harm(p);float cr=hm.b*(1.-far_);
        // paving
        // each surface is only worked out where it shows
        vec3 pav=vec3(.4),pn=vec3(.5,.5,.9);if(a.r>-e&&a.g>-e){pav=gT(p,1,3.2)*1.28;pn=nn_;pav=mix(pav,pav*vec3(1.10,.86,.74),b.b*.6);pav*=.90+.16*n1;}
        // grass, with mown stripes far off and fallen petals under the cherries
        vec3 gr=vec3(.2,.3,.1),gn=vec3(.5,.5,.9);if(a.g<e||far_>0.){gr=gT(p,2,2.6);gn=nn_;gr=mix(gr*vec3(1.35,1.30,1.2),vec3(.16,.275,.05)*(.72+.5*n2),.38);gr*=mix(vec3(1.25,1.08,.75),vec3(.82,1.,.9),fbm(p*.045+3.));
        float pz=fbm(p*.06+8.);float pet=smoothstep(.80,.86,h21(floor(p*7.)))*smoothstep(.42,.7,pz);vec2 pf=fract(p*7.)-.5;gr=mix(gr,vec3(.95,.55,.68),pet*smoothstep(.40,.22,length(pf*vec2(1.,1.6)))*(1.-smoothstep(.10,.5,fw)));gr=mix(gr,vec3(.80,.44,.54),.26*smoothstep(.5,.8,pz)*smoothstep(.1,.5,fw));}
        vec3 gv=vec3(.4),vn_=vec3(.5,.5,.9);if(pa<e){gv=gT(p,3,2.4)*vec3(.88,.92,.95);vn_=nn_;}
        vec3 as=vec3(.2),an=vec3(.5,.5,.9);if(a.r<e){as=gT(p,0,3.6)*vec3(1.55,1.6,1.75)*(.82+.3*n2);an=nn_;}as*=1.-.18*smoothstep(.45,.0,abs(fract((a.r+.6)/3.3)-.5)*1.1)*step(a.r,0.);
        vec3 c=pav,N_=pn;float g=smoothstep(e,-e,a.g);c=mix(c,gr,g);N_=mix(N_,gn,g);float ed=smoothstep(.16+e,.16,abs(pa))*step(-.5,-a.g);float gk=smoothstep(e,-e,pa);c=mix(c,gv,gk);N_=mix(N_,vn_,gk);c=mix(c,vec3(.52,.49,.45),ed*.6*(1.-smoothstep(.1,.6,fw)));
        float rd=smoothstep(e,-e,a.r);c=mix(c,as,rd);N_=mix(N_,an,rd);float kb=smoothstep(.0,.02+e,a.r)*smoothstep(.26+e,.24,a.r);c=mix(c,vec3(.60,.58,.54),kb*(1.-smoothstep(.12,.5,fw)));
        float wk=smoothstep(.9,.6,a.b);if(wk>0.)c=mix(c,gT(p,5,2.8)*1.05,wk);
        if(far_>0.){vec3 o_=mix(mix(gr,vec3(.20,.33,.12),.5),vec3(.44,.42,.38),smoothstep(.38,.5,fbm(p*.006+2.)));c=mix(c,o_,far_);N_=mix(N_,vec3(.5,.5,.9),far_);}
        // damage: dust, soot, cracks with depth, embers in the cracks
        {float du=smoothstep(.05,.75,hm.g+(n2-.5)*.7);vec3 ds=vec3(.37,.345,.31)*(.7+.6*n2);c=mix(c,ds,du*.72);float so=smoothstep(.05,.8,hm.r+(n2-.5)*.75);c=mix(c,vec3(.018,.016,.016)*(1.+1.6*n2),so*.93);float ck=smoothstep(.15,.7,cr);c*=1.-.82*ck;vec2 hg=vec2(dFdx(cr),dFdy(cr));vec3 gx=normalize(vec3(pX_.x,0.,pX_.y)+1e-6),gy=normalize(vec3(pY_.x,0.,pY_.y)+1e-6);nO_-=(viewMatrix*vec4(gx*hg.x+gy*hg.y,0.)).xyz/max(fw,.02)*.22*(1.-smoothstep(.5,2.5,fw));
         N_.z=mix(N_.z,.97,max(so,du));float hot=hm.a*(.55+.45*sin(uTime*2.3+n2*19.));if(hm.a>.004)glow_+=vec3(2.6,.52,.05)*pow(max(hot,0.),1.5)*smoothstep(.50,.66,fbm(p*2.7+uTime*.05))*.9*(1.-smoothstep(.4,2.,fw)*.6)+c*vec3(1.6,.6,.16)*hm.a*1.6;N_.xy=mix(N_.xy,vec2(.5),du*.4);}
        float bmp=(1.-smoothstep(.02,.35,fw))*mix(1.,.65,rd);nO_+=(viewMatrix*vec4(N_.x*2.-1.,0.,N_.y*2.-1.,0.)).xyz*bmp;rg_=clamp(N_.z,.3,1.);
        // wet streets: puddles gather in the low spots
        {float hard=1.-max(g,gk)*.9;float lo=fbm(p*.21+4.)*.7+vn(p*1.3)*.16+(1.-smoothstep(.0,.8,a.r))*.03;float pu=smoothstep(.62-.40*uWet,.56-.40*uWet+.0,1.-lo)*0.;pu=smoothstep(.40+.02,.40-.05,lo-.20*uWet+.02)*smoothstep(.1,.25,uWet)*hard*(1.-far_);float w=max(pu,uWet*.55*hard);c*=1.-.42*w;rg_=mix(rg_,.06,pu);rg_=mix(rg_,.32,uWet*.6*hard*(1.-pu));nO_*=1.-pu*.95;
          if(uRain>.02&&fw<.12){vec2 q=p*2.6;vec2 id=floor(q);float tt=uTime*1.5+h21(id)*7.;float k=fract(tt);vec2 o=fract(q)-.5-(vec2(h21(id+floor(tt)),h21(id+9.+floor(tt)))-.5)*.5;float d=length(o);float rg=sin((d-k*.45)*52.)*smoothstep(.09,.0,abs(d-k*.45))*(1.-k);nO_+=(viewMatrix*vec4(o.x/d*rg,0.,o.y/d*rg,0.)).xyz*.35*uRain*(1.-smoothstep(.04,.12,fw))*(.4+pu);}
          refl_=max(pu,uWet*.34*hard)*(1.-.85*smoothstep(.1,.7,hm.r));rr_=mix(.42,.03,pu);}
        glow_+=c*lightMap(p)*(uNight*uNight*1.9+.4*uStorm)*(1.-far_)*(1.-.75*smoothstep(.2,.8,hm.r));
        ao_=mix(.45,1.,b.g)*mix(1.,.86,smoothstep(.9,.0,a.r)*step(0.,a.r));if(a.b<0.)discard;diffuseColor.rgb=c;}`,
      fOut:`if(refl_>.02){vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vWP-uCam);wn=normalize(mix(vec3(0.,1.,0.),wn,.35));vec3 r_=reflect(vd,wn);r_.y=abs(r_.y);float fr=mix(.04,1.,pow(1.-clamp(-dot(vd,wn),0.,1.),4.))*refl_;vec3 ev=envCol(r_,rr_);if(uSSR>.5&&fr>.03&&length(vWP-uCam)<60.+uScale*7.){vec4 s_=ssr(vWP,r_);ev=mix(ev,s_.rgb,s_.a*(1.-rr_*.6));}outgoingLight=mix(outgoingLight,ev,min(fr*1.35,.92));}`});
    const m=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),mat);m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=3;/* last, so nothing is painted behind a building */this.scene.add(m);this.ground=m;
    // road paint
    const pm=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),patch(new THREE.MeshStandardMaterial({color:'#e9e6dc',roughness:.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,transparent:true}),{key:'paint',fColor:`{float w=fbm(vWP.xz*2.3);diffuseColor.a=.62+.4*w-.0;}`}),this.L.paint.length);const M=new THREE.Matrix4(),S=new THREE.Matrix4();
    this.L.paint.forEach(([x,z,a,w,l],i)=>pm.setMatrixAt(i,M.makeRotationY(a).setPosition(x,.012,z).multiply(S.makeScale(w,1,l))));pm.receiveShadow=true;pm.frustumCulled=false;pm.renderOrder=4;this.scene.add(pm);this.paint=pm;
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
    const L=this.L;this.hr=1000;const GR=this._more();this.b=L.b.map((r,i)=>{const [t,g,rf,n,c,rc,x,z,a,com]=r,f=t[0],mod=t,mh=META[t].size[1],gh=g?META[g].size[1]:mh;const o={i,f,t,g,rf,x,z,a,ca:Math.cos(a),sa:Math.sin(a),w:f==='H'?META[t].size[0]:FAM[f][0],d:f==='H'?META[t].size[2]:FAM[f][1],mh,gh,n:f==='H'?1:n,top:f==='H'?1:n,rr:hash(i,3),col:this.cols[c],rc:this.cols[rc],com,signs:[]};o.h=f==='H'?mh:gh+(n-1)*mh;o.r=Math.hypot(o.w,o.d)/2;{const k=f==='H'?[4,4,11,7,6]:f==='T'?[5,7,10,7]:[7,8,5,9,9,4,10,7,8,6];o.sf=k[(hash(i,41)*k.length)|0];const P=PAL[o.sf];if(P)o.col=P[(hash(i,43)*P.length)|0];if(f==='T'&&t!=='T2')o.col=PAL.T[(hash(i,43)*PAL.T.length)|0];}
      if(com&&f!=='H'&&f!=='T'){const k=1+((hash(i,5)*com)|0);let y=gh+.2;for(let s=0;s<k&&y<o.h-3;s++){const sh=Math.min(6.5,3.6+hash(i,s+9)*3.4);o.signs.push([s%2?-1:1,y,sh,(hash(i,s+20)*16)|0]);y+=s%2?sh+.6:.4;}}
      if((rf==='RP3'||rf==='RM3')&&com||rf==='RT5')o.ad=(hash(i,31)*12)|0;if(f==='T'&&com>0){for(const s of[-1,1])if(hash(i,s+3)<.6)o.signs.push([s*.98,10,Math.min(26,o.h*.4),(hash(i,s+23)*16)|0]);}return o;});
    for(const o of this.b){const u=hash(o.i,61);o.sh=o.f==='T'?(o.n>=6?(u<.24?1:u<.42?2:u<.58?3:u<.74?4:0):0):o.f==='M'&&o.n>=6&&u<.3?1:0;}
    this.bcell=new Map();for(const b of this.b)this._in(this.bcell,b.x,b.z,b);
    for(const k in L.p)for(const [x,z,a,s,c] of L.p[k]){const sz=META[k].size;this.add({k,x,z,a,s,c:this.cols[c],r:hash(x,z),sz:Math.max(...sz)*s,tree:!!LEAF[k]});}for(const o of GR)this.add(o);
    this.land=L.land.map(([k,x,z,a,s,y=0])=>{const m=META[k].size;return{k,x,z,a,s,y,w:m[0]*s,h:m[1]*s,d:m[2]*s,alive:true,ca:Math.cos(a),sa:Math.sin(a)};});
    this.deck=this.land.filter(l=>l.k==='redbridge');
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
    const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);this.lodA=new THREE.InstancedBufferAttribute(new Float32Array(this.b.length*8),4);g.setAttribute('iA',this.lodA);
    this.lod=mk(this.b.length*2,g,patch(new THREE.MeshStandardMaterial({roughness:.85}),{key:'lod',vHead:`attribute vec4 iA;varying vec4 vA;varying vec3 vL;varying vec3 vNN;`,vBody:`vA=iA;vNN=normal;vL=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));`,fHead:`${SURF}varying vec4 vA;varying vec3 vL;varying vec3 vNN;float gw_=0.;`,
      fColor:`{vec3 c=vA.rgb;if(abs(vNN.y)<.5){vec2 q=vec2(abs(vNN.x)>.5?vL.z:vL.x,vL.y);vec2 cs=vec2(2.5,3.3);vec2 id=floor(q/cs),f=fract(q/cs);float fw=fwidth(q.y)/3.3+fwidth(q.x)/2.5;float w=smoothstep(.12-fw,.12+fw,f.x)*smoothstep(.12-fw,.12+fw,1.-f.x)*smoothstep(.26-fw,.26+fw,f.y)*smoothstep(.12-fw,.12+fw,1.-f.y);w=mix(w,.46,smoothstep(.5,1.4,fw));
        float r=h21(id+floor(vA.a*91.)+vNN.xz*7.);float wr_=step(5.,vA.a);float on=smoothstep(r-.02,r+.02,uNight*.72)*(1.-wr_);c*=mix(1.,.55,wr_);c=mix(c*(.80+.24*vn(q*vec2(1.7,.23)+vA.a*40.)),vec3(.03,.05,.065),w);gw_=w;glow_=mix(vec3(1.,.62,.26),vec3(.75,.9,1.),step(.78,fract(r*13.7)))*on*w*(.2+.85*uNight);ao_=mix(.5,1.,smoothstep(0.,14.,vL.y));}else c*=.62;{vec4 hm=harm(vWP.xz);c*=1.-.75*hm.r*exp(-vL.y*.05);glow_+=c*vec3(1.6,.5,.12)*hm.a*exp(-vL.y*.09);}diffuseColor.rgb=c;}`,fOut:`if(gw_>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix),vd=normalize(vWP-uCam),r_=reflect(vd,wn);float fr=mix(.16,1.,pow(1.-clamp(-dot(vd,wn),0.,1.),5.));outgoingLight=mix(outgoingLight,envCol(r_,.1),fr*gw_);}`}));
    // the rest of Tokyo, out past the edge of the map
    const far=[];for(let x=-1472;x<=1472;x+=23)for(let z=-1472;z<=1472;z+=23){const m=Math.max(Math.abs(x),Math.abs(z));if(Math.hypot(x,z)<1262||Math.hypot(x,z)>1500)continue;if(coast(x)-z<14||z<0&&Math.abs(x-this.L.xr)<44)continue;if(Math.round(x/23)%2===0&&Math.round(z/23)%2===0&&hash(x,z)<.5)continue;const r=hash(x*3,z*7);if(r<.12+.30)continue;if(ALLH.some(h=>Math.hypot(x-h[2],z-h[3])<h[0]*.97+16))continue;far.push([x+hash(z,x)*4-2,z+hash(x,z*2)*4-2,9+hash(x,z*5)*9,(r>.95?34:6)+hash(x*2,z)*(r>.8?26:9),9+hash(x*5,z)*9]);}
    const fg=g.clone(),fa=new Float32Array(far.length*4);fg.setAttribute('iA',new THREE.InstancedBufferAttribute(fa,4));const fm=new THREE.InstancedMesh(fg,this.lod.material,far.length),FM=new THREE.Matrix4(),pal=[[.80,.76,.70],[.62,.60,.58],[.72,.55,.44],[.86,.83,.78],[.50,.53,.58]];far.forEach(([x,z,w,h,d],i)=>{fm.setMatrixAt(i,FM.makeScale(w,h,d).setPosition(x,0,z));const c=pal[Math.floor(hash(i,9)*5)];fa.set([...c,hash(i,2)],i*4);});fm.frustumCulled=false;this.scene.add(fm);this.far=fm;
    const h=new THREE.BufferGeometry(),V=[],C=[],I=[];const box=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5]],q=(a,b,c,d,m)=>{const k=V.length/3;V.push(...a,...b,...c,...d);for(let i=0;i<4;i++)C.push(m);I.push(k,k+1,k+2,k,k+2,k+3);};
    for(let i=0;i<4;i++){const a=box[i],b=box[(i+1)%4];q([b[0],0,b[2]],[a[0],0,a[2]],[a[0],.68,a[2]],[b[0],.68,b[2]],0);}const e=.58,t=.66;q([-e,t,e],[e,t,e],[.12,1,0],[-.12,1,0],1);q([e,t,-e],[-e,t,-e],[-.12,1,0],[.12,1,0],1);q([e,t,e],[e,t,-e],[.12,1,0],[.12,1,0],1);q([-e,t,-e],[-e,t,e],[-.12,1,0],[-.12,1,0],1);
    h.setAttribute('position',new THREE.Float32BufferAttribute(V,3));h.setAttribute('col',new THREE.Float32BufferAttribute(C.flatMap(()=>[1,1,1,.92]),4));h.setAttribute('mid',new THREE.Float32BufferAttribute(C.map(m=>m?6:1),1));h.setIndex(I);h.computeVertexNormals();this.hA=new THREE.InstancedBufferAttribute(new Float32Array(1200*4),4);this.hB=new THREE.InstancedBufferAttribute(new Float32Array(1200*4),4);h.setAttribute('iA',this.hA);h.setAttribute('iB',this.hB);this.lodH=mk(1200,h,worldMat);
  }
  // y of the underside of floor k
  floorY(b,k){return k<=0?0:b.gh+(k-1)*b.mh;}
  modName(b,k){return b.f==='H'?b.t:k===0?b.g:k>=b.n?b.rf:b.t;}
  fl(b,k,o){let s=1,r=0;const t=k/b.n;if(k>0)switch(b.sh){case 1:s=t<.5?1:t<.8?.8:.58;break;case 2:s=.93;r=k*(b.rr<.5?.055:-.055);break;case 3:s=1-.5*Math.pow(t,1.7);break;case 4:s=t<.34?1:t<.68?.84:.68;r=t<.34?0:t<.68?.26:.52;break;}o[0]=s;o[1]=r;return o;}
  // blocks of city all the way out to the hills
  _more(){const L=this.L,H=this.HW,I=[],nc=L.cols.length,pk=(a,x,z,s)=>a[(hash(x*1.3+s,z*.7-s)*a.length)|0],near=(x,z)=>ALLH.some(h=>Math.hypot(x-h[2],z-h[3])<h[0]+24);L.walk=L.walk.slice();L.lanes=L.lanes.slice();
    for(let i=-28;i<28;i++)for(let j=-28;j<28;j++){const x=i*46+23,z=j*46+23;if(Math.max(Math.abs(x),Math.abs(z))<H+37||Math.hypot(x,z)>1225||near(x,z))continue;const w=Math.min(coast(x)-z,z<-H?Math.abs(x-L.xr)-26:99);if(w<30)continue;const u=hash(i+.5,j*3.1),v=hash(j,i*2.3);
      const T=(k,dx,dz,s)=>I.push({k,x:x+dx,z:z+dz,a:v*6+dx,s,c:WHT,r:hash(x+dx,z+dz),sz:Math.max(...META[k].size)*s,tree:!!LEAF[k]});for(const[a,b]of[[17.8,0],[-17.8,0],[0,17.8]])T(v<.5?'cherry1':'tree1',a,b,.8);T('lamp',17.6,17.6,1);
      L.walk.push([x-17.4,z+17.8,x+17.4,z+17.8,3],[x-17.8,z-17.4,x-17.8,z+17.4,3]);if(u<.09){for(let k=0;k<7;k++)T(['cherry1','cherry2','tree2'][k%3],-12+hash(i+k,j)*24,-12+hash(j+k,i)*24,1);continue;}
      const c=()=>(hash(I.length+x,z)*nc)|0;if(u<.38){L.b.push([pk(['T1','T2','T3','T4','T5','T6'],x,z,1),'GT1',pk(['RT1','RT2','RT3','RT3','RT4','RT5'],x,z,2),4+((v*v*15)|0),c(),c(),x,z,((v*4)|0)*Math.PI/2,u<.16?1:0]);continue;}
      for(const a of[-1,1])for(const b of[-1,1]){const q=hash(x+a*3,z+b*5);if(q<.07)continue;const f=q<.6?'M':'P';L.b.push([f+(1+((hash(q,x)*4)|0)),'G'+f+(1+((hash(q,z)*4)|0)),'R'+f+(1+((hash(q,x+z)*3)|0)),3+((hash(z+a,x+b)*8)|0),(q*97%1*nc)|0,c(),x+a*9.7,z+b*9.4,b>0?0:Math.PI,q<.3?1:0]);}}
    for(let i=-26;i<=26;i++)for(const v of[0,1]){let cur=[1,v?'v':'h'];const g=i*46;for(let t=-1220;t<=1244;t+=24){const x=v?g:t,z=v?t:g,ok=t<=1220&&Math.max(Math.abs(x),Math.abs(z))>H+4&&Math.hypot(x,z)<1215&&!near(x,z)&&Math.min(coast(x)-z,z<-H?Math.abs(x-L.xr)-26:99)>12;if(ok)cur.push([x,z]);else{if(cur.length>8)L.lanes.push(cur);cur=[1,v?'v':'h'];}}}
    // trees and gates up the shrine mountain
    const[r,,X,Z]=MT;for(let k=0;k<330;k++){const a=k*2.399,d=r*(.24+.72*Math.sqrt(hash(k,5))),x=X+Math.cos(a)*d,z=Z+Math.sin(a)*d;if(Math.abs(z-Z)<8&&x>X)continue;const n=['cherry1','pine1','cherry2','tree2','pine1','cherry1'][k%6],s=.9+hash(k,8)*.7;I.push({k:n,x,z,y:hillY(MT,x,z)-.2,a:a*3,s,c:WHT,r:hash(k,1),sz:Math.max(...META[n].size)*s,tree:true});}
    for(let k=0;k<11;k++){const x=X+r*(.98-k*.072);I.push({k:'torii',x,z:Z,y:hillY(MT,x,Z)-.1,a:Math.PI/2,s:1,c:WHT,r:0,sz:Math.max(...META.torii.size)});for(const s of[-4,4])I.push({k:'stonelamp',x:x-7,z:Z+s,y:hillY(MT,x-7,Z+s)-.1,a:0,s:1.2,c:WHT,r:0,sz:2.6});}
    L.land.push(['temple',X,Z,Math.PI/2,.85,hillY(MT,X,Z)],['pagoda',X-6,Z-30,0,.8,hillY(MT,X-6,Z-30)-.6],['gate',X+r*1.06,Z,Math.PI/2,.8]);return I;}
  putBuilding(b,near,d){
    const m=_m.elements;m[0]=b.ca;m[1]=0;m[2]=-b.sa;m[3]=0;m[4]=0;m[5]=1;m[6]=0;m[7]=0;m[8]=b.sa;m[9]=0;m[10]=b.ca;m[11]=0;m[12]=b.x;m[13]=0;m[14]=b.z;m[15]=1;
    const wk=b.w/10,dk=b.d/10,crown=(y,k,d)=>{const[q,a]=this.fl(b,k,_fl),c=Math.cos(b.a+a)*q,z=Math.sin(b.a+a)*q,h=b.f==='T'?1.5:.85+b.rr*.3;m[0]=c*wk;m[2]=-z*wk;m[5]=h;m[8]=z*dk;m[10]=c*dk;m[13]=y;this.bag((d>this.dtl?'crf':'cr')+(1+b.i%2)).put(m,b.col,b.rr,b.rc,b.sf);if(b.hot&&d<this.dtl*1.6){m[5]=1.3;this.bag('embers').put(m,WHT,0);}m[0]=b.ca;m[2]=-b.sa;m[5]=1;m[8]=b.sa;m[10]=b.ca;};
    if(b.top<=0){const st=b.st||0;
      if(!st){const f=d>this.dtl;m[0]=b.ca*wk;m[2]=-b.sa*wk;m[8]=b.sa*dk;m[10]=b.ca*dk;m[5]=b.hh||.5;if(b.f==='H'){m[5]*=.55;this.bag((f?'crf':'cr')+(1+b.i%2)).put(m,b.col,b.rr,b.rc,b.sf);}else this.bag((f?'stf':'st')+(1+b.i%3)).put(m,b.col,b.rr,b.rc,b.sf);if(b.hot&&d<this.dtl*1.6){m[5]=Math.max(.6,(b.hh||.5)*1.4);this.bag('embers').put(m,WHT,0);}return;}
      if(near)for(let k=0;k<st;k++){const[q,a]=this.fl(b,k,_fl),c=Math.cos(b.a+a)*q,z=Math.sin(b.a+a)*q;m[0]=c;m[2]=-z;m[8]=z;m[10]=c;m[13]=this.floorY(b,k);this.bag(this.modName(b,k)).put(m,b.col,b.rr+k*.137+10,b.rc,b.sf);}
      else{const M=this.lod,i=M.count++,a=M.instanceMatrix.array,j=i*16,A=this.lodA.array;a.set(m,j);a[j]*=b.w;a[j+2]*=b.w;a[j+5]=this.floorY(b,st);a[j+8]*=b.d;a[j+10]*=b.d;a[j+13]=0;A[i*4]=b.col[0];A[i*4+1]=b.col[1];A[i*4+2]=b.col[2];A[i*4+3]=b.rr+10;}
      crown(this.floorY(b,st),st,d);return;}
    if(b.top<b.n&&b.f!=='H'){crown(this.floorY(b,b.top),b.top,d);m[13]=0;}
    const put=(n,k,r)=>{const[s,a]=this.fl(b,k,_fl);m[13]=this.floorY(b,k);if(s===1&&!a){this.bag(n).put(m,b.col,r,b.rc,b.sf);return;}const c=Math.cos(b.a+a)*s,q=Math.sin(b.a+a)*s,ty=k>=b.n?s:1;m[0]=c;m[2]=-q;m[5]=ty;m[8]=q;m[10]=c;this.bag(n).put(m,b.col,r,b.rc,b.sf);m[0]=b.ca;m[2]=-b.sa;m[5]=1;m[8]=b.sa;m[10]=b.ca;};
    if(near){for(let k=0;k<b.top;k++)put(this.modName(b,k),k,b.rr+k*.137+(b.top<b.n&&k>=b.top-2?10:0));
      if(b.f!=='H'&&b.top===b.n){put(b.rf,b.n,b.rr);m[13]=b.h;if(b.ad!=null){const[sc,ra]=this.fl(b,b.n,_fl);if(b.f==='T'){_n.copy(_m);_n.multiply(_s.makeRotationY(ra)).multiply(_s.makeTranslation(0,7.5*sc,(b.d*.45+.32)*sc)).multiply(_s.makeScale(b.w*.93*sc,8.6*sc,.12));this.sign(_n,16+b.ad);}else{_n.copy(_m);_n.multiply(_s.makeTranslation(0,3.8,b.d*.36+.2)).multiply(_s.makeScale(b.w*.9,4.,.12));this.sign(_n,16+b.ad);}}}}
    else if(b.sh){const M=this.lod,H=this.floorY(b,b.top),a=M.instanceMatrix.array,A=this.lodA.array,N=b.sh===2||b.sh===3?4:3;for(let q=0;q<N;q++){const k0=Math.round(b.n*q/N),y0=q?this.floorY(b,k0):0;if(y0>=H)break;const y1=q===N-1?H:Math.min(H,this.floorY(b,Math.round(b.n*(q+1)/N))),[s,r]=this.fl(b,Math.max(q?1:0,k0+(N===4?b.n/8:.01)),_fl),i=M.count++,j=i*16,c=Math.cos(b.a+r),z=Math.sin(b.a+r);a.set(m,j);a[j]=c*b.w*s;a[j+2]=-z*b.w*s;a[j+5]=y1-y0;a[j+8]=z*b.d*s;a[j+10]=c*b.d*s;a[j+13]=y0;A[i*4]=b.col[0];A[i*4+1]=b.col[1];A[i*4+2]=b.col[2];A[i*4+3]=b.rr;}}
    else{const sH=b.f==='H',M=sH?this.lodH:this.lod,i=M.count++;const hh=sH?b.h:this.floorY(b,b.top);const a=M.instanceMatrix.array,j=i*16;a.set(m,j);a[j]*=b.w;a[j+2]*=b.w;a[j+5]=hh;a[j+8]*=b.d;a[j+10]*=b.d;a[j+13]=0;const A=sH?this.hA.array:this.lodA.array;A[i*4]=b.col[0];A[i*4+1]=b.col[1];A[i*4+2]=b.col[2];A[i*4+3]=b.rr;if(sH){const B=this.hB.array;B[i*4]=b.rc[0];B[i*4+1]=b.rc[1];B[i*4+2]=b.rc[2];}}
    for(const [s,y,h,ix] of b.signs){if(y+h>this.floorY(b,b.top)+.5)continue;m[13]=0;_n.copy(_m).multiply(_s.makeTranslation(s*(b.w/2-.35),y+h/2,b.d/2+.95)).multiply(_s.makeScale(.28,h,h/2.5));this.sign(_n,ix);}
  }
  _land(m,vis){
    for(const l of this.land)if(l.alive){m.makeRotationY(l.a);m.scale(_v.setScalar(l.s));m.setPosition(l.x,l.k==='ferris'?28*l.s:l.y,l.z);if(l.k==='ferris'){this.bag('ferrisleg').put(m.elements,null,0);m.multiply(_s.makeRotationZ(U.uTime.value*.1));}this.bag(l.k).put(m.elements,WHT,.3,WHT);}
    for(const v of this.via){if(!v.alive)continue;if(!vis(v.x,5,v.z,10))continue;m.makeRotationY(v.a);m.setPosition(v.x,0,v.z);const e=m.elements;this.bag('viaduct').put(e,null,0);if(v.i%2===0&&this.road(v.x,v.z)>.5)this.bag('pier').put(e,null,0);}
  }
  cull(cam,S,shR,focus,f1,r1){
    const all=[];for(const k in this.bags)all.push(this.bags[k]);for(const k in this.leaf)all.push(this.leaf[k]);for(const q of all)q.begin();this.lod.count=0;this.lodH.count=0;this.signM.count=0;
    _pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);_f.setFromProjectionMatrix(_pv);const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,sph=_sph;const near=this.nearR+S*1.2;this.dtl=(this.q.stump||60)+S*3.2;
    const vis=(x,y,z,r)=>{sph.center.set(x,y,z);sph.radius=r;return _f.intersectsSphere(sph);},sh=(x,z,r)=>{const dx=x-focus.x,dz=z-focus.z;return dx*dx+dz*dz<(shR*.9+r)*(shR*.9+r);},nr=(x,z,r)=>{const dx=x-f1.x,dz=z-f1.z;return dx*dx+dz*dz<(r1*1.35+r)*(r1*1.35+r);};
    // three goes, nearest first: things that can shade the ground by the dog, things in the wide shadow map, and the rest
    const B=[[],[],[]],C=[[],[],[]];this.nb=0;
    for(const b of this.b){if(b.top<=0&&!b.dead)continue;const h=b.h/2,s=sh(b.x,b.z,b.r+h);if(!s&&!vis(b.x,h,b.z,b.r+h+3))continue;B[nr(b.x,b.z,b.r+Math.min(b.h,60))?0:s?1:2].push(b);this.nb++;}
    const thr=this.q.small,m=_m,sm=shR*2/900;
    for(const [,c] of this.cells)for(let i=0;i<c.length;i++){const o=c[i],d=Math.hypot(o.x-cx,cy,o.z-cz);if(i===0&&d>1700)break;if(o.wb)continue;const n=nr(o.x,o.z,o.sz);const e_=o.sz/d/((THIN[o.k]||1)*thr);if(e_<1&&!n)continue;o.e_=n||e_>1.25?1:.15+3.4*(e_-1);const s=!THIN[o.k]&&o.sz>sm*3&&sh(o.x,o.z,o.sz);if(!n&&!s&&!vis(o.x,o.sz*.5,o.z,o.sz))continue;o.d_=d;C[n?0:s?1:2].push(o);}
    const far=55+S*2.2;
    for(let g=0;g<3;g++){
      for(const b of B[g]){const d=Math.hypot(b.x-cx,cy>b.h?cy-b.h:0,b.z-cz);this.putBuilding(b,d<near*(b.f==='T'?1.15:1),d);}
      for(const o of C[g]){m.makeRotationY(o.a);m.scale(_v.setScalar(o.s*o.e_));m.setPosition(o.x,o.y||0,o.z);this.bag(o.k).put(m.elements,o.c,o.r);if(o.tree){const k=o.d_>far?o.k+'~':o.k;(this.leaf[k]||(this.leaf[k]=new Bag(k,this.scene,{leaf:true}))).put(m.elements,LC[o.k],o.r);}}
      if(g===0)this._land(m,vis);
      if(g<2)for(const L of[this.bags,this.leaf])for(const k in L)L[k][g?'n1':'n0']=L[k].n;
    }
    for(const k in this.bags)this.bags[k].end();for(const k in this.leaf)this.leaf[k].end();
    for(const M of[this.lod,this.lodH,this.signM]){M.instanceMatrix.needsUpdate=true;M.visible=M.count>0;}this.lodA.needsUpdate=this.hA.needsUpdate=this.hB.needsUpdate=this.sUV.needsUpdate=true;
  }
}
// slim things: gone sooner in the distance, and no shadow far from the dog
const THIN={lamp:1.7,pole:1.7,signal:1.7,bike:1.8,cone:1.8,post:1.5,sign:1.5,bench:1.6,bags:1.8};
const _fl=[1,0],WHT=[1,1,1],_m=new THREE.Matrix4(),_n=new THREE.Matrix4(),_s=new THREE.Matrix4(),_v=new THREE.Vector3(),_pv=new THREE.Matrix4(),_f=new THREE.Frustum(),_sph=new THREE.Sphere();
// the shoreline, the same curve the map was drawn with
function coast(x){return 372-.10*(x-300)+22*Math.sin(x/60)+(x<120?(120-x)*1.35:0);}
// hills [radius, height, x, z, seed, flat top], outside the drawn map; MT is the shrine mountain behind the lake
const MT=[205,92,-868,-30,2.2,1];const HILLS=[];{let s=3;for(let a=1.75;a<5.75;a+=.14){s+=1.7;const r=330+120*Math.sin(s),R=1690+150*Math.sin(s*3)+r*.35;HILLS.push([r,150+75*Math.sin(s*2.3),Math.cos(a)*R,Math.sin(a)*R,s]);}}
const ALLH=[MT,...HILLS];
function hillY(h,x,z){const[r,H,X,Z,s,f]=h,dx=x-X,dz=z-Z,a=Math.atan2(dz,dx),R=r*(1+.05*Math.sin(a*9+s)+.04*Math.sin(a*17+s*2)),k=Math.hypot(dx,dz)/R;if(k>=1)return 0;let t=1-k,e=t*t*(3-2*t)*.45+t*.55,q=f?.10:.42;e+=q*Math.sin(a*5+s)*t*k*k+.45*q*Math.sin(a*11+s*3)*t*k*k;if(f){const m=.80;e=e>m?m+(e-m)*.02:e;}else if(e>.8)e=.8+(e-.8)*.7;return Math.max(0,H*e);}
export function backdrop(scene){ // Mount Fuji and the hills around the plain
  const mk=(r,h,x,z,seed,snow)=>{const g=new THREE.ConeGeometry(r,h,64,24,true).translate(0,h/2,0),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/h,a=Math.atan2(p.getZ(i),p.getX(i)),k=1-y;const R=r*(snow?Math.pow(k,1.75)*.97+.05:k)*(1+.05*Math.sin(a*9+seed+y*5)*k+.04*Math.sin(a*17+seed*2));p.setX(i,Math.cos(a)*R);p.setZ(i,Math.sin(a)*R);if(!snow)p.setY(i,h*(y+.42*Math.sin(a*5+seed)*y*k*k+.2*Math.sin(a*11+seed*3)*y*k*k)*(y>.8?1-(y-.8)*(y-.8)*2.2:1));}g.computeVertexNormals();
    const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({color:snow?'#46587c':'#4d7350',roughness:1}),{key:snow?'fuji':'hill',fColor:snow?`{float a=atan(vWP.z-(${z.toFixed(1)}),vWP.x-(${x.toFixed(1)}));float s=smoothstep(-26.,26.,vWP.y-${(h*.62).toFixed(1)}-38.*sin(a*13.)-18.*sin(a*29.+1.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.),s);}`:`{diffuseColor.rgb*=.7+.5*fbm(vWP.xz*.03);}`}));m.position.set(x,-4,z);m.frustumCulled=false;scene.add(m);};
mk(1700,930,-3300,1180,2,true);for(const h of ALLH){const[r,H,X,Z,sd,f]=h,na=f?120:72,nk=f?44:24,V=[],I=[];for(let k=0;k<=nk;k++)for(let i=0;i<=na;i++){const a=i/na*Math.PI*2,R=r*(1+.05*Math.sin(a*9+sd)+.04*Math.sin(a*17+sd*2))*k/nk,x=X+Math.cos(a)*R,z=Z+Math.sin(a)*R;V.push(x,k===nk?-.6:hillY(h,x,z),z);if(k<nk&&i<na){const j=k*(na+1)+i;I.push(j,j+1,j+na+1,j+1,j+na+2,j+na+1);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);g.computeVertexNormals();if(f)MT.geo=[new Float32Array(V),new Uint32Array(I)];
    const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({roughness:1}),{key:f?'mt':'hill2',fHead:SURF,fColor:`{vec2 p=vWP.xz;vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP)));float st=1.-abs(gn.y);vec3 a=texture(tC,vec3(p/7.,2.)).rgb,b_=texture(tC,vec3(p/47.,2.)).rgb/tM[2],r=texture(tC,vec3(p/11.,13.)).rgb;vec3 gr=mix(a*1.15,vec3(.12,.24,.05),.35)*mix(vec3(1.),b_,.6)*(.7+.6*fbm(p*.02));vec3 c=mix(gr,r*.85,smoothstep(.30,.46,st+.12*fbm(p*.05)));${f?`float pa=abs(vWP.z-(${Z.toFixed(1)}));float on=step(${X.toFixed(1)},vWP.x);c=mix(c,texture(tC,vec3(p/3.,1.)).rgb*(.85+.25*step(.5,fract(vWP.y*1.2))),on*smoothstep(3.3,2.9,pa));c=mix(c,texture(tC,vec3(p/3.,3.)).rgb,smoothstep(${(H*.79).toFixed(1)},${(H*.80).toFixed(1)},vWP.y));`:''}diffuseColor.rgb=c;}`}));m.receiveShadow=true;m.castShadow=!!f;m.frustumCulled=false;scene.add(m);}}
export{MT};
