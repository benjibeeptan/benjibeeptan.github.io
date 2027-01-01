import*as E from './engine.js';import{compute,rides}from'./plan.js';
let net,R;const days=new Map(),get=f=>fetch(new URL('../data/'+f,import.meta.url)).then(r=>{if(!r.ok)throw Error(f);return r.json()});
const ready=Promise.all([get('core.json'),get('roads.json')]).then(([c,r])=>{net=E.makeNet(c);R=E.makeRoads(r);
  const lines=[];for(let u=0;u<R.n;u++)for(const[v,,]of R.adj[u])if(v>u)lines.push(R.y[u],R.x[u],R.y[v],R.x[v]);
  postMessage({k:'base',lat:net.lat,lon:net.lon,names:c.stops.map(s=>s[0]),lines:new Float32Array(lines)})}).catch(e=>postMessage({k:'fail',e:String(e)}));
let latest=0;
onmessage=async e=>{if(e.data.ride){await ready;const{from,who,t,weekend}=e.data.ride;return postMessage({k:'ride',n:e.data.n,r:rides({R},from,who,t,weekend)})}const{n,plan}=e.data;latest=n;try{await ready;if(!days.has(plan.date))days.set(plan.date,get('d/'+plan.date+'.json').then(d=>E.makeDay(net,d)));const day=await days.get(plan.date);if(n!==latest)return;
  postMessage({k:'plan',n,r:compute({net,R,day},plan)})}catch(x){days.delete(plan.date);postMessage({k:'err',n,e:String(x&&x.stack||x)})}};
