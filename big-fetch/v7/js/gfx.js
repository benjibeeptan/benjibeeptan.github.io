// Renderer, light, sky, haze and the post pipeline.
import * as THREE from 'three';
export const U = {            // uniforms shared by every material
  uTime:{value:0}, uSunDir:{value:new THREE.Vector3(.5,.5,.5)}, uSunCol:{value:new THREE.Color()},
  uZen:{value:new THREE.Color()}, uHor:{value:new THREE.Color()}, uGlow:{value:new THREE.Color()},
  uHaze:{value:.0009}, uNight:{value:0}, uCam:{value:new THREE.Vector3()}, uScale:{value:1},
};
const lin = h => new THREE.Color(h);
// afternoon, gold, dusk, night
const KEYS = [
  {t:0,   az:-.62, el:.80, sun:'#ffeccb', si:3.4, hs:'#bcdcff', hg:'#d8bd98', hi:2.15, zen:'#2f7ad6', hor:'#c4e4f4', glow:'#fff0cf', haze:.00065, night:0,   ex:.98},
  {t:.38, az:-.95, el:.44, sun:'#ffcf94', si:3.6, hs:'#b4c8f4', hg:'#d6a985', hi:1.9, zen:'#3f74c8', hor:'#ffe0bc', glow:'#ffcf90', haze:.0007, night:.12, ex:1.0},
  {t:.66, az:-1.2, el:.20, sun:'#ff9a5e', si:3.2, hs:'#9d9fe6', hg:'#b98088', hi:1.6, zen:'#3b4ea6', hor:'#f7a68c', glow:'#ff8a50', haze:.00075, night:.55,  ex:1.04},
  {t:1,   az:-1.4, el:.60, sun:'#9db8ff', si:1.5, hs:'#6d84e0', hg:'#6a5c98', hi:1.5, zen:'#101a52', hor:'#5d58a8', glow:'#b8709a', haze:.0008, night:1,   ex:1.2},
].map(k=>({...k,sun:lin(k.sun),hs:lin(k.hs),hg:lin(k.hg),zen:lin(k.zen),hor:lin(k.hor),glow:lin(k.glow)}));
export const NOISE = /*glsl*/`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;
const SKYFN = /*glsl*/`
uniform vec3 uSunDir,uSunCol,uZen,uHor,uGlow,uCam;uniform float uHaze,uNight;
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62));
 vec2 a=normalize(d.xz+1e-5),b=normalize(uSunDir.xz);float s=max(dot(a,b),0.);
 c+=uGlow*(.42*pow(s,5.)*exp(-h*5.)+.18*pow(max(dot(d,uSunDir),0.),12.))*(1.-.45*uNight);return c;}
vec3 haze(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);float f=1.-exp(-pow(d*uHaze,1.25));f*=mix(1.,.55,smoothstep(0.,260.,wp.y));
 return mix(c,skyCol(normalize(vec3(v.x,max(v.y,0.)*.25+d*.02,v.z))),clamp(f,0.,.97));}
`;
// inject shared haze and AO into a built-in material
export function patch(mat, o={}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms||{});
    s.vertexShader = 'varying vec3 vWP;\n' + (o.vHead||'') + '\n' + s.vertexShader;
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vBody||''));
    if (o.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + o.vNormal);
    s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', `{vec4 w_=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w_=instanceMatrix*w_;
      #endif
      vWP=(modelMatrix*w_).xyz;}` + (o.vTail||''));
    s.fragmentShader = 'varying vec3 vWP;\n' + NOISE + SKYFN + (o.fHead||'') + '\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float ao_=1.; vec3 glow_=vec3(0.);\n' + (o.fColor||''));
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_;reflectedLight.directDiffuse*=mix(.72,1.,ao_);\n` + (o.fLight||''));
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=glow_;\n' + (o.fOut||'') + 'outgoingLight=haze(outgoingLight,vWP);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => o.key || 'p';
  return mat;
}
export class Gfx {
  constructor(canvas, q) {
    this.q = q;
    const r = this.r = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance', preserveDrawingBuffer:!!q.keep});
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset=false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50,1,.05,4000);
    const s = this.sun = new THREE.DirectionalLight(0xffffff,3); s.castShadow = true; s.shadow.mapSize.set(q.shadow,q.shadow); s.shadow.radius = 2.2; this.scene.add(s, s.target);
    this.hemi = new THREE.HemisphereLight(0xffffff,0x888888,1); this.scene.add(this.hemi);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1,48,24), new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:U,
      vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p;}`,
      fragmentShader:`varying vec3 d;uniform float uTime;${NOISE}${SKYFN}
      void main(){vec3 n=normalize(d);vec3 c=skyCol(n);float sd=dot(n,uSunDir);
       if(n.y>0.){vec2 p=n.xz/(n.y+.16);float f=fbm(p*1.25+uTime*.004),g=fbm(p*1.25+uSunDir.xz*.16+uTime*.004);float k=smoothstep(.50,.72,f);
        vec3 lit=mix(uHor*.62+uZen*.25,uSunCol*.42+uHor*.62,clamp(.55+(f-g)*5.,0.,1.));c=mix(c,lit,k*.85*smoothstep(.02,.22,n.y));
        vec2 sp=n.xz/(n.y+.35)*70.;vec2 id=floor(sp);float st=h21(id);vec2 o=fract(sp)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;c+=(1.-k)*smoothstep(.955,1.,st)*smoothstep(.10,.0,length(o))*uNight*uNight*(1.2+.8*sin(uTime*2.+st*400.));}
       c+=uSunCol*smoothstep(.99955,.9998,sd)*mix(14.,3.,uNight);gl_FragColor=vec4(c,1.);}`}));
    this.sky.frustumCulled=false; this.sky.renderOrder=-1000; this.scene.add(this.sky);
    this._post(); this.shake=0; this.blur=0; this.flash=0; this.day(0);
  }
  day(t) {
    let i=0; while(i<KEYS.length-2 && t>KEYS[i+1].t) i++;
    const a=KEYS[i],b=KEYS[i+1],k=THREE.MathUtils.smoothstep(t,a.t,b.t), m=(x)=>a[x]+(b[x]-a[x])*k, c=(u,x)=>u.copy(a[x]).lerp(b[x],k);
    const az=m('az')+Math.PI*.5, el=m('el'); U.uSunDir.value.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).normalize();
    c(U.uSunCol.value,'sun');c(U.uZen.value,'zen');c(U.uHor.value,'hor');c(U.uGlow.value,'glow');U.uHaze.value=m('haze');U.uNight.value=m('night');
    this.sun.color.copy(U.uSunCol.value);this.sun.intensity=m('si');c(this.hemi.color,'hs');c(this.hemi.groundColor,'hg');this.hemi.intensity=m('hi');this.ex=m('ex');
  }
  shadowAt(p, r) { // p: focus, r: half-width; snapped so edges do not crawl
    const s=this.sun, c=s.shadow.camera; const R=Math.pow(2,Math.ceil(Math.log2(r)*4)/4);
    if(c.right!==R){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=R*8+400;c.updateProjectionMatrix();s.shadow.normalBias=R*2/this.q.shadow*1.6;s.shadow.bias=-.0004;}
    const d=U.uSunDir.value, tx=R*2/this.q.shadow, right=new THREE.Vector3(0,1,0).cross(d).normalize(), up=new THREE.Vector3().crossVectors(d,right);
    const x=Math.round(p.dot(right)/tx)*tx, y=Math.round(p.dot(up)/tx)*tx, z=p.dot(d);
    s.target.position.set(0,0,0).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(d,z); s.position.copy(s.target.position).addScaledVector(d,R*4+200);
  }
  _post() {
    this.fs = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)));
    this.fs.frustumCulled=false; this.fscene=new THREE.Scene(); this.fscene.add(this.fs); this.ocam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const M=(f,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+f});
    this.mDown=M(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;vec3 s=min(texture2D(t,v+o*px).rgb,vec3(24.));if(first>.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(1.05,2.6,l);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
    this.mUp=M(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=texture2D(t,v+o*px).rgb*2.;c+=texture2D(t,v+(i<2?vec2(o.x,0.):vec2(0.,o.x))*px*1.6).rgb;}gl_FragColor=vec4(c/16.*.9+texture2D(b,v).rgb,1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()}});
    this.mOut=M(`uniform sampler2D t,b;uniform float ex,blur,flash,time,night,asp;
      vec3 agx(vec3 c){ // Narkowicz-style filmic with a gentle shoulder
        c*=.62;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;vec3 c;if(blur>.003){c=vec3(0.);float n=h(gl_FragCoord.xy);for(int i=0;i<8;i++){float k=1.-blur*.16*dot(d,d)*4.*(float(i)+n)/8.;c+=texture2D(t,.5+d*k).rgb;}c/=8.;}else c=texture2D(t,v).rgb;
      c+=texture2D(b,v).rgb*.32;c*=ex;c=agx(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16);c=mix(c,c*c*(3.-2.*c),.22);
      c+=vec3(.010,.004,.016)*(1.-l);c*=1.-dot(d*vec2(min(asp,1.6),1.),d*vec2(min(asp,1.6),1.))*.34;c+=flash;c=clamp(c,0.,1.);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(time))-.5)/200.;gl_FragColor=vec4(c,1.);}`,
      {t:{value:null},b:{value:null},ex:{value:1},blur:{value:0},flash:{value:0},time:{value:0},night:{value:0},asp:{value:1}});
  }
  size(w,h,pr) {
    this.r.setPixelRatio(1); const W=this.W=Math.max(2,Math.round(w*pr)),H=this.H=Math.max(2,Math.round(h*pr)); this.r.setSize(W,H,false); this.cam.aspect=w/h; this.cam.updateProjectionMatrix();
    (this.rts||[]).forEach(x=>x.dispose()); const o={type:THREE.HalfFloatType,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter};
    this.main=new THREE.WebGLRenderTarget(W,H,{...o,depthBuffer:true,samples:this.q.msaa}); this.d=[];this.u=[];let a=W,b=H;
    for(let i=0;i<this.q.bloom;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.d.push(new THREE.WebGLRenderTarget(a,b,o));this.u.push(new THREE.WebGLRenderTarget(a,b,o));}
    this.rts=[this.main,...this.d,...this.u];
  }
  pass(m,to){this.fs.material=m;this.r.setRenderTarget(to);this.r.render(this.fscene,this.ocam);}
  render(t) {
    U.uTime.value=t; U.uCam.value.copy(this.cam.position); const r=this.r; r.info.reset(); r.setRenderTarget(this.main); r.render(this.scene,this.cam);
    r.shadowMap.autoUpdate=false; let src=this.main;
    this.d.forEach((x,i)=>{const u=this.mDown.uniforms;u.t.value=src.texture;u.px.value.set(.5/src.width,.5/src.height).multiplyScalar(1);u.first.value=i?0:1;this.pass(this.mDown,x);src=x;});
    let up=this.d[this.d.length-1]; for(let i=this.d.length-2;i>=0;i--){const u=this.mUp.uniforms;u.t.value=up.texture;u.b.value=this.d[i].texture;u.px.value.set(1/up.width,1/up.height);this.pass(this.mUp,this.u[i]);up=this.u[i];}
    const o=this.mOut.uniforms;o.t.value=this.main.texture;o.b.value=up.texture;o.ex.value=this.ex;o.blur.value=this.blur;o.flash.value=this.flash;o.time.value=t;o.asp.value=this.W/this.H;this.pass(this.mOut,null);
    r.shadowMap.autoUpdate=true;
  }
}
export const unb64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
export function geo(o){ // unpack a mesh written by blender/pack.py
  const g=new THREE.BufferGeometry(),q=unb64(o.p,Uint16Array),p=new Float32Array(o.n*3);
  for(let i=0;i<o.n;i++)for(let k=0;k<3;k++)p[i*3+k]=o.lo[k]+q[i*4+k]/65535*o.s[k];
  g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(unb64(o.nn,Int8Array),4,true));
  if(o.c)g.setAttribute('col',new THREE.BufferAttribute(unb64(o.c,Uint8Array),4,true));
  if(o.m)g.setAttribute('mid',new THREE.BufferAttribute(unb64(o.m,Uint8Array),1,false));
  g.setIndex(new THREE.BufferAttribute(unb64(o.i,o.big?Uint32Array:Uint16Array),1));return g;}
