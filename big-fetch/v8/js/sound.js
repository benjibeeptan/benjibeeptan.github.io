// All sound effects are made on the spot from noise and oscillators. Music is a set of loops in step.
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const VO={oi1:[0,.411],oi2:[.531,.526],kora:[1.177,.629],matte:[1.926,.649],inu:[2.695,.603],dekai:[3.418,.706],itai:[4.244,.443],uwa:[4.806,.499],uwa2:[5.425,.732],yabai:[6.277,.54],ikuzo:[6.937,.769],tasukete:[7.826,.704]};
for(const[k,v]of Object.entries({"g1":[0,0.315],"g2":[0.435,0.414],"g3":[0.968,0.386],"g4":[1.475,0.484],"g5":[2.078,0.237],"g6":[2.436,0.502],"g7":[3.058,0.355],"g8":[3.533,0.612],"panic1":[4.265,4.1],"panic2":[8.485,4.1],"r_dog":[12.705,3.04],"r_sam":[15.865,1.802],"r_nin":[17.787,1.346],"r_tank":[19.253,2.831],"r_tank2":[22.204,1.927],"r_heli":[24.251,2.166],"r_jet":[26.537,2.058],"r_fox":[28.715,1.46],"r_bat":[30.295,1.497],"r_mech":[31.912,3.439],"r_mechdn":[35.472,1.545],"r_liz":[37.136,3.754],"r_nap":[41.01,2.538],"r_back":[43.668,1.229]}))VO[k]=[...v,1];
export class Snd{
  constructor(){this.off={sfx:false,mus:false};this.last={};this.live=0;}
  start(){if(this.x){this.x.resume();return;}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const x=this.x=new A();this.out=x.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.out.connect(x.destination);this.sfx=x.createGain();this.sfx.gain.value=this.off.sfx?0:.8;this.sfx.connect(this.out);this.mus=x.createGain();this.mus.gain.value=this.off.mus?0:.5;this.mus.connect(this.out);
    const n=x.createBuffer(1,x.sampleRate*2,x.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=n;const b=x.createBuffer(1,x.sampleRate*2,x.sampleRate),e=b.getChannelData(0);let v=0;for(let i=0;i<e.length;i++){v=(v+(Math.random()*2-1)*.06)*.985;e[i]=v*2.4;}this.bb=b;this.music();}
  // shouts, all in one small file: name -> start, length
  voice(names,vol=.7,r=1,pos){const x=this.x;if(!x||this.off.sfx||!this.vb||x.state!=='running')return;const t=x.currentTime;if(t-(this.vT||-9)<.22)return;if(pos&&this.at){const[px,pz,S,yaw]=this.at(),dx=pos[0]-px,dz=pos[1]-pz;vol*=1/(1+Math.pow(Math.hypot(dx,dz)/(12+S*5),1.6));if(vol<.04)return;var pan=cl(-(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(Math.hypot(dx,dz)+4),-1,1)*.7;}this.vT=t;const v=VO[names[Math.random()*names.length|0]],s=x.createBufferSource(),g=x.createGain();s.buffer=v[2]?this.vb2:this.vb;if(!s.buffer)return;s.playbackRate.value=r;g.gain.value=vol*1.1;let o=g;if(pan&&x.createStereoPanner){const p=x.createStereoPanner();p.pan.value=pan;g.connect(p);o=p;}s.connect(g);o.connect(this.sfx);s.start(t,v[0],v[1]+.05);}
  // one tune in three layers of equal length: the band joins in as the dog grows and trouble arrives
  // army radio and the crowd, straight to the mix
  radio(k){this._clip(k,.62,1);}
  panic(v,r){this._clip(Math.random()<.5?'panic1':'panic2',v,r);}
  _clip(k,vol,r){const x=this.x;if(!x||this.off.sfx||!this.vb2||x.state!=='running')return;const v=VO[k],s=x.createBufferSource(),g=x.createGain();s.buffer=this.vb2;s.playbackRate.value=r;g.gain.value=vol;s.connect(g);g.connect(this.sfx);s.start(x.currentTime,v[0],v[1]+.05);}
  preload(){this.vr2=fetch('music/voices2.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);this.vr=fetch('music/voices.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);this.raw=['puppy','street','giant'].map(n=>fetch(`music/${n}.mp3`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));}
  music(){const x=this.x,LEN=48*4*60/108;if(!this.raw)this.preload();this.vr.then(a=>a&&x.decodeAudioData(a)).then(b=>{this.vb=b;}).catch(()=>{});this.vr2.then(a=>a&&x.decodeAudioData(a)).then(b=>{this.vb2=b;}).catch(()=>{});this.tone_=x.createBiquadFilter();this.tone_.type='lowpass';this.tone_.frequency.value=18000;this.tone_.connect(this.mus);this.lay=[0,0,0].map((_,i)=>{const g=x.createGain();g.gain.value=i?0:1;g.connect(this.tone_);return g;});
    this.raw.reduce((q,r,i)=>q.then(async()=>{const a=await r;if(!a)return;const b=await x.decodeAudioData(a);if(this.t0==null)this.t0=x.currentTime+.03;const s=x.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=.5+LEN;s.connect(this.lay[i]);const t=Math.max(this.t0,x.currentTime+.03);s.start(t,.5+(t-this.t0)%LEN);}),Promise.resolve()).catch(()=>{});}
  mood(a,b,c,low){if(!this.lay)return;const k=[a,b,c,low].join();if(k===this.mk)return;this.mk=k;const t=this.x.currentTime;[a,b,c].forEach((v,i)=>this.lay[i].gain.setTargetAtTime(v,t,v?.5:1.1));this.tone_.frequency.setTargetAtTime(low?380:18000,t,.25);}
  pause(v){if(this.x)v?this.x.suspend():this.x.resume();}
  mute(k,v){this.off[k]=v;const g=k==='sfx'?this.sfx:this.mus;if(g)g.gain.setTargetAtTime(v?0:k==='sfx'?.8:.5,this.x.currentTime,.05);}
  play(n,vol=.5,r=1,pos){const x=this.x;if(!x||this.off.sfx||x.state!=='running')return;const t=x.currentTime;const gap={crash:.05,metal:.06,thud:.05,yelp:.09,step:.03,boom:.05,chomp:.05,ding:.04}[n]??.02;if(t-(this.last[n]||-1)<gap||this.live>34)return;this.last[n]=t;let pan=0;if(pos&&this.at){const[px,pz,S,yaw]=this.at(),dx=pos[0]-px,dz=pos[1]-pz,d=Math.hypot(dx,dz);vol*=1/(1+Math.pow(d/(10+S*5),1.6));if(vol<.015)return;pan=cl(-(dx*Math.cos(yaw)-dz*Math.sin(yaw))/(d+4),-1,1)*.7;}
    if(!isFinite(vol+r+pan))return;const g=x.createGain();g.gain.value=vol;let o=g;if(x.createStereoPanner){const p=x.createStereoPanner();p.pan.value=pan;g.connect(p);o=p;}o.connect(this.sfx);this.live++;const end=(this['_'+n]||this._thud).call(this,t,g,r);setTimeout(()=>{this.live--;o.disconnect();},(end+.1)*1000);}
  env(g,t,a,d,v=1){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
  noise(t,to,{f=800,f2,q=.8,type='bandpass',a=.002,d=.2,v=1,buf,rate=1}){const x=this.x,s=x.createBufferSource();s.buffer=buf||this.nb;s.playbackRate.value=rate;s.loop=true;const b=x.createBiquadFilter();b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+a+d);const g=x.createGain();this.env(g,t,a,d,v);s.connect(b).connect(g).connect(to);s.start(t,Math.random()*1.5);s.stop(t+a+d+.05);}
  tone(t,to,{f=200,f2,type='sine',a=.003,d=.2,v=1,vib=0,vf=6,filt}){const x=this.x,o=x.createOscillator();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+a+d);if(vib){const l=x.createOscillator(),lg=x.createGain();l.frequency.value=vf;lg.gain.value=vib;l.connect(lg).connect(o.frequency);l.start(t);l.stop(t+a+d+.05);}const g=x.createGain();this.env(g,t,a,d,v);let n=o;if(filt){const b=x.createBiquadFilter();b.type='bandpass';b.frequency.setValueAtTime(filt[0],t);b.frequency.linearRampToValueAtTime(filt[1],t+a+d*.6);b.Q.value=filt[2]||4;n=o.connect(b);}n.connect(g).connect(to);o.start(t);o.stop(t+a+d+.05);}
  _crash(t,g,r){this.noise(t,g,{buf:this.bb,type:'lowpass',f:900*r,f2:90*r,d:1.1/r,v:1.3});this.noise(t,g,{f:1500*r,f2:300*r,d:.35,v:.45,q:.5});for(let i=0;i<6;i++)this.noise(t+.05+Math.random()*.5,g,{f:(500+Math.random()*2200)*r,q:3,d:.05,v:.5});this.tone(t,g,{f:80*r,f2:32*r,d:.5,v:.9});return 1.5;}
  _boom(t,g,r){this.noise(t,g,{buf:this.bb,type:'lowpass',f:2200*r,f2:70*r,d:1.3/r,v:1.6});this.tone(t,g,{f:120*r,f2:28*r,d:.7,v:1.2});this.noise(t,g,{f:3000,f2:600,d:.12,v:.6});return 1.7;}
  _cannon(t,g,r){this.tone(t,g,{f:170*r,f2:38*r,d:.35,v:1.2});this.noise(t,g,{buf:this.bb,type:'lowpass',f:2600,f2:160,d:.5,v:1.1});return .7;}
  _metal(t,g,r){for(const[k,v]of[[1,.4],[1.48,.3],[2.13,.25],[2.97,.18],[4.1,.1]])this.tone(t,g,{f:(310+Math.random()*30)*r*k,d:.28/Math.sqrt(k),v:v*.7,type:'triangle'});this.noise(t,g,{f:1800*r,f2:700*r,d:.16,v:.7,q:.6});this.tone(t,g,{f:110*r,f2:55*r,d:.14,v:.7});return .5;}
  _clang(t,g,r){for(const[k,v]of[[1,.5],[1.51,.4],[2.27,.3],[3.4,.25],[4.6,.15]])this.tone(t,g,{f:190*r*k,d:1.5/Math.sqrt(k),v:v*.7,type:k>2?'sine':'triangle'});this.noise(t,g,{f:2400*r,d:.09,v:.9});this.tone(t,g,{f:90*r,f2:40*r,d:.4,v:1});return 1.8;}
  _thud(t,g,r){this.tone(t,g,{f:150*r,f2:60*r,d:.14,v:.9});this.noise(t,g,{f:700*r,f2:250*r,d:.09,v:.5});return .3;}
  _step(t,g,r){this.tone(t,g,{f:74*r,f2:26*r,d:.32/r,v:1.5});this.noise(t,g,{buf:this.bb,type:'lowpass',f:420*r,f2:80,d:.4,v:.9});return .6;}
  _pat(t,g,r){this.noise(t,g,{f:900*r,f2:400*r,d:.04,v:.8});return .1;}
  _land(t,g,r){this.tone(t,g,{f:120*r,f2:34*r,d:.4,v:1.4});this.noise(t,g,{buf:this.bb,type:'lowpass',f:1000*r,f2:120,d:.5,v:1});return .7;}
  _ding(t,g,r){this.tone(t,g,{f:1174*r,d:.34,v:.55});this.tone(t,g,{f:2349*r,d:.2,v:.22});this.tone(t,g,{f:3522*r,d:.09,v:.12});return .45;}
  _laser(t,g,r){for(const k of[1,1.01,1.5,2.02])this.tone(t,g,{f:190*r*k,f2:150*r*k,type:'sawtooth',d:1.7,a:.03,v:.45,vib:9,vf:31,filt:[2600,900,1.4]});this.noise(t,g,{f:2400*r,f2:1300*r,d:1.7,a:.02,v:.8,q:.8});this.tone(t,g,{f:70*r,f2:48*r,d:1.6,v:1.1});return 2;}
  // a club meeting a ball: swish, crack, body, and a little ring
  _golf(t,g,r){this.noise(t,g,{f:900*r,f2:3800*r,d:.07,a:.04,v:.7,q:1.2});const u=t+.05;this.noise(u,g,{type:'highpass',f:2600*r,d:.016,v:2.2});this.noise(u,g,{f:1700*r,d:.045,v:2.2,q:1.6});this.tone(u,g,{f:980*r,f2:620*r,d:.07,v:1.3,type:'triangle'});this.tone(u,g,{f:210*r,f2:70*r,d:.16,v:1.5});this.tone(u,g,{f:3300*r,d:.16,v:.16});return .5;}
  _whack(t,g,r){this.noise(t,g,{f:1300*r,d:.04,v:1.8,q:1.2});this.noise(t,g,{buf:this.bb,type:'lowpass',f:900*r,f2:200,d:.14,v:1.3});this.tone(t,g,{f:180*r,f2:70*r,d:.12,v:1.3});return .3;}
  _dash(t,g,r){this.noise(t,g,{f:420*r,f2:2600*r,d:.2,a:.02,v:1.3,q:.9});this.tone(t,g,{f:150*r,f2:420*r,d:.14,v:.5,type:'triangle'});return .4;}
  _skid(t,g,r){this.noise(t,g,{f:1500*r,f2:500*r,d:.22,v:.9,q:.7});return .3;}
  _jump(t,g,r){this.noise(t,g,{f:500*r,f2:1500*r,d:.2,v:.6,a:.03});return .3;}
  _chomp(t,g,r){for(const o of[0,.07]){this.noise(t+o,g,{f:1700*r,f2:600*r,d:.045,v:1.1,q:1.4});this.tone(t+o,g,{f:260*r,f2:130*r,d:.05,v:.7,type:'triangle'});}return .2;}
  _yelp(t,g,r){const f=290*r;this.tone(t,g,{f,f2:f*(1.2+Math.random()*.8),type:'sawtooth',d:.32+Math.random()*.25,a:.02,v:1.5,vib:f*.05,vf:9,filt:[700*r,1250*r,3]});return .8;}
  _bark(t,g,r){for(const o of[0,.19]){this.tone(t+o,g,{f:340*r,f2:170*r,type:'sawtooth',d:.10,a:.008,v:2.2,filt:[950*r,620*r,1.6]});this.noise(t+o,g,{f:1300*r,f2:600*r,d:.08,v:.7});}return .5;}
  _whimper(t,g,r){this.tone(t,g,{f:900*r,f2:520*r,type:'triangle',d:.26,a:.03,v:.9,vib:30,vf:22});return .4;}
  _snore(t,g){for(const o of[0,1.5])this.noise(t+o,g,{buf:this.bb,f:240,f2:140,q:3,a:.5,d:.7,v:2.5});return 3;}
  _splash(t,g,r){this.noise(t,g,{f:1400*r,f2:420*r,d:.55,v:1,q:.4,a:.01});this.tone(t,g,{f:220*r,f2:80*r,d:.18,v:.6});return .8;}
  _poof(t,g,r){this.noise(t,g,{type:'lowpass',f:1800*r,f2:240,d:.3,v:.8,a:.015});return .45;}
  _zip(t,g,r){this.noise(t,g,{f:3500*r,f2:5200*r,q:5,d:.12,v:1.2});return .2;}
  _whoosh(t,g,r){this.noise(t,g,{f:500*r,f2:1900*r,d:.9,a:.12,v:1,q:.8});return 1.2;}
  _swish(t,g,r){this.noise(t,g,{f:600*r,f2:2400*r,d:.3,a:.06,v:1.3,q:1.2});return .5;}
  _jet(t,g){this.noise(t,g,{f:300,f2:1900,a:1.8,d:2.4,v:1.2,q:.6});this.noise(t,g,{buf:this.bb,type:'lowpass',f:700,a:1.8,d:2.6,v:1.2});return 4.6;}
  _charge(t,g){this.tone(t,g,{f:90,f2:420,type:'sawtooth',d:.6,a:.1,v:.5,filt:[400,1600,2]});return .9;}
  _bat(t,g,r){this.noise(t,g,{f:1100*r,d:.05,v:1.4,q:1});this.tone(t,g,{f:420*r,f2:190*r,d:.12,v:1.2,type:'triangle'});this.tone(t+.02,g,{f:1250*r,d:.25,v:.25});return .4;}
  _grab(t,g,r){this.noise(t,g,{f:800*r,f2:300*r,d:.09,v:1});for(const[i,k]of[1,1.26,1.5].entries())this.tone(t+.06+i*.07,g,{f:392*r*k,d:.25,type:'triangle',v:.5});return .6;}
  _cheer(t,g){for(const[i,f]of[523,659,784,1046].entries()){this.tone(t+i*.08,g,{f,d:.4,type:'triangle',v:.42});this.tone(t+i*.08,g,{f:f*2,d:.2,v:.12});}return 1;}
  _grow(t,g,r){for(let i=0;i<9;i++)this.tone(t+i*.055,g,{f:160*r*Math.pow(2,i/6),d:.16,type:'square',v:.13});this.tone(t,g,{f:60*r,f2:190*r,d:.7,a:.1,v:.8});return 1;}
  _honk(t,g,r){for(const o of[0,.2])for(const f of[392,494])this.tone(t+o,g,{f:f*r,type:'square',d:.10,a:.01,v:.35});return .5;}
}
