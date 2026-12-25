// People: how they stand, walk, run and flail. One small rig drives crowds, ninjas, soldiers and the giant robot.
import * as THREE from 'three';
import { rgb } from './models.js';
const M4=THREE.Matrix4;const pick=a=>a[(Math.random()*a.length)|0];
const SH=['#f2efe6','#e8574a','#3f78c9','#f0b93a','#4fa37a','#2c2f3a','#f29ab8','#8d6bc4','#dfe6ea','#ff8b4a'].map(rgb),PA=['#2b3244','#4a4f5a','#8a6f52','#c9b89a','#23262e','#5b7393'].map(rgb),HR=['#1c1714','#2e211a','#4a3022','#8a5a32','#c9c4bd','#d98ab0'].map(rgb),DARK=rgb('#1d1c22'),OLI=rgb('#5e6b45'),IND=rgb('#2b2a45'),SUIT=rgb('#2a3145');
export class Rig{
  constructor(kind='plain'){this.kind=kind;this.x=0;this.y=0;this.z=0;this.a=0;this.p={};this.J={};for(const n of['root','torso','head','uL','uR','fL','fR','tL','tR','sL','sR'])this.J[n]=new M4();
    const k=kind;this.head='head_'+(k==='plain'?pick(['short','short','long','long','cap']):k==='suit'?'short':k==='mech'?'':k);this.torso='torso_'+(k==='plain'?'plain':k);this.top=k==='ninja'?DARK:k==='samurai'?IND:k==='soldier'?OLI:k==='suit'?SUIT:pick(SH);this.bot=k==='ninja'?DARK:k==='samurai'?DARK:k==='soldier'?OLI:k==='suit'?SUIT:pick(PA);this.hair=k==='plain'||k==='suit'?pick(HR):DARK;this.ph=Math.random()*6;this.r=Math.random();this.h=.9+.18*Math.random();if(k!=='plain')this.h=1;}
  pose(o){this.p=o;}
  world(k=1){const p=this.p,J=this.J,h=k*this.h;const s=(m,par,x,y,z,rx,ry,rz)=>{_e.set(rx||0,ry||0,rz||0);m.makeRotationFromEuler(_e);m.setPosition(x*h,y*h,z*h);if(par)m.premultiply(par);return m;};
    _e.set(p.lean||0,this.a,p.roll||0,'YXZ');J.root.makeRotationFromEuler(_e);J.root.setPosition(this.x,this.y+(.80+(p.y||0))*h,this.z);
    s(J.torso,J.root,0,0,0,p.tx||0,p.ty||0,0);s(J.head,J.torso,0,.56,0,p.hx||0,p.hy||0,p.hz||0);
    s(J.uL,J.torso,.23,.47,0,p.al||0,0,p.alz??.12);s(J.uR,J.torso,-.23,.47,0,p.ar||0,0,-(p.arz??.12));s(J.fL,J.uL,0,-.25,0,p.el??-.25);s(J.fR,J.uR,0,-.25,0,p.er??-.25);
    s(J.tL,J.root,.095,0,0,p.ll||0,0,.02+(p.lz||0));s(J.tR,J.root,-.095,0,0,p.lr||0,0,-.02-(p.lz||0));s(J.sL,J.tL,0,-.36,0,p.kl||0);s(J.sR,J.tR,0,-.36,0,p.kr||0);return J;}
  // walking cycle, f = phase, r = 0 walk .. 1 sprint, flail = arms up in panic
  gait(f,r,flail=0){const s=Math.sin(f),c=Math.cos(f),A=.45+.5*r;const p=this.p={y:-.02-.03*Math.abs(c)*r+Math.abs(s)*.03,lean:.05+.22*r,ll:-s*A,lr:s*A,kl:Math.max(0,c)*(.6+.9*r)+.05,kr:Math.max(0,-c)*(.6+.9*r)+.05,al:s*A,ar:-s*A,el:-.3-r*1.1,er:-.3-r*1.1,ty:s*.1,hx:-.05};if(flail){p.al=-2.7+Math.sin(f*1.7)*.5;p.ar=-2.7+Math.cos(f*1.9)*.5;p.el=p.er=-.2;p.alz=.4;p.arz=.4;p.hx=-.2;}return p;}
  draw(bag,k=1,J=this.J){const m=this.kind==='mech',h=k*this.h;const put=(n,M,c)=>{_m.copy(M).scale(_v.setScalar(h));bag(n).put(_m.elements,c,this.r);};const held=(n,H)=>{_g.copy(J.fR).scale(_v.setScalar(h)).multiply(H);bag(n).put(_g.elements,null,0);};
    if(m){const g=this.rgr?'g_':'m_';put(g+'torso',J.torso);put(g+'head',J.head);put(g+'uarm',J.uL);put(g+'uarm',J.uR);put(g+'farm',J.fL);put(g+'farm',J.fR);put(g+'thigh',J.tL);put(g+'thigh',J.tR);put(g+'shin',J.sL);put(g+'shin',J.sR);}
    else{put(this.torso,J.torso,this.top);put(this.head,J.head,this.hair);put('uarm',J.uL,this.top);put('uarm',J.uR,this.top);put('farm',J.fL,this.top);put('farm',J.fR,this.top);put('thigh',J.tL,this.bot);put('thigh',J.tR,this.bot);put('shin',J.sL,this.bot);put('shin',J.sR,this.bot);}
    if(this.kind==='samurai'){put('pauldron',J.uL);put('pauldron',J.uR);}
    if(this.rgr){held('g_gun',HANDG);if(this.hl)return;_g.copy(J.fL).scale(_v.setScalar(h)).multiply(HANDG);bag('g_gun').put(_g.elements,null,0);return;}
    const g=this.kind==='samurai'?'katana':m?'m_katana':this.kind==='soldier'?'rifle':null;if(g)held(g,m||g==='katana'?HAND:HANDG);
    if(this.kind==='ninja'&&this.star)held('shuriken',HAND);}
}
const _e=new THREE.Euler(),_m=new M4(),_g=new M4(),_v=new THREE.Vector3(),HAND=new M4().makeRotationX(.9).setPosition(0,-.29,.02),HANDG=new M4().makeRotationX(1.5).setPosition(0,-.29,.05);
