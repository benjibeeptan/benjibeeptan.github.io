// Page, controls and heads-up display.
import { Game, STAGES } from './game.js';
import { COATS } from './dog.js';
const $=i=>document.getElementById(i),B=document.body,Q=new URLSearchParams(location.search);
const touch=matchMedia('(pointer:coarse)').matches||Q.has('touch');if(touch)B.classList.add('touch');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bigfetch-'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('bigfetch-'+k,JSON.stringify(v));}catch{}}};
const TIERS={low:{shadow:1024,msaa:0,bloom:4,fur:11,fx:300,near:85,small:.013,crowd:26,cars:14,bodies:50,tops:3,rock:6,rags:4,pr:1.5,res:.8},mid:{shadow:2048,msaa:2,bloom:5,fur:16,fx:480,near:120,small:.009,crowd:44,cars:22,bodies:85,tops:6,rock:9,rags:6,pr:1.5,res:.9},high:{shadow:3072,msaa:4,bloom:6,fur:22,fx:700,near:165,small:.006,crowd:64,cars:32,bodies:130,tops:9,rock:13,rags:9,pr:2,res:1}};
const tier=Q.get('q')||(touch?'low':'high');const q={...TIERS[tier],keep:Q.has('keep')};
const fmtY=n=>n>=1e12?'¥'+(n/1e12).toFixed(2)+' trillion':n>=1e9?'¥'+(n/1e9).toFixed(1)+' billion':n>=1e6?'¥'+Math.round(n/1e6)+' million':'¥'+Math.round(n).toLocaleString('en');
const fmtM=s=>s<10?s.toFixed(1)+' m':Math.round(s)+' m',fmtT=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
let g,name=store.get('name','Mochi'),coat=store.get('coat','shiba'),popT,hintT;
const ui={side:touch&&innerWidth<innerHeight?0:1,
  goal(i,n,carry){ui.g={i,n,carry};$('arrow').classList.toggle('home',!!carry);},
  pop(s){const p=$('pop');p.textContent=s;p.classList.remove('on');void p.offsetWidth;p.classList.add('on');},
  hint(s,d=4500){const h=$('hint');h.textContent=s;h.classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>h.classList.remove('on'),d);},
  nudge(){const b=$('bottom');b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');},
  level(i){ui.pop(['','Growing boy!','Bigger!','Even bigger!','Much bigger!','Enormous!','Colossal!'][i]);if(i===1)ui.hint(touch?'Tap Dash to dart, hold it to sprint. Snacks refill it':'Click to dash, hold to sprint. Snacks refill your zoomies',6000);if(i===2)ui.hint(touch?'Drag the right side to swing the stick':'Flick the cursor to swing the stick',5000);},
  boss(v){$('bossbar').classList.toggle('on',v!=null);if(v!=null)$('bossbar').querySelector('b').style.width=Math.max(0,v*100)+'%';},
  nap(on){$('napM').classList.toggle('on',on);$('napM').firstElementChild.textContent=on?`${name} needs a nap.`:'';},
  end(G){setTimeout(()=>{B.classList.add('ended');const c=G.cnt,best=store.get('best',null);const rec=!best||G.time<best;if(rec)store.set('best',G.time);$('endtop').textContent=`${name} brought back Skytree in ${fmtT(G.time)}${rec&&best?', a new best':''}.`;$('endh').textContent='Good boy.';
    $('stats').innerHTML=[['Final height',fmtM(G.S)],['Damage bill',fmtY(G.bill)],['Things eaten',c.snacks],['Buildings knocked over',c.buildings],['Ninjas and samurai shaken off',c.ninjas],['Missiles batted back',c.missiles],['Best time',fmtT(Math.min(best||1e9,G.time))]].map(([a,b])=>`<dt>${a}</dt><dd>${typeof b==='number'?b.toLocaleString('en'):b}</dd>`).join('');
    $('fine').textContent=`${c.people.toLocaleString('en')} people went flying. Everyone was fine.`;$('end').classList.add('on');},4200);}};
const cv=$('c');
async function boot(){
  if(!document.createElement('canvas').getContext('webgl2')){B.classList.add('failed');window.failed=1;return;}
  g=new Game(cv,ui,q);window.game=g;await g.load(p=>$('load').firstElementChild.style.width=p*100+'%');g.dog.coat(coat);
  $('coats').innerHTML=Object.entries(COATS).map(([k,c])=>`<button role="radio" aria-checked="${k===coat}" aria-label="${c.name}" title="${c.name}" data-k="${k}" style="background:linear-gradient(135deg,${c.base} 55%,${c.white} 56%)"></button>`).join('');
  $('coats').onclick=e=>{const k=e.target.dataset.k;if(!k)return;coat=k;store.set('coat',k);g.dog.coat(k);$('coats').querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',b.dataset.k===k));};
  $('nm').value=name;$('keys').textContent=touch?'Left thumb runs. Right thumb swings the head. Dash and Jump are on the right.':'WASD to run. Double tap W to sprint. Click to dash. Space to jump. Cursor swings your head.';
  g.update(1/60);g.render(1/60);B.classList.remove('loading');B.classList.add('ready');addEventListener('resize',()=>{ui.side=touch&&innerWidth<innerHeight?0:1;g.resize();});window.ready=1;g.snd.preload();addEventListener('pointerdown',()=>g.snd.start(),{once:true});if(!Q.has('manual'))requestAnimationFrame(loop);
}
let last=0,slow=0,fast=0,res=q.res,acc=0;
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.1,(t-last)/1000||.016);last=t;if(document.hidden)return;g.frame(dt);hud(dt);
  // keep it smooth: lower the drawing size on slow machines, then trim detail
  if(dt>.024)slow+=dt;else fast+=dt;acc+=dt;if(acc>2&&g.t>4){const f=slow/acc;if(f>.6&&q.res>.5){q.res=Math.max(.5,q.res-.12);if(q.res<.75){g.world.nearR=Math.max(70,g.world.nearR*.8);q.small=Math.min(.016,q.small*1.3);g.dog.mesh.geometry.instanceCount=Math.max(9,g.dog.mesh.geometry.instanceCount-3);g.dog.u.uShells.value=g.dog.mesh.geometry.instanceCount;}g.resize();}else if(f<.03&&q.res<res){q.res=Math.min(res,q.res+.05);g.resize();}acc=slow=fast=0;}}
let cur='',bubT=0;
export function hud(dt){const S=g.S,st=STAGES[g.stage];$('yen').textContent=fmtY(g.bill);$('tall').textContent=fmtM(S*1.65);const carry=g.phase==='carry',G=ui.g;$('grow').firstElementChild.style.width=g.zoom+'%';$('bottom').classList.toggle('low',g.zoom<18||!!g.puffed);$('bottom').classList.toggle('full',g.zoom>99);
  if(G)$('need').textContent=carry?'Bring it back!':`Go get ${G.n}`;
  $('hp').classList.toggle('on',g.hp<97);$('hp').firstElementChild.style.width=g.hp+'%';
  const T=g.toast;if(T.length&&T[0].t<=g.t&&(g.t>bubT||T[0].t<g.t-1.2)){$('say').textContent=T.shift().s;$('bubble').classList.add('on');bubT=g.t+2.5;}else if(g.t>bubT+.6)$('bubble').classList.remove('on');
  // pointer to where to go
  const a=$('arrow'),on=g.mode==='play'&&g.phase!=='done';if(on){const p=g.target().clone();const d=Math.hypot(p.x-g.pos.x,p.z-g.pos.z);p.y=Math.max(p.y,S);p.project(g.gfx.cam);const w=innerWidth,h=innerHeight,back=p.z>1;let x=p.x,y=p.y;if(back){x=-x;y=-1;}const off=back||Math.abs(x)>.86||Math.abs(y)>.8;const show=off||d>S*7;if(off){const m=Math.max(Math.abs(x)/.86,Math.abs(y)/.62);x/=m;y/=m;}const px=(x*.5+.5)*w,py=(-y*.5+.5)*h-(off?0:70);const r=off?Math.atan2(x*w,y*h):Math.PI;a.style.opacity=show?1:0;a.style.transform=`translate(${px.toFixed(0)}px,${Math.max(110,Math.min(h-190,py)).toFixed(0)}px) translate(-50%,-50%)`;a.firstElementChild.style.transform=`rotate(${r}rad)`;a.lastElementChild.textContent=Math.round(d)+' m';}else a.style.opacity=0;}
function start(){name=($('nm').value.trim()||'Mochi').slice(0,14);store.set('name',name);$('nm').blur();g.snd.start&&g.snd.start();B.classList.add('playing');g.mode='play';g.camPos=g.gfx.cam.position.clone();g.goal();g.snd.play('bark',.7,1.3);g.barkT=.25;setTimeout(()=>ui.hint(touch?'Left thumb to run':'WASD to run. Double tap W to sprint'),900);}
$('play').onclick=start;$('nm').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')start();};
const pause=v=>{if(g.mode==='title'||g.mode==='end')return;g.paused=v;$('pause').classList.toggle('on',v);g.snd.pause&&g.snd.pause(v);if(v)$('resume').focus();};
$('pauseB').onclick=()=>pause(!g.paused);$('resume').onclick=()=>pause(false);$('again').onclick=$('re').onclick=()=>location.reload();
const tog=(id,k,f)=>{const b=$(id),L=b.textContent.replace(/ on$/,'');let v=store.get(k,true);const s=()=>{b.setAttribute('aria-pressed',v);b.textContent=`${L} ${v?'on':'off'}`;g&&f(v);};b.onclick=()=>{v=!v;store.set(k,v);s();};return s;};const togs=[tog('snd','sound',v=>g.snd.mute&&g.snd.mute('sfx',!v)),tog('mus','music',v=>g.snd.mute&&g.snd.mute('mus',!v)),tog('shk','shake',v=>g.calmCam=!v)];
$('copy').onclick=async()=>{const s=`My dog ${name} fetched Skytree in ${fmtT(g.time)}. ${fmtY(g.bill)} in damage. Everyone was fine. Big Fetch`;try{await navigator.clipboard.writeText(s);$('copy').textContent='Copied';}catch{$('fine').textContent=s;}};
addEventListener('keydown',e=>{if(!g||e.target.tagName==='INPUT')return;if(e.code==='Escape'||e.code==='KeyP')pause(!g.paused);if(g.mode==='play'&&!g.paused){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)g.wantJump=true;if(/^Shift/.test(e.code)&&!e.repeat){g.wantDash=true;g.sprint=true;}if(/^(Key[WASD]|Arrow)/.test(e.code)&&!e.repeat){const n=performance.now();if(tapK===e.code&&n-tapT<280){g.sprint=true;g.dbl=e.code;}tapK=e.code;tapT=n;}if(e.code==='KeyE'&&!e.repeat){g.barkT=.25;g.snd.play('bark',.7,1.3-Math.min(1,g.S/60)*.8);}}g.keys[e.code]=true;});
let tapK='',tapT=0;addEventListener('keyup',e=>{if(!g)return;g.keys[e.code]=false;if(/^Shift/.test(e.code)&&!g.dbl)g.sprint=false;if(g.dbl&&!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','ArrowDown'].some(k=>g.keys[k])){g.dbl=null;g.sprint=!!(g.keys.ShiftLeft||g.keys.ShiftRight);}});addEventListener('blur',()=>{if(g){g.keys={};g.sprint=false;g.dbl=null;}});addEventListener('pointerup',()=>{if(g&&!touch&&!g.dbl)g.sprint=false;});
if(!touch){addEventListener('pointermove',e=>{if(g){g.cur.x=Math.max(-1,Math.min(1,(e.clientX/innerWidth*2-1)*1.15));g.cur.y=Math.max(-1,Math.min(1,(e.clientY/innerHeight*2-1)*1.1));}});cv.addEventListener('pointerdown',()=>{if(g&&g.mode==='play'){g.wantDash=true;g.sprint=true;}});}
else{const P={};const pad=$('stickpad'),nub=pad.firstElementChild;cv.addEventListener('pointerdown',e=>{if(!g)return;const L=e.clientX<innerWidth*.46;P[e.pointerId]={L,x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);if(L){pad.style.left=e.clientX-62+'px';pad.style.bottom=innerHeight-e.clientY-62+'px';}else setTimeout(()=>$('lookpad').style.opacity=0,2500);});
  cv.addEventListener('pointermove',e=>{const p=P[e.pointerId];if(!p||!g)return;let x=(e.clientX-p.x),y=(e.clientY-p.y);if(p.L){const l=Math.hypot(x,y),m=Math.min(1,l/52);if(l>0){x=x/l*m;y=y/l*m;}g.joy={x,y};nub.style.transform=`translate(${x*46}px,${y*46}px)`;}else{g.cur.x=Math.max(-1,Math.min(1,x/70));g.cur.y=Math.max(-1,Math.min(1,y/80));}});
  const up=e=>{const p=P[e.pointerId];if(!p)return;delete P[e.pointerId];if(p.L){g.joy={x:0,y:0};nub.style.transform='';}else{g.cur.x=0;g.cur.y=0;}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);$('jump').addEventListener('pointerdown',()=>{g.wantJump=true;});$('dash').addEventListener('pointerdown',()=>{g.wantDash=true;g.sprint=true;});for(const e of['pointerup','pointercancel','pointerleave'])$('dash').addEventListener(e,()=>{g.sprint=false;});}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&g&&g.mode==='play')pause(true);});
window.ui=ui;boot().then(()=>togs.forEach(f=>f())).catch(e=>{console.error(e.stack||e);window.failed=1;B.classList.add('failed');$('fail').textContent='Something went wrong while loading. Refresh the page to try again.';});
