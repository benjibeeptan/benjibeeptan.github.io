// Last Way Home engine: timetable search, road times, fares, carpools. No DOM in here, so it runs in a worker and in tests.
export const MODE=['train','metro','light rail','bus','ferry','bus'];
const WALK=78; // metres a minute in a straight line, which allows for streets not being straight
const NEAR=1100, HOP=300, INF=99999;
const KY=111000, KX=92300;
export const dist=(a,b)=>Math.hypot((a[0]-b[0])*KY,(a[1]-b[1])*KX);

export function makeNet(core){
  const n=core.stops.length, lat=new Float64Array(n), lon=new Float64Array(n);
  core.stops.forEach((s,i)=>{lat[i]=s[1];lon[i]=s[2]});
  const cell=.01, grid=new Map(), k=(a,b)=>Math.floor(a/cell)*100000+Math.floor(b/cell);
  for(let i=0;i<n;i++){const q=k(lat[i],lon[i]);(grid.get(q)||grid.set(q,[]).get(q)).push(i)}
  const near=(p,r)=>{const o=[],c=Math.ceil(r/(cell*KX));
    for(let y=-c;y<=c;y++)for(let x=-c;x<=c;x++)for(const i of grid.get(k(p[0]+y*cell,p[1]+x*cell))||[]){const d=dist(p,[lat[i],lon[i]]);if(d<=r)o.push([i,Math.ceil(d/WALK)])}
    return o};
  const foot=Array(n);
  const hops=i=>foot[i]||(foot[i]=near([lat[i],lon[i]],HOP).filter(x=>x[0]!==i).map(x=>[x[0],x[1]+2]));
  const pats=core.pats.map(([r,h,q,f])=>{let a=0;const s=q.map((d,i)=>a=i?a+d:d);return{r,h,s,f}});
  return{n,lat,lon,near,hops,pats,core};
}
export function makeDay(net,day){
  const{core,pats}=net, T=[];let pf=0,tot=0;
  for(const row of day){pf+=row[0];let t=0;const pr=core.profs[pf],p=pats[pr[0]];for(let i=1;i<row.length;i++){t=i===1?row[1]:t+row[i];T.push([pf,t]);tot+=p.s.length-1}}
  const ds=new Int32Array(tot),as=new Int32Array(tot),dt=new Int16Array(tot),at=new Int16Array(tot),tr=new Int32Array(tot),fl=new Uint8Array(tot);let c=0;
  const trip=new Int32Array(T.length);
  T.forEach(([pf,t],ti)=>{const[pi,run,wait]=core.profs[pf],p=pats[pi];trip[ti]=pi;
    for(let i=1;i<p.s.length;i++){ds[c]=p.s[i-1];as[c]=p.s[i];dt[c]=t;t+=run.charCodeAt(i-1)-40;at[c]=t;t+=wait?wait.charCodeAt(i-1)-40:0;tr[c]=ti;
      fl[c]=p.f?((+p.f[i-1]&1)|(+p.f[i]&2)):0;c++}});
  const order=(key,rev)=>{const cnt=new Int32Array(3200);for(let i=0;i<tot;i++)cnt[key[i]+1]++;for(let i=1;i<3200;i++)cnt[i]+=cnt[i-1];const o=new Int32Array(tot);for(let i=0;i<tot;i++)o[cnt[key[i]]++]=i;return rev?o.reverse():o};
  return{ds,as,dt,at,tr,fl,trip,tot,nt:T.length,fwd:order(dt),bwd:order(at,true)};
}
// Earliest arrival everywhere, leaving p at minute t
export function scanFrom(net,day,p,t,until=t+240){
  const{n,hops}=net,{ds,as,dt,at,tr,fl,fwd,tot}=day;
  const arr=new Int32Array(n).fill(INF),ready=new Int32Array(n).fill(INF),inC=new Int32Array(n).fill(-1),exC=new Int32Array(n).fill(-1),via=new Int32Array(n).fill(-1),on=new Int32Array(day.nt).fill(-1);
  for(const[i,w]of net.near(p,NEAR)){arr[i]=ready[i]=t+w}
  let lo=0,hi=tot;while(lo<hi){const m=(lo+hi)>>1;dt[fwd[m]]<t?lo=m+1:hi=m}
  for(let x=lo;x<tot;x++){const c=fwd[x],d=dt[c];if(d>until)break;const q=tr[c];
    if(on[q]<0){if(ready[ds[c]]<=d&&!(fl[c]&1))on[q]=c;else continue}
    const s=as[c],a=at[c];
    if(!(fl[c]&2)&&a<arr[s]){arr[s]=a;if(a+3<ready[s])ready[s]=a+3;inC[s]=on[q];exC[s]=c;via[s]=-1;
      for(const[h,w]of hops(s))if(a+w<arr[h]){arr[h]=a+w;if(a+w<ready[h])ready[h]=a+w;inC[h]=-1;exC[h]=-1;via[h]=s}}}
  return{arr,inC,exC,via,p,t};
}
// Latest departure from everywhere, to reach p by minute t
export function scanTo(net,day,p,t,from=t-210){
  const{n,hops}=net,{ds,as,dt,at,tr,fl,bwd,tot}=day;
  const dep=new Int32Array(n).fill(-1),need=new Int32Array(n).fill(-1),inC=new Int32Array(n).fill(-1),exC=new Int32Array(n).fill(-1),via=new Int32Array(n).fill(-1),on=new Int32Array(day.nt).fill(-1);
  for(const[i,w]of net.near(p,NEAR)){dep[i]=need[i]=t-w}
  let lo=0,hi=tot;while(lo<hi){const m=(lo+hi)>>1;at[bwd[m]]>t?lo=m+1:hi=m}
  for(let x=lo;x<tot;x++){const c=bwd[x],a=at[c];if(a<from)break;const q=tr[c];
    if(on[q]<0){if(need[as[c]]>=a&&!(fl[c]&2))on[q]=c;else continue}
    const s=ds[c],d=dt[c];
    if(!(fl[c]&1)&&d>dep[s]){dep[s]=d;if(d-3>need[s])need[s]=d-3;inC[s]=c;exC[s]=on[q];via[s]=-1;
      for(const[h,w]of hops(s))if(d-w>dep[h]){dep[h]=d-w;if(d-w>need[h])need[h]=d-w;inC[h]=-1;exC[h]=-1;via[h]=s}}}
  return{dep,inC,exC,via,p,t};
}
const leg=(net,day,a,b)=>{const p=net.pats[day.trip[day.tr[a]]],r=net.core.routes[p.r];
  return{mode:r[1],line:r[0].replace(/^\d+(T\d+|M1)$/,'$1 replacement bus'),to:net.core.heads[p.h],from:net.core.stops[day.ds[a]][0],off:net.core.stops[day.as[b]][0],dep:day.dt[a],arr:day.at[b],fs:day.ds[a],ts:day.as[b],km:track(net,day,a,b)}};
// rail fares go by track length, so follow the line station by station
const track=(net,day,a,b)=>{let d=0;for(let c=a;c<=b;c++)d+=dist(at(net,day.ds[c]),at(net,day.as[c]));return d*1.05/1000};
const walk=(a,b)=>({walk:1,min:Math.max(1,Math.ceil(dist(a,b)/WALK))});
const at=(net,i)=>[net.lat[i],net.lon[i]];
const finish=(net,legs,start,end,peakDay)=>{
  const ride=legs.filter(l=>!l.walk);return{start,end,min:end-start,legs,fare:opal(net,ride,peakDay)}};
export function tripHome(net,day,sc,home,peakDay){
  const dw=dist(sc.p,home)/WALK;let best=dw<=25?sc.t+Math.ceil(dw):INF,bi=-1;
  for(const[i,w]of net.near(home,NEAR))if(sc.exC[i]>=0||sc.via[i]>=0){const a=sc.arr[i]+w;if(a<best){best=a;bi=i}}
  if(best>=INF)return null;
  if(bi<0)return{start:sc.t,end:best,min:best-sc.t,legs:[{walk:1,min:best-sc.t}],fare:0};
  const legs=[walk(at(net,bi),home)];let s=bi,g=0;
  while(g++<30){if(sc.via[s]>=0){legs.unshift(walk(at(net,sc.via[s]),at(net,s)));s=sc.via[s];continue}
    if(sc.exC[s]<0)break;const l=leg(net,day,sc.inC[s],sc.exC[s]);legs.unshift(l);s=l.fs}
  const f=walk(sc.p,at(net,s));legs.unshift(f);
  const first=legs.find(l=>!l.walk),pre=legs.slice(0,legs.indexOf(first)).reduce((a,l)=>a+l.min,0);
  const o=finish(net,legs,sc.t,best,peakDay);o.leave=Math.max(sc.t,first.dep-pre);o.wait=first.dep-pre-sc.t;return o}
export function tripTo(net,day,sc,home,peakDay){
  const dw=dist(sc.p,home)/WALK;let best=dw<=25?sc.t-Math.ceil(dw):-1,bi=-1;
  for(const[i,w]of net.near(home,NEAR))if(sc.inC[i]>=0||sc.via[i]>=0){const d=sc.dep[i]-w;if(d>best){best=d;bi=i}}
  if(best<0)return null;
  if(bi<0)return{start:best,end:sc.t,min:sc.t-best,legs:[{walk:1,min:sc.t-best}],fare:0};
  const legs=[walk(home,at(net,bi))];let s=bi,g=0;
  while(g++<30){if(sc.via[s]>=0){legs.push(walk(at(net,s),at(net,sc.via[s])));s=sc.via[s];continue}
    if(sc.inC[s]<0)break;const l=leg(net,day,sc.inC[s],sc.exC[s]);legs.push(l);s=l.ts}
  const last=legs.filter(l=>!l.walk).pop(),e=walk(at(net,s),sc.p);legs.push(e);
  return finish(net,legs,best,last.arr+legs.slice(legs.lastIndexOf(last)+1).reduce((a,l)=>a+l.min,0),peakDay)}

// Adult Opal fares, 14 July 2025 table, held for 2026-27. [up to km, peak, off-peak]
export const OPAL={rail:[[10,4.33,3.03],[20,5.38,3.76],[35,6.20,4.34],[65,8.28,5.79],[999,10.66,7.46]],road:[[3,3.30,2.31],[8,4.49,3.14],[999,5.77,4.03]],ferry:[[9,7.35,7.35],[999,9.20,9.20]],cap:{week:19.30,end:9.65},transfer:2,airport:18.61};
function opal(net,ride,peakDay){
  let f=0,prev=null;const g=[];
  for(const l of ride){const m=l.mode<2?'rail':l.mode===4?'ferry':l.mode===5?'free':'road',d=m==='rail'?l.km:dist(at(net,l.fs),at(net,l.ts))/1000;
    if(m==='free')continue;const k=g[g.length-1];
    if(k&&k.m===m){k.d+=d}else g.push({m,d,t:l.dep,air:0});
    if(l.mode===0&&/(International|Domestic) Airport/.test(l.from+l.off))g[g.length-1].air=OPAL.airport}
  for(const k of g){const h=k.t%1440,pk=peakDay&&k.t<1440&&((h>=390&&h<600)||(h>=900&&h<1140)),r=OPAL[k.m].find(x=>k.d<=x[0]);
    let c=r[pk?1:2];if(prev)c=Math.max(0,c-OPAL.transfer);f+=c+k.air;prev=k}
  return Math.round(f*100)/100}

// Roads
export function makeRoads(R){
  const n=R.n.length/2,y=new Float64Array(n),x=new Float64Array(n);let a=0,b=0;for(let i=0;i<n;i++){a+=R.n[2*i];b+=R.n[2*i+1];y[i]=a/1e4;x[i]=b/1e4}
  const adj=Array.from({length:n},()=>[]);let u=0;for(let i=0;i<R.e.length;i+=5){u+=R.e[i];const v=u+R.e[i+1],m=R.e[i+2]*10,s=R.e[i+3]/60;adj[u].push([v,m,s]);adj[v].push([u,m,s])}
  return{n,y,x,adj,cache:new Map()}}
const SN=new Map();const snap=(R,p)=>{const k=p.join();if(SN.has(k))return SN.get(k);let b=0,d=1e9;for(let i=0;i<R.n;i++){const q=Math.hypot((R.y[i]-p[0])*KY,(R.x[i]-p[1])*KX);if(q<d){d=q;b=i}}const o=[b,d];SN.set(k,o);return o};
function spread(R,p){const k=p[0].toFixed(4)+','+p[1].toFixed(4);if(R.cache.has(k))return R.cache.get(k);
  const[s,d]=snap(R,p),T=new Float64Array(R.n).fill(1e9),M=new Float64Array(R.n);T[s]=0;const h=[[0,s]];
  const push=e=>{let i=h.push(e)-1;while(i){const q=(i-1)>>1;if(h[q][0]<=h[i][0])break;[h[q],h[i]]=[h[i],h[q]];i=q}},pop=()=>{const r=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[i][0]<=h[c][0])break;[h[c],h[i]]=[h[i],h[c]];i=c}}return r};
  while(h.length){const[t,u]=pop();if(t>T[u])continue;for(const[v,m,w]of R.adj[u])if(t+w<T[v]){T[v]=t+w;M[v]=M[u]+m;push([t+w,v])}}
  const o={T,M,s,d};R.cache.set(k,o);return o}
export const traffic=t=>{const h=((t/60)%24+24)%24;return h>=15&&h<19?1.5:h>=7&&h<22?1.25:1.1};
export function drive(R,a,b){const A=spread(R,a),[t,d]=snap(R,b),off=(A.d+d)*1.3;
  if(dist(a,b)<400)return{min:3,km:dist(a,b)*1.4/1000};
  return{min:A.T[t]+off/1000/25*60+2,km:(A.M[t]+off)/1000}}

// UberX-style estimate. Uber does not publish its rates, so these come from a calculator matched to its published Sydney averages.
export const RIDE={base:3.05,km:1.67,min:.46,least:10};
export function surge(t,weekend){const h=((t/60)%24+24)%24;return weekend&&(h>=23||h<3.5)?1.35:h>=23||h<5?1.15:1}
export const rideFare=(d,s=1)=>Math.max(RIDE.least,(RIDE.base+RIDE.km*d.km+RIDE.min*d.min)*s);

const perms=a=>a.length<2?[a]:a.flatMap((x,i)=>perms([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
// one car, from `from` to several places, in the best order
function route(R,from,pts,end){let best=null;
  for(const o of perms(pts.map((_,i)=>i))){let m=0,k=0,at=from;const eta=[];for(const i of o){const d=drive(R,at,pts[i]);m+=d.min+(at===from?0:1);k+=d.km;eta[i]=m;at=pts[i]}
    if(end){const d=drive(R,at,end);m+=d.min;k+=d.km}
    if(!best||m<best.min)best={min:m,km:k,order:o,eta}}return best}
// cheapest way to split a group over rideshares of up to 4
export function splitRides(R,from,who,s,rev,slack=20){
  const n=who.length;if(!n)return[];const S=[];
  for(let m=1;m<1<<n;m++){const id=[];for(let i=0;i<n;i++)if(m>>i&1)id.push(i);if(id.length>4)continue;
    const r=route(R,from,id.map(i=>who[i].at));if(id.length>1&&id.some((i,j)=>r.eta[j]>drive(R,from,who[i].at).min+slack))continue;S.push({m,id,r,c:rideFare(r,s)+(id.length-1)*1.5})}
  const by=Array.from({length:n},()=>[]);for(const x of S)by[x.id[0]].push(x);
  const best=Array(1<<n).fill(null);best[0]={c:0};
  const go=m=>{if(best[m])return best[m];let low=0;while(!(m>>low&1))low++;let b=null;for(const x of by[low])if((x.m&m)===x.m){const q=go(m^x.m),c=q.c+x.c;if(!b||c<b.c)b={c,x,p:m^x.m}}return best[m]=b};
  const out=[];let m=(1<<n)-1;go(m);while(m){const b=best[m],solo=b.x.id.map(i=>rideFare(drive(R,from,who[i].at),s)),sum=solo.reduce((a,c)=>a+c,0);
    const ord=rev?[...b.x.r.order].reverse():b.x.r.order;
    out.push({cost:b.x.c,min:b.x.r.min,ids:ord.map(j=>who[b.x.id[j]].id),share:Object.fromEntries(b.x.id.map((i,j)=>[who[i].id,b.x.c*solo[j]/sum])),eta:Object.fromEntries(b.x.id.map((i,j)=>[who[i].id,b.x.r.eta[j]]))});m=b.p}
  return out}
export function splitOne(R,from,who,s){const r=route(R,from,who.map(w=>w.at)),c=rideFare(r,s)+(who.length-1)*1.5,solo=who.map(w=>rideFare(drive(R,from,w.at),s)),sum=solo.reduce((a,b)=>a+b,0);
  return{cost:c,min:r.min,ids:r.order.map(i=>who[i].id),share:Object.fromEntries(who.map((w,i)=>[w.id,c*solo[i]/sum])),eta:Object.fromEntries(who.map((w,i)=>[w.id,r.eta[i]]))}}
// Who can drive, and who can ride with them
export const canDrive=p=>!!p.car&&p.lic!=='none'&&p.lic!=='L'&&!(p.pre>0)&&!(p.out>0);
export function p1Limit(d,t){const h=((t/60)%24+24)%24;return d.lic==='P1'&&d.age!=='25+'&&(h>=23||h<5)}
export function carpool(R,hub,drivers,riders,times,rev){ // times: clock minutes the car is on the road
  const cars=drivers.map(d=>({d,ride:[],base:drive(R,hub,d.at)}));let left=[...riders];
  const ok=(c,r)=>c.ride.length<Math.min(4,c.d.seats??4)&&!(times.some(t=>p1Limit(c.d,t))&&r.age==='u21'&&c.ride.some(x=>x.age==='u21'));
  for(;;){let b=null;for(const c of cars){const now=route(R,hub,c.ride.map(x=>x.at),c.d.at).min;for(const r of left)if(ok(c,r)){const x=route(R,hub,[...c.ride,r].map(x=>x.at),c.d.at),add=x.min-now;if(add<=25&&(!b||add<b.add))b={c,r,add}}}
    if(!b)break;b.c.ride.push(b.r);left=left.filter(x=>x!==b.r)}
  return{left,cars:cars.map(c=>{const r=route(R,hub,c.ride.map(x=>x.at),c.d.at),o=rev?[...r.order].reverse():r.order;
    return{driver:c.d.id,ids:o.map(i=>c.ride[i].id),min:r.min,km:r.km,base:c.base.min,eta:Object.fromEntries(c.ride.map((x,i)=>[x.id,r.eta[i]])),p1:times.some(t=>p1Limit(c.d,t))}})}}
