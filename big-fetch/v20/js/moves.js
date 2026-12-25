// The dog's small acting library. A move is a few curves laid over whatever the legs are already doing, so any of them can play while walking,
// carrying or swimming. Each one is also played mirrored, stronger or softer, faster or slower, and two or three can overlap.
// Curves: [time,value, time,value, …] over 0..1, or {a:size,f:waves over the move,p:phase} which fades in and out.
// y,x,z,p,r,w root up, side, forward, pitch (nose down +), roll, turn | hp hy hips | cp cy chest | np ny nr neck | dp dy dr head (dp down +)
// j jaw | t tail up(+)/tucked(-) | ts tail side | g extra wag | el er ears back(+)/forward(-) | s sit | l lie flat | to tongue
// A0..A3 paw up, B0..B3 paw forward, C0..C3 paw out; 0 back left, 1 back right, 2 front left, 3 front right
const o=(a,f,p=0)=>({a,f,p}),H=(v,a=.2,b=.8)=>[0,0,a,v,b,v,1,0],BUMP=(v,m=.4)=>[0,0,m,v,1,0];
export const MOVES={
  // --- standing about
  lookL:[1.7,{ny:H(.5),dy:H(.45),el:BUMP(-.2),er:BUMP(.2)}],
  lookAround:[3.2,{ny:[0,0,.18,.5,.4,.5,.58,-.5,.82,-.5,1,0],dy:[0,0,.2,.4,.4,.4,.62,-.45,.82,-.45,1,0],dp:o(.06,3)}],
  tilt:[1.5,{dr:H(.42,.16,.84),nr:H(.12),el:H(-.25),er:H(-.25)},'wide'],
  tiltTwice:[2.3,{dr:[0,0,.12,.4,.42,.4,.55,-.42,.86,-.42,1,0],el:H(-.2),er:H(-.2)},'wide'],
  sniffGround:[2.6,{np:H(.62,.18,.85),dp:H(.42,.18,.85),cp:H(.16),y:H(-.07),ny:o(.16,2.5),dy:o(.10,14),A2:o(.02,3)}],
  sniffAir:[1.9,{np:H(-.35),dp:[0,0,.2,-.35,.35,-.22,.45,-.38,.6,-.22,.72,-.38,1,0],el:H(-.2),er:H(-.2)},'joy'],
  shakeOff:[1.25,{r:o(.20,7),dr:o(.62,7,1.2),nr:o(.2,7,.8),hy:o(.2,7,2.4),y:H(-.05),el:o(.7,7,.5),er:o(.7,7,2.2),ts:o(.8,7,3),C0:H(.1),C1:H(.1),C2:H(.1),C3:H(.1)},'joy'],
  scratchEar:[2.4,{s:H(1,.18,.86),dr:H(.42,.22,.82),ny:H(.28),A0:[0,0,.2,.62,.8,.62,1,0],B0:[0,0,.2,.42,.8,.42,1,0],y:o(.012,16),dp:H(.15),r:H(.12)},'joy',{osc:['B0',.10,17]}],
  playBow:[1.9,{y:H(-.13,.2,.8),p:H(.44,.2,.8),np:H(-.55,.2,.8),dp:H(-.15),t:H(.2),g:H(1),B2:H(.24),B3:H(.24),j:H(.35)},'joy'],
  stretchBack:[2.2,{y:H(-.05),p:H(-.16),B0:H(-.24,.3,.7),B1:H(-.16,.4,.8),np:H(-.35),dp:H(-.3),j:BUMP(.7,.6)},'sleep'],
  yawn:[1.9,{j:[0,0,.3,.9,.62,1,.8,.1,1,0],dp:[0,0,.35,-.45,.65,-.4,1,0],np:BUMP(-.15,.5),el:H(.6),er:H(.6),to:H(1)},'sleep'],
  sitDown:[3.2,{s:H(1,.12,.9),dy:o(.25,1.2),g:H(.5)}],
  begUp:[2.2,{s:H(1,.12,.9),p:H(-.42,.2,.82),A2:H(.48,.2,.82),A3:H(.48,.2,.82),B2:H(.08),B3:H(.08),y:H(.04),dp:H(.35),j:H(.3)},'wide',{osc:['A2',.05,6]}],
  pawWave:[1.7,{s:H(1,.12,.9),A2:H(.55,.2,.82),B2:H(.2,.2,.82),dr:H(-.22)},'joy',{osc:['A2',.09,7]}],
  pawTap:[1.1,{A2:[0,0,.2,.16,.35,0,.5,.16,.65,0,.8,.16,1,0],B2:H(.12),dp:H(.25),np:H(.2)}],
  tippyTaps:[1.3,{A2:o(.09,9),A3:o(.09,9,3.14),y:o(.02,18),g:H(1),dr:o(.12,2)},'joy'],
  buttWiggle:[1.4,{hy:o(.34,5),y:H(-.07),p:H(.1),ts:o(.7,5),g:H(1),np:H(-.2)},'wide'],
  tailChase:[2.0,{w:[0,0,.1,.3,.9,12.2664,1,12.5664],ny:H(.75,.1,.9),dy:H(.5,.1,.9),hy:H(-.45,.1,.9),ts:H(-.7),y:o(.05,7)},'joy',{turn:1}],
  hop:[.62,{y:[0,0,.18,-.10,.5,.26,.82,-.08,1,0],A0:BUMP(.2,.5),A1:BUMP(.2,.5),A2:BUMP(.24,.5),A3:BUMP(.24,.5),el:BUMP(-.5,.6),er:BUMP(-.5,.6)},'joy'],
  spinHop:[.8,{w:[0,0,.2,.2,.8,6.1,1,6.2832],y:[0,0,.15,-.1,.5,.30,.85,-.08,1,0],A0:BUMP(.22,.5),A1:BUMP(.22,.5),A2:BUMP(.24,.5),A3:BUMP(.24,.5)},'joy',{turn:1}],
  rollOver:[1.9,{r:[0,0,.12,.25,.35,3.0,.62,3.35,.88,6.15,1,6.2832],y:[0,0,.12,-.30,.35,-.40,.62,-.40,.88,-.30,1,0],A0:H(.25,.25,.75),A1:H(.25,.25,.75),A2:H(.3,.25,.75),A3:H(.3,.25,.75),j:H(.4)},'joy',{turn:1}],
  lieDown:[3.6,{l:H(.75,.14,.9),np:H(.1),dy:o(.2,1),g:H(.4)}],
  sneeze:[.95,{dp:[0,0,.35,-.4,.5,.75,.68,.35,1,0],np:[0,0,.35,-.2,.5,.35,1,0],y:[0,0,.35,.02,.5,-.08,1,0],el:BUMP(.8,.5),er:BUMP(.8,.5),j:BUMP(.5,.5)},'pain'],
  earFlick:[.5,{el:o(.8,3),dr:BUMP(.08)}],
  earsUp:[1.3,{el:H(-.4),er:H(-.4),np:H(-.18),y:H(.02)},'wide'],
  lickNose:[.8,{to:BUMP(1.6,.5),dp:BUMP(-.12),j:BUMP(.25)}],
  lickPaw:[2.3,{s:H(1,.12,.9),A2:H(.42,.2,.85),B2:H(.10),np:H(.35,.2,.85),dp:H(.35,.2,.85),dy:H(.22),to:o(1.4,9)},'sleep'],
  snapFly:[1.3,{dy:[0,0,.25,.5,.4,.55,.5,.1,.7,-.2,1,0],dp:[0,0,.3,-.4,.45,-.45,.55,.1,1,0],j:[0,0,.35,.9,.45,.9,.52,0,1,0],y:[0,0,.35,0,.47,.10,.6,0,1,0]},'wide'],
  digAFew:[1.5,{np:H(.55),dp:H(.2),y:H(-.10),p:H(.2),g:H(1)},'joy',{dig:1}],
  leanBack:[1.4,{z:H(-.10),p:H(-.10),np:H(-.12),el:H(.4),er:H(.4)},'wide'],
  weightShift:[2.0,{x:o(.03,1),r:o(.05,1),hy:o(.10,1,1)}],
  sideEye:[1.6,{ny:H(-.22),dy:H(.42),dp:H(.12)},'side'],
  nod:[.9,{dp:o(.22,3)}],
  noddingOff:[3.0,{dp:[0,0,.3,.35,.4,.05,.65,.5,.72,-.05,1,0],np:[0,0,.6,.3,.72,0,1,0]},'sleep'],
  howl:[1.8,{np:H(-.65,.25,.8),dp:H(-.75,.25,.8),j:H(.5,.3,.75),s:H(1,.12,.9),t:H(-.2)},'sleep'],
  peekUp:[1.6,{p:H(-.20),A2:o(.02,4),np:H(-.3),dp:H(-.1),el:H(-.35),er:H(-.35)},'wide'],
  watchPetals:[2.6,{np:H(-.3),dp:H(-.2),dy:o(.5,1.5),ny:o(.25,1.5),dr:o(.15,1)},'wide'],
  // --- with something in its mouth
  regrip:[.6,{dp:[0,0,.3,.18,.55,-.32,.8,.08,1,0],np:[0,0,.55,-.12,1,0],j:[0,0,.4,.28,.6,.3,.75,0,1,0]}],
  proud:[1.7,{np:H(-.38),dp:H(.12),t:H(.35),g:H(.8),y:H(.03),A2:o(.05,4),A3:o(.05,4,3.14)},'joy'],
  growlShake:[1.0,{dy:o(.55,6),ny:o(.25,6),y:H(-.09),p:H(.06),el:H(.5),er:H(.5)},'angry'],
  chew:[1.3,{j:o(.10,6),dr:o(.12,3),dp:o(.06,6)},'joy'],
  crossEyed:[1.5,{dp:H(.16),dr:H(.10)},'wide'],
  setDownThink:[1.8,{np:H(.35),dp:H(.2),dr:H(.25),el:H(-.2),er:H(-.2)}],
  strain:[1.2,{y:H(-.10),p:H(.09),np:H(.18),r:o(.05,8),el:H(.7),er:H(.7),B0:H(-.12),B1:H(-.12)},'pain'],
  haul:[.9,{z:[0,0,.35,-.07,.6,.10,1,0],y:BUMP(-.10,.35),p:[0,0,.35,-.08,.6,.12,1,0],el:H(.5),er:H(.5)},'angry'],
  // --- hurt. Side is where it came from
  flinchL:[.55,{r:BUMP(.30,.22),x:BUMP(-.10,.25),dy:BUMP(-.55,.25),dr:BUMP(-.35,.25),np:BUMP(.2,.25),A2:BUMP(.16,.3),el:BUMP(1,.2),er:BUMP(1,.2),t:BUMP(-1.3,.3)},'pain'],
  flinchFront:[.6,{z:BUMP(-.16,.25),p:BUMP(-.26,.25),dp:BUMP(.55,.25),np:BUMP(-.25,.25),A2:BUMP(.2,.3),A3:BUMP(.2,.3),el:BUMP(1.1,.2),er:BUMP(1.1,.2),t:BUMP(-1.3,.3)},'pain'],
  flinchBack:[.6,{z:BUMP(.15,.22),p:BUMP(.30,.22),hp:BUMP(-.25,.22),dp:BUMP(-.5,.3),j:BUMP(.6,.3),A0:BUMP(.24,.3),A1:BUMP(.24,.3),t:BUMP(-1.5,.2)},'pain'],
  yelpHop:[.6,{y:[0,0,.15,-.06,.42,.24,.8,-.07,1,0],A0:BUMP(.24),A1:BUMP(.18),A2:BUMP(.3),A3:BUMP(.22),dp:BUMP(-.45),j:BUMP(.7),el:BUMP(1),er:BUMP(1),t:BUMP(-1.2)},'pain'],
  hotFeet:[1.0,{A0:o(.16,8),A1:o(.16,8,3.14),A2:o(.16,8,1.57),A3:o(.16,8,4.7),y:o(.05,16),dy:o(.3,4),j:H(.5),t:H(-.9)},'pain'],
  hotButt:[1.2,{p:H(.12),hy:o(.35,6),t:H(-1.0),ny:H(.7,.15,.85),dy:H(.5,.15,.85),z:BUMP(.12,.3),A0:o(.12,6),A1:o(.12,6,3.14),j:H(.5)},'pain'],
  whimperLow:[1.4,{y:H(-.10),np:H(.4),dp:H(.2),el:H(1),er:H(1),t:H(-1.4),r:o(.025,14)},'sad'],
  holdPaw:[1.7,{A2:H(.20,.15,.85),B2:H(.05),r:H(.05),dp:H(.3),dy:H(.25),el:H(.8),er:H(.8),t:H(-.8)},'sad'],
  snarl:[1.2,{y:H(-.08),p:H(.05),np:H(.12),j:o(.10,9),el:H(.8),er:H(.8),dr:o(.05,9),t:H(.3)},'angry'],
  shakeHead:[.7,{dy:o(.5,5),dr:o(.35,5,1),el:o(.6,5),er:o(.6,5,2)},'pain'],
  woozy:[1.6,{r:o(.13,2),x:o(.06,2,1),dr:o(.3,2,2),dy:o(.25,2),B2:o(.08,2),B3:o(.08,2,2)},'dizzy'],
  // --- the world does something
  startle:[.7,{y:[0,0,.16,-.12,.4,.20,.7,-.10,1,0],p:BUMP(-.14,.35),el:[0,0,.2,-.6,.5,1,1,0],er:[0,0,.2,-.6,.5,1,1,0],A0:BUMP(.16),A1:BUMP(.16),A2:BUMP(.22),A3:BUMP(.22),C0:H(.12),C1:H(.12),C2:H(.14),C3:H(.14),t:BUMP(-.9,.4)},'wide'],
  duckDown:[1.1,{l:H(.55,.12,.75),np:H(.5,.12,.75),dp:H(.3),el:H(1.1),er:H(1.1),t:H(-1)},'pain'],
  recoilHeat:[1.0,{z:H(-.09,.2,.7),ny:H(.45),dy:H(.4),p:H(-.08),el:H(.9),er:H(.9)},'pain'],
  lookUp:[1.6,{np:H(-.55,.15,.85),dp:H(-.4,.15,.85),el:H(-.3),er:H(-.3),j:H(.2)},'wide'],
  lookBack:[1.1,{ny:H(1.0,.2,.8),dy:H(.75,.2,.8),cy:H(.22),el:H(-.2)},'side'],
  biteBack:[.9,{ny:H(1.05,.2,.8),dy:H(.8,.2,.8),j:o(.7,4),cy:H(.25),np:H(.1)},'angry'],
  bronco:[.9,{p:[0,0,.2,.34,.5,-.22,.75,.24,1,0],y:[0,0,.2,-.04,.35,.16,.55,-.05,.75,.12,1,0],A0:[0,0,.3,.34,.5,0,.72,.26,1,0],A1:[0,0,.3,.34,.5,0,.72,.26,1,0],r:o(.22,3),hy:o(.25,3)},'angry'],
  happyBounce:[.9,{y:o(.09,4),p:o(.09,4,1.5),g:H(1),dr:o(.15,2),el:o(.4,4),er:o(.4,4)},'joy'],
  gulp:[.55,{np:[0,0,.35,-.35,.7,.1,1,0],dp:[0,0,.3,-.3,.7,.12,1,0],el:BUMP(.3),er:BUMP(.3)},'joy'],
  chompL:[.4,{dr:BUMP(.35),dy:BUMP(.25),np:BUMP(.18),dp:BUMP(.15)}],
  chompDeep:[.45,{np:BUMP(.4,.35),dp:[0,0,.35,.35,.7,-.2,1,0],y:BUMP(-.05,.35)}],
  tossGulp:[.6,{np:[0,0,.3,.25,.6,-.45,1,0],dp:[0,0,.3,.2,.6,-.5,1,0],j:[0,0,.45,.6,.7,0,1,0]},'joy'],
  lipLick:[.9,{to:o(1.5,3),j:H(.18),dp:BUMP(-.1)},'joy'],
  pounceLand:[.6,{y:BUMP(-.16,.25),p:[0,0,.25,.12,.6,-.05,1,0],np:BUMP(.2,.25),el:[0,0,.25,-.4,.5,.6,1,0],er:[0,0,.25,-.4,.5,.6,1,0],B2:BUMP(.10,.25),B3:BUMP(.10,.25)}],
  skidStop:[.7,{z:[0,0,.3,.10,.7,-.03,1,0],p:BUMP(-.20,.3),B0:BUMP(.14,.3),B1:BUMP(.14,.3),B2:BUMP(.16,.3),B3:BUMP(.16,.3),y:BUMP(-.09,.3),el:BUMP(-.5,.3),er:BUMP(-.5,.3)},'wide'],
  pushOff:[.5,{y:BUMP(-.09,.3),p:[0,0,.3,-.14,.7,.06,1,0],B0:BUMP(-.16,.35),B1:BUMP(-.16,.35),el:BUMP(.7,.5),er:BUMP(.7,.5)}],
  bonk:[.7,{z:BUMP(-.12,.2),np:[0,0,.12,.35,.35,-.25,1,0],dp:[0,0,.12,.3,.4,-.2,1,0],dr:o(.25,4),el:BUMP(.9,.3),er:BUMP(.9,.3),y:BUMP(-.07,.2)},'pain'],
  barkFront:[.42,{np:[0,0,.25,.12,.45,-.22,1,0],dp:[0,0,.45,-.22,1,0],z:[0,0,.25,-.03,.45,.05,1,0],A2:BUMP(.09,.45),A3:BUMP(.09,.45),el:BUMP(-.3),er:BUMP(-.3),t:BUMP(.2)}],
  barkLow:[.55,{y:[0,0,.3,-.10,.5,.03,1,0],p:[0,0,.3,.10,.5,-.10,1,0],np:BUMP(-.3,.5),el:BUMP(.5),er:BUMP(.5)},'angry'],
  barkJump:[.55,{y:[0,0,.2,-.07,.5,.12,.85,-.04,1,0],A2:BUMP(.24,.5),A3:BUMP(.24,.5),p:BUMP(-.22,.5),dp:BUMP(-.2,.5)},'joy'],
  waveTail:[1.2,{g:H(1),hy:o(.16,5),dr:H(.12)},'joy'],
  greet:[1.8,{hy:o(.32,8),y:o(.03,8),g:H(1),p:H(.08),np:H(-.35),el:H(.7),er:H(.7),j:H(.35),A2:o(.05,7),A3:o(.05,7,3.14)},'joy'],
  growBig:[1.0,{y:[0,0,.25,-.14,.55,.09,1,0],np:[0,0,.25,.25,.6,-.35,1,0],C0:H(.08),C1:H(.08),C2:H(.10),C3:H(.10),el:[0,0,.3,.6,.6,-.4,1,0],er:[0,0,.3,.6,.6,-.4,1,0],t:BUMP(.3,.6)},'wide'],
  wetShake:[1.4,{r:o(.24,8),dr:o(.7,8,1.2),hy:o(.22,8,2.4),el:o(.8,8,.5),er:o(.8,8,2.2),ts:o(.9,8,3),y:H(-.07),C0:H(.1),C1:H(.1),C2:H(.1),C3:H(.1)},'joy',{wet:1}],
};
const FLIP={x:1,r:1,w:1,hy:1,cy:1,ny:1,nr:1,dy:1,dr:1,ts:1},SWAP={el:'er',er:'el',A0:'A1',A1:'A0',A2:'A3',A3:'A2',B0:'B1',B1:'B0',B2:'B3',B3:'B2',C0:'C1',C1:'C0',C2:'C3',C3:'C2'};
const T2=Math.PI*2,sm=x=>x*x*(3-2*x);
function at(c,k){if(c.a!==undefined)return c.a*Math.sin(k*c.f*T2+c.p)*Math.min(1,k*6,(1-k)*6);let i=2;while(i<c.length-2&&c[i]<k)i+=2;const a=c[i-2],b=c[i];return c[i-1]+(c[i+1]-c[i-1])*sm(Math.min(1,Math.max(0,(k-a)/(b-a||1))));}
export class Acting{
  constructor(){this.on=[];this.c={};this.face=null;this.turn=0;this.last={};}
  // side: 1 or -1 to choose, 0 for either. gain: how strongly. A move of the same family replaces the old one
  play(n,{side=0,gain=1,rate=1,lay='act'}={}){const m=MOVES[n];if(!m)return 0;for(const a of this.on)if(a.lay===lay)a.out=a.out||1e-3;const v=.85+Math.random()*.35;this.on.push({n,m,lay,t:0,d:m[0]/(v*rate),s:side||(Math.random()<.5?1:-1),g:gain*(.85+Math.random()*.3),out:0});if(this.on.length>5)this.on.shift();return m[0]/(v*rate);}
  stop(lay,fast=8){for(const a of this.on)if(a.lay===lay&&!a.out&&!(a.m[3]&&a.m[3].turn)){a.out=1e-3;a.of=fast;}}
  busy(lay){return this.on.some(a=>a.lay===lay&&!a.out);}
  update(dt){const c=this.c;for(const k in c)c[k]=0;this.face=null;this.dig=0;this.wet=0;for(let i=this.on.length-1;i>=0;i--){const a=this.on[i];a.t+=dt;if(a.out)a.out+=dt*(a.of||8);if(a.t>=a.d||a.out>=1){this.on.splice(i,1);continue;}const k=a.t/a.d,w=1-(a.out||0),x=a.m[3]||{};
      for(const n in a.m[1]){let q=at(a.m[1][n],k);const big=n==='s'||n==='l'||x.turn;q*=w*(big?1:a.g);let to=n;if(a.s<0){if(FLIP[n])q=-q;if(SWAP[n])to=SWAP[n];}c[to]=(c[to]||0)+q;}
      if(x.osc){let n=x.osc[0];if(a.s<0)n=SWAP[n]||n;c[n]=(c[n]||0)+Math.sin(a.t*x.osc[2]*T2*.5)*x.osc[1]*w*Math.min(1,k*5,(1-k)*5);}if(x.dig)this.dig=w*Math.min(1,k*6,(1-k)*6);if(x.wet)this.wet=1;
      if(a.m[2]&&k<.92&&w>.5&&(!this.face||a.lay==='hit'))this.face=a.m[2];}
    return c;}
}
export const COUNT=Object.keys(MOVES).length;
