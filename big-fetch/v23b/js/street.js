// What people in the street say. One person speaks at a time, and what they say fits what just happened to them.
// Groups are the takes in music/ben.json?v=23b: t_* are the jokes from the voice lab, b* are the first recordings.
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const BABBLE=['bpan','bpan','bpan','bpan','bscr','bfall','bow','bdog','bback','bcar','bleg','bsay','bfly','btrain','t_what','t_what','t_big','t_house','t_car'];
// once the dog is the size of a tower the jokes turn dark
const vast=g=>g.S>20?1:0,duel=g=>g.enemies.some(e=>e.k==='mech'&&!e.dead)?1:0;
const WHY={
  launch:(g)=>[['t_fly',4],['bfly',3],['t_big',g.S>8?1:0],['bpan',1.2]],
  land:()=>[['t_land',4],['bleg',2.5],['bland',1]],
  car:()=>[['t_car',4],['bcar',3]],
  house:(g)=>[['t_rubble',vast(g)*6],['t_doom',vast(g)*2],['t_house',4],['bpan',.6]],
  fire:()=>[['t_fire',6],['bpan',.8]],
  flee:(g)=>{const big=g.S>3?1:0,c=g.phase==='carry';return[['t_doom',vast(g)*9],['t_boss',duel(g)*8],['t_what',3],['t_calm',.8],['t_big',big*3],['bdog',big*2.5],['bback',c?1.5:.4],['btrain',c&&g.stage===4?5:0],['t_stick',c?3:0],['t_tower',c&&g.stage===5?5:0],['bpan',1.4]];},
  splat:()=>[['t_splat',6],['bleg',.6]],
  cute:()=>[['t_small',3],['baww',2.5],['bhey',.6]],
};
export const Street={
  // r says something about `why`. False if somebody else is talking or nothing fits
  shout(why,r,p=0){const s=this.snd;if(!s.free(p))return false;const T=this.gT||(this.gT={}),L=WHY[why](this).filter(([g,w])=>w>0&&s.has(g)).map(([g,w])=>[g,w*cl((this.t-(T[g]??-99))/22,.04)]);let n=0;for(const q of L)n+=q[1];if(!n)return false;n*=Math.random();for(const[g,w]of L)if((n-=w)<=0){const l=s.talk(g,[r.x,r.z],{who:r,p,bed:why});if(l)T[g]=this.t;return!!l;}return false;},
  // somebody nearby always has an opinion
  // everyone else at once, underneath
  babble(dt){if((this.baT=(this.baT||0)-dt)>0)return;const p=this.pos,L=this.people.filter(r=>r.on&&(r.st==='flee'||this.S>2)&&Math.hypot(r.x-p.x,r.z-p.z)<30+this.S*9);this.baT=.2+Math.random()*.5+.8/(1+L.length);if(L.length<2)return;const G=(this.S>20?[...BABBLE,'t_doom','t_doom','t_rubble']:BABBLE).filter(g=>this.snd.has(g)),r=L[Math.random()*L.length|0];if(G.length)this.snd.under(G[Math.random()*G.length|0],[r.x,r.z]);},
  chatter(dt){if(this.mode==='play'){this.babble(dt);if((this.xvT=(this.xvT??4)-dt)<0){this.xvT=5+Math.random()*7;const m=this.enemies.find(e=>e.k==='mech'&&!e.dead&&e.st!=='rag');if(m&&!m.liz&&Math.random()<.6)this.snd.real(Math.random()<.65?'bbot_dog':'bbot_on',1.1);else if(this.lv>=3)this.snd.real('bfx_siren',.45,1,[this.pos.x+this.S*6,this.pos.z],{max:1});}}if(this.mode!=='play'||(this.shT=(this.shT||0)-dt)>0)return;this.shT=.4;if(!this.snd.free(0))return;const p=this.pos,S=this.S,sx=Math.sin(this.camYaw),cz=Math.cos(this.camYaw),L=[];
    for(const r of this.people){if(!r.on||r.st!=='flee')continue;const dx=r.x-p.x,dz=r.z-p.z,d=Math.hypot(dx,dz);if(d>14+S*6)continue;const front=dx*sx+dz*cz>-S*.5;L.push([d*(front?1:2.5)*(.7+Math.random()*.6),r]);}
    if(!L.length)return;L.sort((a,b)=>a[0]-b[0]);if(this.snd.has('t_fire'))for(const[,r]of L.slice(0,12))if(this.ruin.f.some(f=>Math.hypot(f.x-r.x,f.z-r.z)<4+f.s))return this.shout('fire',r);this.shout('flee',L[0][1]);},
};
