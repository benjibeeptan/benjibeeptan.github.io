// What the dog notices, and which move it answers with. Nothing here changes the controls: it only plays moves from moves.js on top.
import { MOVES } from './moves.js';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const IDLE={any:['lookL','lookAround','tilt','tiltTwice','sniffGround','sniffAir','scratchEar','stretchBack','yawn','sitDown','earFlick','earsUp','lickNose','snapFly','weightShift','sideEye','pawTap','noddingOff','peekUp'],
  play:['playBow','begUp','pawWave','tippyTaps','buttWiggle','tailChase','hop','spinHop','happyBounce','greet','waveTail','rollOver'],
  grass:['sniffGround','rollOver','digAFew','watchPetals','tailChase','lieDown','snapFly'],big:['howl','snarl','yawn','sitDown','nod','lookAround','stretchBack','lieDown','scratchEar'],
  carry:['regrip','proud','chew','crossEyed','setDownThink','growlShake','sitDown','lookAround','waveTail'],heavy:['strain','haul','regrip','setDownThink','lookBack','proud'],hurt:['lickPaw','holdPaw','whimperLow','shakeHead','lieDown'],rain:['shakeOff','sneeze','shakeOff','lookUp','earFlick']};
const GO={any:['earFlick','lookL','sniffAir','lickNose','happyBounce','lookAround','sideEye','waveTail'],carry:['regrip','proud','growlShake','chew','nod'],heavy:['haul','strain','regrip','growlShake'],hurt:['shakeHead','whimperLow','earFlick'],big:['snarl','earFlick','lookL','nod','lookAround']};
export const Feel={
  // never the same move twice running, and the last few stay out of the hat
  pick_(L){const R=this.mvR||(this.mvR=[]);let n;for(let i=0;i<8;i++){n=L[Math.random()*L.length|0];if(!R.includes(n))break;}R.push(n);if(R.length>5)R.shift();return n;},
  play_(n,o){(this.mvN||(this.mvN={}))[n]=1;return this.dog.act(n,o);},
  react(n,o={},gap=.8){const T=this.rxT||(this.rxT={});if((T[n]||0)>this.t)return;T[n]=this.t+gap;this.play_(n,{lay:'hit',...o});},
  // a hit, answered from the side it came from
  hurtFeel(n,dir){const D=dir?[dir.x*Math.cos(this.yaw)-dir.z*Math.sin(this.yaw),dir.x*Math.sin(this.yaw)+dir.z*Math.cos(this.yaw)]:[rnd(-1,1),0],g=cl(.7+n/16,.7,1.4);
    if(Math.random()<.22)this.react('yelpHop',{gain:g});else if(Math.abs(D[0])>Math.abs(D[1]))this.react('flinchL',{side:D[0]<0?1:-1,gain:g});else this.react(D[1]<0?'flinchFront':'flinchBack',{gain:g});
    this.afterT=this.t+1.1;},
  blastFeel(d,s){const S=this.S;if(d<S*1.6+s*2){this.react(Math.random()<.5?'duckDown':'startle',{gain:cl(s/S*2+.5,.6,1.2)},2.4);this.scare=this.t+1;}else if(d<S*6+18&&Math.random()<.5)this.react(Math.random()<.5?'startle':'earsUp',{gain:.6},4);},
  feel(dt){const st=this.dog.st,A=this.dog.act_,t=this.t,S=this.S,p=this.pos,play=this.mode==='play',v=Math.hypot(this.vel.x,this.vel.z)/S,go=this.inp&&this.inp.go,C=!!this.ph.stick,hv=C&&st.heavy,hurt=this.hp<35;
    st.pain=play&&this.hurtT>.12?1:0;st.limp=play&&hurt?cl((38-this.hp)/20):0;const wet=this.wasWet&&!this.air;st.swim=wet&&S<4.5?1:0;st.face=play&&this.hp<22?'sad':null;let fear=(this.scare||0)>t?.8:0;
    if(this.mode==='title'){if(!A.busy('act')&&(this.tiT=(this.tiT??1.5)-dt)<0){this.tiT=rnd(1,2.5);this.play_(this.pick_(['tilt','tiltTwice','yawn','lickNose','earFlick','sideEye','waveTail','earsUp','sneeze','nod','lookL','pawWave']));}return;}
    if(!play){if(this.mode==='end'&&!A.busy('act'))this.play_(this.pick_(['tilt','pawWave','begUp','waveTail','lickNose','proud']));A.stop('hit',3);return;}
    const E=this.fe_||(this.fe_={sn:this.cnt.snacks,air:false,wet:false,bark:0,dash:0,st:this.sT,v:0,n:0});
    // eating
    if(this.cnt.snacks!==E.sn){if(this.cnt.snacks>E.sn&&(E.eT||0)<t){E.eT=t+.35;const r=Math.random();this.play_(r<.45?'chompL':r<.7?'chompDeep':r<.82?'gulp':r<.92?'tossGulp':'lipLick',{lay:'eat'});}E.sn=this.cnt.snacks;}
    if(E.air&&!this.air)this.play_('pounceLand',{lay:'leg',gain:cl(.7+S*.02)});E.air=this.air;
    if(E.wet&&!wet){E.wT=t+.25;}if(E.wT&&t>E.wT&&!wet){E.wT=0;if(S<9)this.react('wetShake',{},2);}E.wet=wet;
    if(A.wet&&S<9)for(let i=0;i<3;i++)this.fx.add(0,p.x+rnd(-.4,.4)*S,p.y+rnd(.6,1.3)*S,p.z+rnd(-.4,.4)*S,.05*S,{vx:rnd(-3,3)*S,vy:rnd(1,3)*S,vz:rnd(-3,3)*S,g:6,l:.5,c:[.8,.93,1],a:.8});
    if(this.barkT>E.bark+.1)this.play_(S>9?'barkLow':this.pick_(['barkFront','barkLow','barkJump']),{lay:'bark'});E.bark=this.barkT;if(this.dashT>0&&E.dash<=0)this.play_('pushOff',{lay:'leg'});E.dash=this.dashT;
    if((this.sT||0)>(E.st||0)*1.02){this.react('growBig',{},3);}E.st=this.sT;
    if(E.v>S*0+3.2&&v<1.4&&!go&&!this.air)this.play_('skidStop',{lay:'leg'});E.v=Math.max(v,E.v-dt*14);
    if(this.bumpT>(E.bT||0)){E.bT=this.bumpT;this.react('bonk',{gain:.9},.5);}
    // hangers-on, fire underfoot, things overhead
    if(this.cling.length)this.react(Math.random()<.55?'biteBack':'bronco',{},1.3);
    if((E.q=(E.q||0)-dt)<0){E.q=.25;let hot=0,fx=0,fz=0;for(const f of this.ruin.f){const dx=f.x-p.x,dz=f.z-p.z,d=Math.hypot(dx,dz);if(d<S*1.1+f.s*1.4&&f.s>S*.10){hot=1;fx=dx;fz=dz;break;}}if(hot){const back=fx*Math.sin(this.yaw)+fz*Math.cos(this.yaw)<-S*.3;this.react(back?'hotButt':Math.random()<.5?'hotFeet':'recoilHeat',{side:fx*Math.cos(this.yaw)-fz*Math.sin(this.yaw)>0?-1:1},3.2);fear=.5;}
      const up=this.enemies.reduce((n,e)=>n+(e.k==='jet'||e.k==='heli'?1:0),0);if(up>E.n)this.react('lookUp',{gain:.8},6);E.n=up;
      // something worth a glance: whoever is closest and in front
      let b=null,bd=S*5+9;const see=(x,z,w=1)=>{const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)*w;if(d<bd&&d>S*.6&&Math.abs(wrap(Math.atan2(dx,dz)-this.yaw))<1.7){bd=d;b=[x,z];}};
      if((E.gz=(E.gz||0)-.25)<0){E.gz=rnd(.7,2.2);if(Math.random()<.72){for(const r of this.people)if(r.on)see(r.x,r.z);for(const e of this.enemies)if(e.st!=='cling')see(e.x,e.z,.6);see(this.owner.x,this.owner.z,.5);}E.g=b;}}
    if(!C&&Math.abs(this.cur.x)<.25&&E.g){const a=wrap(Math.atan2(E.g[0]-p.x,E.g[1]-p.z)-this.yaw);st.lookY=cl(st.lookY+a*.55,-1.1,1.1);st.lookP+=S>3?.18:-.05;}
    st.fear=fear;
    // left alone it finds something to do, and on the move it never holds one pose for long
    const calm=v<.25&&!go&&!this.air&&!this.climb&&!(this.slide>0)&&!(this.daze>0)&&!wet&&this.sitT<=0;
    if(!calm){if(E.idle>0){A.stop('act',9);E.idle=0;E.wait=rnd(1.5,4);}E.wait=(E.wait??3)-dt;if(E.wait<0&&!A.busy('act')&&!A.busy('hit')&&!this.air&&v>.3){E.wait=rnd(2.2,6);this.play_(this.pick_(hv?GO.heavy:C?GO.carry:hurt?GO.hurt:S>9?GO.big:GO.any),{gain:.75});}}
    else{E.idle=(E.idle||0)+dt;if(E.idle>.9&&!A.busy('act')&&!A.busy('hit')&&(E.w2=(E.w2??0)-dt)<0){E.w2=rnd(.25,1.5);let L=hv?IDLE.heavy:C?IDLE.carry:hurt?IDLE.hurt:this.rainy_&&Math.random()<.5?IDLE.rain:S>9?IDLE.big:Math.random()<.42?IDLE.play:this.world.grass(p.x,p.z)<0&&Math.random()<.5?IDLE.grass:IDLE.any;this.play_(this.pick_(L));}}
    if((this.afterT||0)>0&&t>this.afterT){this.afterT=0;if(Math.random()<.7)this.react(this.pick_(hurt?['whimperLow','holdPaw','woozy']:['shakeHead','snarl','whimperLow','shakeOff']),{gain:.9},2.5);}
    const od=Math.hypot(this.owner.x-p.x,this.owner.z-p.z);if(od<S*2+6&&C&&!hv)this.react('greet',{gain:.8},7);},
};
