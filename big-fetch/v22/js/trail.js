// Where each stick is, and where the girl waits for it. Every errand crosses a different part of the map,
// and she moves on as soon as the stick is in the dog's mouth, so the way back is never the way there.
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
//            stick near      girl waits near   what the sign says while carrying
const TRAIL=[ [null,          null,             'Bring it back!'],
              [[-466,-26],    [-352,-176],      'Take it to Shinjuku!'],
              [[-60,-210],    [15,116],         'Take it to the castle!'],
              [null,          [-52,352],        'Take it to Tokyo Tower!'],   // the lamp is at the festival
              [null,          [322,-222],       'Take it to the temple!'],    // the train is wherever the train is
              [null,          [-458,52],        'Take it to the lake!'],
              [null,          null,             'Bring it home!'] ];
export const Trail={
  // nearest open ground: no wall within m metres, not in water, not on a road
  open(x,z,m=3){const W=this.world;for(let r=0;r<60;r+=2)for(let k=0,n=r?Math.ceil(r*2):1;k<n;k++){const a=k/n*6.283,u=x+Math.cos(a)*r,v=z+Math.sin(a)*r;if(W.water(u,v)<m+1||W.road(u,v)<1||W.hill(u,v)>.2||this.inB(u,v,m))continue;let ok=true;W.near(W.cells,u,v,m,o=>{if(!o.food&&o.sz>1&&Math.hypot(o.x-u,o.z-v)<m*.7)ok=false;});if(ok)return[u,v];}return[x,z];},
  // where stick i lies. The cherry tree is a real one, dug up
  spot(i){const p=TRAIL[i][0];return p&&this.open(p[0],p[1],2.4);},
  cherry(i){const p=TRAIL[i][0];let b=null,bd=1e9;this.world.near(this.world.cells,p[0],p[1],90,o=>{if(o.k!=='cherry1')return;const d=Math.hypot(o.x-p[0],o.z-p[1])+(this.world.grass(o.x,o.z)<0?0:60);if(d<bd){bd=d;b=o;}});return b;},
  // the girl goes on ahead
  moveOn(i){const p=TRAIL[i][1];this.home=p?this.open(p[0],p[1],3.2):[...this.start];this.owner.x=this.home[0];this.owner.z=this.home[1];return TRAIL[i][2];},
  // snacks along the way for a small dog, so there is always something to eat
  crumbs(put){const L=[[-262,58],[-466,-26],[-352,-176],[-60,-210],[15,116],[-200,262]];for(let i=1;i<L.length;i++){const[a,b]=L[i-1],[c,d]=L[i],n=Math.hypot(c-a,d-b)/7;for(let k=0;k<n;k++){const u=k/n;for(let j=0;j<2;j++){const x=a+(c-a)*u+(Math.random()-.5)*34,z=b+(d-b)*u+(Math.random()-.5)*34;if(!this.inB(x,z,.6))put(x,z);}}}},
};
