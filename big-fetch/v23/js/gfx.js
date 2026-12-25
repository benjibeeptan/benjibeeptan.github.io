// Renderer, light, sky, haze and the post pipeline.
import * as THREE from 'three';
export const U = { tS0:{value:null}, tS1:{value:null},            // uniforms shared by every material
  uTime:{value:0}, uTimeC:{value:0}, uSunDir:{value:new THREE.Vector3(.5,.5,.5)}, uSunCol:{value:new THREE.Color()},
  uZen:{value:new THREE.Color()}, uHor:{value:new THREE.Color()}, uGlow:{value:new THREE.Color()},
  uHaze:{value:.0009}, uNight:{value:0}, uCam:{value:new THREE.Vector3()}, uScale:{value:1},
  uWet:{value:.18}, uRain:{value:0}, uStorm:{value:0}, uBolt:{value:0}, uDW:{value:1000}, uHW:{value:640},
  tC:{value:null}, tN:{value:null}, tM:{value:Array.from({length:16},()=>new THREE.Vector3(.5,.5,.5))}, tL:{value:null}, tP:{value:null}, uPV:{value:new THREE.Matrix4()}, uSSR:{value:0}, tD:{value:null}, uAsh:{value:0}, uSmk:{value:0},
};
// Two sun lights share the work: a sharp shadow map round the dog and a wide one for the city.
{const C=THREE.ShaderChunk;const k='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
 if(!C.lights_fragment_begin.includes(k))console.error('three.js light chunk changed');
 C.lights_fragment_begin=C.lights_fragment_begin.replace(k,`{vec2 e_=abs(vDirectionalShadowCoord[0].xy/vDirectionalShadowCoord[0].w-.5);float in_=1.-smoothstep(.42,.49,max(e_.x,e_.y));
		#if UNROLLED_LOOP_INDEX == 0
		directLight.color*=in_;
		#else
		directLight.color*=1.-in_;
		#endif
		#ifdef SUNMASK
		directLight.color*=SUNMASK;
		#endif
		}
		`+k);
 // a wide smooth filter in place of the noisy one
 const a=C.shadowmap_pars_fragment,i=a.indexOf('float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;'),j=a.indexOf(') * 0.2;',i);if(i<0||j<0)console.error('three.js shadow chunk changed');
 else C.shadowmap_pars_fragment=a.slice(0,i)+`shadow=0.;for(int y_=-1;y_<=1;y_++)for(int x_=-1;x_<=1;x_++)shadow+=texture(shadowMap,vec3(shadowCoord.xy+vec2(x_,y_)*radius,shadowCoord.z))*float((2-abs(x_))*(2-abs(y_)));shadow/=16.;`+a.slice(j+8);}
const _sp=new THREE.Vector3();const _ember=new THREE.Color(1.,.42,.13),_soot=new THREE.Color(.62,.44,.40),_storm=new THREE.Color(.34,.40,.50);
const lin = h => new THREE.Color(h);
// afternoon, gold, dusk, night
const KEYS = [
  {t:0,   az:-.62, el:.86, sun:'#fff1d8', si:4.3, hs:'#a9cfff', hg:'#c9b797', hi:1.55, zen:'#1f6fdc', hor:'#bfe2fb', glow:'#fff3d8', haze:.00055, night:0,   ex:.96},
  {t:.38, az:-.95, el:.50, sun:'#ffd9a4', si:4.5, hs:'#a6c4fb', hg:'#cfa883', hi:1.8, zen:'#2f74dc', hor:'#ffe6c4', glow:'#ffd79a', haze:.0005, night:.08, ex:.98},
  {t:.66, az:-1.2, el:.235, sun:'#ffae62', si:4.7, hs:'#8fb0ee', hg:'#b98c78', hi:1.6, zen:'#2a62c4', hor:'#ffc08a', glow:'#ff9340', haze:.0005, night:.5,  ex:1.04},
  {t:1,   az:-1.4, el:.62, sun:'#a9c2ff', si:1.7, hs:'#5f7cf0', hg:'#6a5c98', hi:1.35, zen:'#0b1a50', hor:'#4c62a8', glow:'#d08a80', haze:.0005, night:1,   ex:1.25},
].map(k=>({...k,sun:lin(k.sun),hs:lin(k.hs),hg:lin(k.hg),zen:lin(k.zen),hor:lin(k.hor),glow:lin(k.glow)}));
export const NOISE = /*glsl*/`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
`;
// Photo surfaces: 16 layers of colour, and of normal + roughness. mean colours let a texture tint a paint colour.
export const SURF = /*glsl*/`
uniform highp sampler2DArray tC,tN;uniform vec3 tM[16];uniform sampler2D tL;uniform float uHW,uWet;
uniform sampler2D tD;uniform float uAsh,uDW;vec4 harm(vec2 p){vec2 u=(p+uDW)/(2.*uDW);return texture2D(tD,u)*step(max(abs(u.x-.5),abs(u.y-.5)),.5);}
vec3 lightMap(vec2 p){vec2 u=(p+uHW)/(2.*uHW);vec3 c=texture2D(tL,u).rgb;return c*c*1.6*step(max(abs(u.x-.5),abs(u.y-.5)),.5);}
`;
const SKYFN = /*glsl*/`
uniform vec3 uSunDir,uSunCol,uZen,uHor,uGlow,uCam;uniform float uHaze,uNight,uStorm,uBolt,uSmk;
// the city's own light on its own smoke: fire orange low down, soot overhead
vec3 smkCol(float h){return mix(vec3(.80,.25,.065)*(.55+.25*uNight),mix(vec3(.105,.070,.060),vec3(.050,.040,.042),uNight),pow(smoothstep(-.02,.46,h),.55));}
vec3 skyCol(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,pow(smoothstep(0.,.62,h),.62));
 vec2 a=normalize(d.xz+1e-5),b=normalize(uSunDir.xz);float s=max(dot(a,b),0.);
 c+=uGlow*(.42*pow(s,5.)*exp(-h*5.)+.18*pow(max(dot(d,uSunDir),0.),12.))*(1.-.45*uNight);c=mix(c,mix(vec3(.30,.35,.42),vec3(.13,.16,.21),smoothstep(0.,.7,h))*(1.-.62*uNight),uStorm*.88)+vec3(.55,.62,.85)*uBolt*(.4+.6*h);return mix(c,smkCol(h),uSmk*.72);}
// what a shiny surface sees: sky, a soft skyline and the street
vec3 envCol(vec3 d,float ro){vec3 sk=skyCol(vec3(d.x,abs(d.y)*.98+.02,d.z));float a=atan(d.z,d.x)*13.;float i=floor(a),f=fract(a);float e=.12+ro*.5;float h0=h11(i+3.),h1=h11(i+4.);float h=mix(.05+.34*h0*h0,.05+.34*h1*h1,smoothstep(1.-e,1.,f));float k=smoothstep(h+.012+ro*.25,h-.012-ro*.25,d.y);
 float w=step(.35,fract(d.y*46.))*step(.3,fract(a*7.))*(1.-smoothstep(.0,.35,ro));vec3 bl=mix(uHor*.42,vec3(.40,.36,.33)*(.35+.65*length(uSunCol)*.6)*(1.-.75*uNight),.55)*(.75+.5*h0);bl+=vec3(1.,.72,.40)*w*uNight*step(.45,h21(vec2(i,floor(d.y*46.))))*1.1;bl=mix(bl,bl*.6,w*(1.-uNight)*.6);
 vec3 c=mix(sk,bl,k);vec3 g=mix(vec3(.20,.195,.19),uHor*.3,.3)*(1.-.7*uNight);return mix(c,g,smoothstep(.02+ro*.2,-.10-ro*.2,d.y));}
float cloudSh(vec3 w){vec2 p=w.xz*.0042+uTimeC*vec2(.006,.003);float n=vn(p)*.62+vn(p*2.3+9.)*.38;return mix(1.,mix(.42,1.,smoothstep(.36,.60,n)),1.-uNight*.8)*(1.-.80*uStorm);}
vec3 haze(vec3 c,vec3 wp){vec3 v=wp-uCam;float d=length(v);float f=1.-exp(-pow(d*uHaze*(1.+.6*uStorm+.75*uSmk),1.25));f*=mix(1.,.55,smoothstep(0.,260.,wp.y));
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
    s.fragmentShader = 'varying vec3 vWP;\nuniform float uTimeC;\n#define SUNMASK cloudSh(vWP)\nvec3 nO_=vec3(0.);float rg_=-1.;\n' + NOISE + SKYFN + '\n' + s.fragmentShader.replace('#include <common>','#include <common>\n'+(o.fHead||''));
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float ao_=1.; vec3 glow_=vec3(0.);\n' + (o.fColor||''));
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(rg_>=0.)roughnessFactor=rg_;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+nO_);');
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse*=ao_;reflectedLight.indirectSpecular*=ao_;reflectedLight.directDiffuse*=mix(.72,1.,ao_);\n` + (o.fLight||''));
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=glow_;\n' + (o.fOut||'') + 'outgoingLight=haze(outgoingLight,vWP);\n#include <opaque_fragment>');
  };
  mat.customProgramCacheKey = () => o.key || 'p';
  return mat;
}
// swaps a not-a-number or infinite value for black. The bits are tested because some graphics drivers optimise isnan() away
const FIX='bool ok1(float x){return (floatBitsToUint(x)&0x7f800000u)!=0x7f800000u;}vec3 fix(vec3 c){return vec3(ok1(c.r)?max(c.r,0.):0.,ok1(c.g)?max(c.g,0.):0.,ok1(c.b)?max(c.b,0.):0.);}';
export class Gfx {
  constructor(canvas, q) {
    this.q = q;
    const r = this.r = new THREE.WebGLRenderer({canvas, antialias:false, powerPreference:'high-performance', preserveDrawingBuffer:!!q.keep});
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset=false;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50,1,.05,4000);
    const s = this.sun = new THREE.DirectionalLight(0xffffff,3); s.castShadow = true; s.shadow.mapSize.set(q.shadow,q.shadow); s.shadow.radius = 1.7; this.scene.add(s, s.target);s.shadow.camera.userData.near=1;const s2=this.sun2=new THREE.DirectionalLight(0xffffff,3);s2.castShadow=true;s2.shadow.mapSize.set(q.shadow,q.shadow);s2.shadow.radius=1.35;this.scene.add(s2,s2.target);
    this.hemi = new THREE.HemisphereLight(0xffffff,0x888888,1); this.scene.add(this.hemi);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1,48,24), new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:U,
      vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.);gl_Position=p;}`,
      fragmentShader:`varying vec3 d;uniform sampler2D tS0,tS1;uniform float uTime,uTimeC;${NOISE}${SKYFN}
      void main(){vec3 n=normalize(d);vec3 c=skyCol(n);float sd=dot(n,uSunDir);
       float k=0.;if(n.y>0.){
        // thin high streaks, then the baked cloud banks (turned with the sun, so their light always fits), then the storm lid
        vec2 p=n.xz/(n.y+.14)*1.05+uTime*.0035;vec2 q=p*vec2(1.,.55)+vec2(fbm(p*1.7),fbm(p*1.7+7.))*.45;float f=fbm(q*1.3)+.18*fbm(q*6.5)-.09;float ci=smoothstep(.46,.86,f)*.55*smoothstep(.10,.38,n.y)*(1.-uStorm);
        c=mix(c,mix(uSunCol*.40+uHor*.62,uSunCol*.7,pow(max(sd,0.),8.)),ci);k=ci;
        float el=asin(clamp(n.y,0.,1.))/1.5708,v=1.-pow(el,.625),az=(atan(n.z,n.x)-atan(uSunDir.z,uSunDir.x))/6.28319;vec2 e=vec2(fract(az),v);vec2 gx=dFdx(e),gy=dFdy(e);gx.x-=floor(gx.x+.5);gy.x-=floor(gy.x+.5);
        e+=(vec2(vn(e*vec2(90.,40.)+uTime*.05),vn(e*vec2(90.,40.)+40.-uTime*.04))-.5)*vec2(.0016,.004);
        vec4 a=textureGrad(tS0,e,gx,gy);float low=smoothstep(.55,.25,uSunDir.y);
        vec3 lit=uSunCol*mix(.92,1.05,low)*mix(a.g,a.b,low),amb=(uZen*.55+uHor*.42)*(.50+.55*a.g)+uGlow*.10*low;vec3 cc=lit*(1.-.25*uNight)+amb;cc=mix(cc,skyCol(vec3(n.x,.03,n.z)),(1.-smoothstep(.0,.16,n.y))*.42);float ca=a.r*(1.-uStorm*.9);c=mix(c,cc,ca);k=max(k,ca);
        if(uStorm>.01){vec4 st=textureGrad(tS1,vec2(fract(e.x+uTime*.0012),e.y),gx,gy);vec3 sc=mix(vec3(.075,.092,.125),vec3(.52,.57,.66),pow(st.g*1.25,1.1))*(1.-.42*uNight)+uSunCol*.16*st.b*low;sc+=vec3(.75,.82,1.1)*uBolt*(.25+2.2*st.g);sc=mix(sc,skyCol(vec3(n.x,.03,n.z)),(1.-smoothstep(.0,.13,n.y))*.6);float sa=smoothstep(0.,.55,uStorm)*(.55+.45*st.r);c=mix(c,sc,sa);k=max(k,sa);}
        // smoke from a burning city: it thickens with every fire, rolls slowly and glows underneath
        if(uSmk>.01){vec2 m=n.xz/(n.y+.20)*.9+vec2(uTime*.010,uTime*.004);float w=fbm(m*1.1);float f1=fbm(m*1.5+w*1.7),f2=fbm(m*4.2+f1*2.+uTime*.012);float g=f1*.72+f2*.34;float s=smoothstep(.70-.46*uSmk,.92-.40*uSmk,g+.22*(1.-n.y));float bel=smoothstep(.35,.85,f2+.25*(f1-.45));float lo=pow(max(1.-n.y,0.),3.2);vec3 mc=mix(vec3(.028,.022,.023),vec3(.115,.088,.082),bel*(1.-.5*uNight))+vec3(.95,.23,.04)*lo*lo*(.10+1.0*bel*bel)*(.55+.45*uNight);mc+=vec3(.6,.65,.9)*uBolt*(.2+bel);mc=mix(mc,skyCol(vec3(n.x,.03,n.z)),(1.-smoothstep(.0,.11,n.y))*.55);s*=min(1.,uSmk*1.6);c=mix(c,mc,s*.94);k=max(k,s);}
        vec2 sp=n.xz/(n.y+.35)*70.;vec2 id=floor(sp);float st=h21(id);vec2 o=fract(sp)-.5-(vec2(h21(id+3.),h21(id+7.))-.5)*.6;c+=(1.-k)*smoothstep(.955,1.,st)*smoothstep(.10,.0,length(o))*uNight*uNight*(1.2+.8*sin(uTime*2.+st*400.));}
       c+=uSunCol*smoothstep(.99955,.9998,sd)*mix(14.,3.,uNight)*(1.-uStorm)*(1.-.85*uSmk);gl_FragColor=vec4(c,1.);}`}));
    this.sky.frustumCulled=false; this.sky.renderOrder=-1000; this.scene.add(this.sky);
    this._post(); this.shake=0; this.blur=0; this.flash=0; this.day(0);
  }
  day(t) {
    let i=0; while(i<KEYS.length-2 && t>KEYS[i+1].t) i++;
    const a=KEYS[i],b=KEYS[i+1],k=THREE.MathUtils.smoothstep(t,a.t,b.t), m=(x)=>a[x]+(b[x]-a[x])*k, c=(u,x)=>u.copy(a[x]).lerp(b[x],k);
    const az=m('az')+Math.PI*.5, el=m('el'); U.uSunDir.value.set(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).normalize();
    c(U.uSunCol.value,'sun');c(U.uZen.value,'zen');c(U.uHor.value,'hor');c(U.uGlow.value,'glow');U.uHaze.value=m('haze')*(1+.45*U.uAsh.value);U.uNight.value=m('night');
    const wx=U.uStorm.value;for(const l of[this.sun,this.sun2]){l.color.copy(U.uSunCol.value);l.intensity=m('si');}c(this.hemi.color,'hs');c(this.hemi.groundColor,'hg');this.hemi.intensity=m('hi')*(1+.25*wx)+U.uBolt.value*5;if(wx){this.hemi.color.lerp(_storm,wx*.6);this.hemi.groundColor.lerp(_storm,wx*.45);}this.ex=m('ex')*(1+.12*wx);const sk=U.uSmk.value;if(sk){for(const l of[this.sun,this.sun2]){l.intensity*=1-.3*sk;l.color.lerp(_ember,sk*.35);}this.hemi.groundColor.lerp(_ember,sk*.55);this.hemi.color.lerp(_soot,sk*.35);this.hemi.intensity*=1+.12*sk;}
  }
  shadowAt(p, r, p1, r1) {this._shad(this.sun,p1,r1);const f=this.sun2.shadow;f.autoUpdate=false;this.shN=(this.shN||0)+1;if(this.shN>=(r<45?2:3)||!this.shR||Math.abs(r/this.shR-1)>.2){this.shN=0;this.shR=r;f.needsUpdate=true;this._shad(this.sun2,p,r);}}
  _shad(s, p, r) { // p: focus, r: half-width; snapped so edges do not crawl
    const c=s.shadow.camera; const R=Math.pow(2,Math.ceil(Math.log2(r)*4)/4);
    if(c.right!==R){c.left=c.bottom=-R;c.right=c.top=R;c.near=1;c.far=R*8+700;c.updateProjectionMatrix();s.shadow.normalBias=R*2/this.q.shadow*1.6;s.shadow.bias=-.0004;}
    const d=U.uSunDir.value, tx=R*2/this.q.shadow, right=new THREE.Vector3(0,1,0).cross(d).normalize(), up=new THREE.Vector3().crossVectors(d,right);
    const x=Math.round(p.dot(right)/tx)*tx, y=Math.round(p.dot(up)/tx)*tx, z=p.dot(d);
    s.target.position.set(0,0,0).addScaledVector(right,x).addScaledVector(up,y).addScaledVector(d,z); s.position.copy(s.target.position).addScaledVector(d,R*4+400);
  }
  _post() {
    this.fs = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)));
    this.fs.frustumCulled=false; this.fscene=new THREE.Scene(); this.fscene.add(this.fs); this.ocam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
    const M=(f,u)=>new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;'+FIX+f});
    this.mDown=M(`uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;vec3 s=min(fix(texture2D(t,v+o*px).rgb),vec3(24.));if(first>.5){float l=max(s.r,max(s.g,s.b));s*=smoothstep(1.05,2.6,l);}c+=s;}gl_FragColor=vec4(c*.25,1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
    this.mUp=M(`uniform sampler2D t,b;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)*2.-1.;c+=texture2D(t,v+o*px).rgb*2.;c+=texture2D(t,v+(i<2?vec2(o.x,0.):vec2(0.,o.x))*px*1.6).rgb;}gl_FragColor=vec4(c/16.*.9+texture2D(b,v).rgb,1.);}`,{t:{value:null},b:{value:null},px:{value:new THREE.Vector2()}});
    // half-size copy of the frame with distance in alpha: feeds shading in the corners, sun shafts and next frame's reflections
    this.mHist=M(`uniform sampler2D t;uniform highp sampler2D z;uniform float n,f;void main(){float d=texture2D(z,v).r;float q=2.*n*f/(f+n-(d*2.-1.)*(f-n));gl_FragColor=vec4(min(fix(texture2D(t,v).rgb),vec3(20.)),ok1(q)?q:f);}`,{t:{value:null},z:{value:null},n:{value:.1},f:{value:1000}});
    this.mAO=M(`uniform sampler2D t;uniform vec2 px,tan_;uniform float rad;
      vec3 P(vec2 u){return vec3((u*2.-1.)*tan_,1.)*texture2D(t,u).a;}
      void main(){vec3 p=P(v);if(p.z>900.){gl_FragColor=vec4(1.);return;}vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;
       ivec2 g=ivec2(gl_FragCoord.xy)&3;float ph=float((g.x*5+g.y*7+g.x*g.y*3)&15)/16.;float R=(rad+p.z*.018);float sr=min(R/p.z/tan_.y*.5,.16);float o=0.;
       for(int i=0;i<12;i++){float k=(float(i)+.5+ph*.5)/12.,an=(float(i)+ph)*2.39996;vec2 q=vec2(cos(an),sin(an))*sr*k;q.x*=tan_.y/tan_.x;vec3 e=P(v+q)-p;float l2=dot(e,e);float c_=max(dot(e,n)-.02*R-.002*p.z,0.);o+=c_/(sqrt(l2)+1e-4)*smoothstep(1.,.2,sqrt(l2)/(R*1.4));}
       float ao=clamp(1.-o/12.*2.6,0.,1.);gl_FragColor=vec4(vec3(mix(ao,1.,smoothstep(350.,900.,p.z))),1.);}`,{t:{value:null},px:{value:new THREE.Vector2()},tan_:{value:new THREE.Vector2()},rad:{value:.3}});
    this.mAOb=M(`uniform sampler2D t,h;uniform vec2 px;void main(){float z=texture2D(h,v).a,s=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=v+(vec2(x,y)+.5)*px;float q=texture2D(h,u).a,k=1./(1.+abs(q-z)/(z*.02+.02)*4.);s+=texture2D(t,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,{t:{value:null},h:{value:null},px:{value:new THREE.Vector2()}});
    this.mRay=M(`uniform sampler2D t;uniform vec2 sp;uniform float asp;void main(){vec2 d=(sp-v)/28.;vec2 u=v;float s=0.,w=1.,tw=0.;for(int i=0;i<28;i++){vec4 c=texture2D(t,u);s+=smoothstep(900.,2500.,c.a)*min(dot(c.rgb,vec3(.33)),3.)*w;tw+=w;w*=.955;u+=d;}vec2 q=(v-sp)*vec2(asp,1.);gl_FragColor=vec4(vec3(s/tw*exp(-dot(q,q)*1.1)),1.);}`,{t:{value:null},sp:{value:new THREE.Vector2()},asp:{value:1}});
    this.mOut=M(`uniform sampler2D ao,ray;uniform vec3 rc;uniform float rk;uniform sampler2D t,b;uniform float ex,blur,flash,time,night,asp;
      vec3 agx(vec3 c){ // Narkowicz-style filmic with a gentle shoulder
        c*=.62;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;vec3 c;if(blur>.003){c=vec3(0.);float n=h(gl_FragCoord.xy);for(int i=0;i<8;i++){float k=1.-blur*.16*dot(d,d)*4.*(float(i)+n)/8.;c+=fix(texture2D(t,.5+d*k).rgb);}c/=8.;}else c=fix(texture2D(t,v).rgb);
      float A=clamp(texture2D(ao,v).r,0.,1.);c*=mix(vec3(A*A*.55+A*.45),vec3(1.),smoothstep(1.2,4.,dot(c,vec3(.33))))*vec3(1.);c=fix(c+rc*texture2D(ray,v).r*rk);
      c+=texture2D(b,v).rgb*.26;c*=ex;c=agx(c);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.17);c=mix(c,c*c*(3.-2.*c),.30);
      c*=1.-dot(d*vec2(min(asp,1.6),1.),d*vec2(min(asp,1.6),1.))*.24;c+=flash;c=clamp(c,0.,1.);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));c+=(h(gl_FragCoord.xy+fract(time))-.5)/255.;gl_FragColor=vec4(c,1.);}`,
      {ao:{value:null},ray:{value:null},rc:{value:new THREE.Vector3()},rk:{value:0},t:{value:null},b:{value:null},ex:{value:1},blur:{value:0},flash:{value:0},time:{value:0},night:{value:0},asp:{value:1}});
  }
  size(w,h,pr) {
    this.r.setPixelRatio(1); const W=this.W=Math.max(2,Math.round(w*pr)),H=this.H=Math.max(2,Math.round(h*pr)); this.r.setSize(W,H,false); this.cam.aspect=w/h; this.cam.updateProjectionMatrix();
    (this.rts||[]).forEach(x=>x.dispose()); const o={type:THREE.HalfFloatType,depthBuffer:false,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter};
    this.main=new THREE.WebGLRenderTarget(W,H,{...o,depthBuffer:true,samples:this.q.msaa,depthTexture:new THREE.DepthTexture(W,H,THREE.UnsignedIntType)});
    const hw=Math.max(2,W>>1),hh=Math.max(2,H>>1),near={minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};this.hist=[0,1].map(()=>new THREE.WebGLRenderTarget(hw,hh,o));this.aoA=new THREE.WebGLRenderTarget(hw,hh,{...o,type:THREE.UnsignedByteType,...near});this.aoB=new THREE.WebGLRenderTarget(hw,hh,{...o,type:THREE.UnsignedByteType});this.rayT=new THREE.WebGLRenderTarget(Math.max(2,W>>2),Math.max(2,H>>2),{...o}); this.d=[];this.u=[];let a=W,b=H;
    for(let i=0;i<this.q.bloom;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);this.d.push(new THREE.WebGLRenderTarget(a,b,o));this.u.push(new THREE.WebGLRenderTarget(a,b,o));}
    this.rts=[this.main,...this.hist,this.aoA,this.aoB,this.rayT,...this.d,...this.u];U.uSSR.value=0;
  }
  pass(m,to){this.fs.material=m;this.r.setRenderTarget(to);this.r.render(this.fscene,this.ocam);}
  render(t) {
    U.uTime.value=U.uTimeC.value=t; U.uCam.value.copy(this.cam.position); const r=this.r,cam=this.cam; r.info.reset(); U.tP.value=this.hist[0].texture; r.setRenderTarget(this.main); r.render(this.scene,cam);
    r.shadowMap.autoUpdate=false; let src=this.main;
    {const h=this.hist[1],u=this.mHist.uniforms;u.t.value=this.main.texture;u.z.value=this.main.depthTexture;u.n.value=cam.near;u.f.value=cam.far;U.tP.value=null;this.pass(this.mHist,h);this.hist.reverse();U.uPV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);U.uSSR.value=this.q.ssr&&!this.q.dull?1:0;
      const ty=Math.tan(cam.fov*Math.PI/360),a=this.mAO.uniforms;a.t.value=h.texture;a.px.value.set(1/h.width,1/h.height);a.tan_.value.set(ty*cam.aspect,ty);a.rad.value=.10*(this.S||1);this.pass(this.mAO,this.aoA);const b=this.mAOb.uniforms;b.t.value=this.aoA.texture;b.h.value=h.texture;b.px.value.copy(a.px.value);this.pass(this.mAOb,this.aoB);
      const sp=_sp.copy(U.uSunDir.value).multiplyScalar(1000).add(cam.position).project(cam),q=this.mRay.uniforms,o=this.mOut.uniforms;const on=sp.z<1?Math.max(0,1.35-Math.max(Math.abs(sp.x),Math.abs(sp.y))*.62):0;o.rk.value=on*(.30+.35*U.uNight.value*(1-U.uNight.value)*4)*(1-U.uStorm.value);if(on>0){q.t.value=h.texture;q.sp.value.set(sp.x*.5+.5,sp.y*.5+.5);q.asp.value=cam.aspect;this.pass(this.mRay,this.rayT);}o.ao.value=this.aoB.texture;o.ray.value=this.rayT.texture;o.rc.value.set(U.uSunCol.value.r,U.uSunCol.value.g,U.uSunCol.value.b);}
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
