// Turns a plan into an answer. Pure: same plan in, same answer out.
import*as E from './engine.js';
export const PRICES={pres:3,p:12.9,b:12.9,c:12.9,m:12.9,f:12.9,s:12.9,k:12.9,x:12.9}; // Pintr, Greater Sydney pint average, 181 venues, Dec 2026
export const STEP=10,GOOD=75;
const r2=x=>Math.round(x*100)/100;
export const dow=d=>new Date(d+'T12:00:00Z').getUTCDay();
const HOL=['2027-01-01','2027-01-26','2027-03-26','2027-03-27','2027-03-28','2027-03-29','2027-04-25','2027-04-26'];
// One ride out of `from` for a chosen set of people: everyone in one car, the cheapest split, and what each would pay alone
export function rides(ctx,from,who,t,weekend){
  const s=E.surge(t,weekend),tf=E.traffic(t),W=who.map(p=>({id:p.id,at:p.home.at})),fix=c=>({...c,min:c.min*tf+5,eta:Object.fromEntries(Object.entries(c.eta).map(([k,v])=>[k,t+v*tf+5]))}),sum=L=>L.reduce((a,c)=>a+c.cost,0);
  const alone=Object.fromEntries(W.map(w=>[w.id,E.rideFare(E.drive(ctx.R,from,w.at),s)])),split=E.splitRides(ctx.R,from,W,s,false).map(fix);
  const one=W.length>1&&W.length<=4?[E.splitOne(ctx.R,from,W,s)].map(fix):null;
  return{alone,split,one,splitCost:sum(split),oneCost:one?sum(one):null,surge:s}}
export function compute(ctx,plan){
  const{net,day,R}=ctx,wd=dow(plan.date),peak=wd>0&&wd<5&&!HOL.includes(plan.date),weekend=wd===5||wd===6;
  const people=plan.people.filter(p=>p.home).map(p=>({...p,at:p.home.at})),stops=plan.stops.map(s=>({...s})).sort((a,b)=>a.t-b.t),out={people:{},stops:[],moves:[],warn:[]};
  if(!stops.length)return out;
  // whose house for pres
  const firstOut=stops.find(s=>s.kind!=='pres'&&s.at);
  const auto=stops.find(s=>s.auto);
  if(auto){
    const hosts=people.filter(p=>p.host);
    out.hosts=hosts.map(h=>{const sc=E.scanTo(net,day,h.home.at,auto.t),each=people.filter(p=>p!==h).map(p=>{const pt=E.tripTo(net,day,sc,p.home.at,peak),d=E.canDrive(p)?E.drive(R,p.home.at,h.home.at).min*E.traffic(auto.t):1e9;return{id:p.id,min:Math.min(pt?pt.min:150,d)}});
      let on=0;if(firstOut){const o=onward(h.home.at,firstOut.at,firstOut.t);on=o}
      const sum=each.reduce((a,x)=>a+x.min,0),n=Math.max(1,each.length);
      return{id:h.id,avg:sum/n,worst:each.reduce((a,x)=>x.min>a.min?x:a,{min:0}),on,score:sum/n+on}}).sort((a,b)=>a.score-b.score);
    const pick=(auto.pick&&out.hosts.find(h=>h.id===auto.pick))||out.hosts[0];
    if(pick){const h=people.find(p=>p.id===pick.id);auto.at=h.home.at;auto.name=h.name+"'s place";auto.hostId=h.id;out.host=h.id}
  }
  function onward(a,b,t){const w=E.dist(a,b)/78;if(w<=20)return w;const pt=E.tripTo(net,day,E.scanTo(net,day,b,t),a,peak),d=E.drive(R,a,b).min+5;return pt?Math.min(pt.min,d+10):d}
  const S=stops.filter(s=>s.at);out.stops=S;if(!S.length||!people.length)return out;
  const drivers=people.filter(E.canDrive);
  for(const p of people)out.people[p.id]={cost:{},opal:0};
  const P=out.people,byId=Object.fromEntries(people.map(p=>[p.id,p]));
  // public transport wins if it is quick, or if the ride costs more than 50c for each minute it saves
  const worth=(pt,solo)=>!!pt&&(pt.min<=45||(pt.min<=130&&solo.cost-pt.fare>.5*(pt.min-solo.min)));
  // 1. Getting to the first stop
  {const s=S[0],sc=E.scanTo(net,day,s.at,s.t),tf=E.traffic(s.t-30),hostId=s.hostId;
    const go=people.filter(p=>p.id!==hostId),dr=drivers.filter(p=>p.id!==hostId),cp=E.carpool(R,s.at,dr,go.filter(p=>!dr.includes(p)),[s.t-30,s.t],true);
    out.carsThere=cp.cars.map(c=>({...c,min:c.min*tf,leave:Math.floor(s.t-c.min*tf-3),pick:c.ids.map(i=>({id:i,t:Math.floor(s.t-c.eta[i]*tf-3)}))}));
    if(hostId)P[hostId].there={how:'home'};
    for(const p of go){const o={pt:E.tripTo(net,day,sc,p.home.at,peak)},c=out.carsThere.find(c=>c.driver===p.id||c.ids.includes(p.id));
      if(c)o.lift={driver:c.driver,leave:c.driver===p.id?c.leave:c.pick.find(x=>x.id===p.id).t,km:c.km};
      const d=E.drive(R,p.home.at,s.at);o.solo={cost:E.rideFare(d,E.surge(s.t-d.min,weekend)),min:d.min*tf,leave:Math.floor(s.t-d.min*tf-7)};
      P[p.id].there={...o,how:c?(c.driver===p.id?'drive':'lift'):null}}
    const need=go.filter(p=>{const t=P[p.id].there;if(t.how)return false;if(worth(t.pt,t.solo)){t.how='pt';return false}return true});
    const rs=group(s.at,need,E.surge(s.t,weekend),true);
    for(const g of rs)for(const i of g.ids){const t=P[i].there;t.ride={...g,leave:Math.floor(s.t-g.eta[i]*tf-7),cost:g.share[i]};t.how='ride'}
    for(const p of go){const t=P[p.id].there;if(t.how==='pt')P[p.id].opal+=t.pt.fare;if(t.how==='ride')P[p.id].cost.there=t.ride.cost}
  }
  // 2. Between stops
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],w=Math.ceil(E.dist(a.at,b.at)/78),n=people.length,mv={from:a.id,to:b.id};
    if(w<=18){mv.how='walk';mv.min=w;mv.leave=b.t-w}
    else{const d=E.drive(R,a.at,b.at),dm=d.min*E.traffic(b.t),seats=drivers.length?Math.min(n-drivers.length,drivers.reduce((x,c)=>x+(E.p1Limit(c,b.t)?1:Math.min(4,c.seats??4)),0)):0,rest=n-drivers.length-seats;
      const pt=E.tripTo(net,day,E.scanTo(net,day,b.at,b.t),a.at,peak),cars=Math.ceil(rest/4),fare=E.rideFare(d,E.surge(b.t,weekend)),each=rest?fare*cars/rest:0;
      mv.drive=drivers.length;mv.seats=seats;mv.min=dm;mv.pt=pt;mv.each=each;mv.cars=cars;mv.rest=rest;
      mv.how=!rest?'drive':pt&&pt.min<=45&&each>pt.fare+6?'pt':'ride';mv.leave=mv.how==='pt'?pt.start:Math.floor(b.t-dm-6);if(mv.how==='pt')mv.min=pt.min;
      // the crowd shares the non-driving cost evenly, because who sits where is settled on the night
      const nd=people.filter(p=>!drivers.includes(p));for(const p of nd){const share=rest/nd.length;if(mv.how==='pt')P[p.id].opal+=pt.fare*share;else P[p.id].cost.between=(P[p.id].cost.between||0)+each*share}}
    out.moves.push(mv)}
  // 3. The way home, every ten minutes
  const L=S[S.length-1],t0=Math.max(L.t,Math.ceil(Math.max(L.t,20*60)/STEP)*STEP),t1=29*60;out.grid=[];out.last=L.id;
  const leave=Math.max(t0,Math.min(t1,plan.leave));
  const scans=new Map();
  for(let t=t0;t<=t1;t+=STEP)scans.set(t,E.scanFrom(net,day,L.at,t));
  for(const p of people){const q=P[p.id],d=E.drive(R,L.at,p.home.at);q.grid=[];q.homeHost=E.dist(L.at,p.home.at)<60;
    for(const[t,sc]of scans){const o=E.tripHome(net,day,sc,p.home.at,peak);q.grid.push({t,min:o?o.min:null,fare:o?o.fare:null,kind:!o?'none':kind(o),line:o?o.legs.filter(l=>!l.walk).map(l=>l.line).join(' + '):'',ride:E.rideFare(d,E.surge(t,weekend)),rmin:d.min*E.traffic(t)+5})}
    const ok=q.grid.filter(g=>g.min!=null),best=Math.min(...ok.map(g=>g.min)),lim=Math.max(45,Math.min(GOOD,best*1.6+5));
    q.good=q.grid.map(g=>g.min!=null&&g.min<=lim);const li=q.good.lastIndexOf(true);q.allNight=li>=q.grid.length-7;
    // the last time before the first long gap
    let k=-1;for(let i=0;i<q.good.length;i++){if(q.good[i])k=i;else if(k>=0&&!q.good.slice(i,i+6).some(Boolean))break}
    q.lastGood=k<0?null:q.grid[k].t;q.allNight=k>=q.grid.length-7;
    const tr=q.grid.filter(g=>/train|metro/.test(g.kind)&&g.min<=Math.max(lim,GOOD)&&g.t<28*60);q.lastRail=tr.length?tr[tr.length-1].t:null}
  out.times=[...scans.keys()];
  out.reach=[...scans.values()].map(sc=>{const u=new Uint8Array(net.n);for(let i=0;i<net.n;i++){const m=sc.arr[i]-sc.t;u[i]=m<0||m>254?255:m}return u});
  // 4. Going home at the chosen time
  // same arrival, but wait at the venue rather than at a bus stop
  const later=(pt,home)=>{if(!pt||!pt.fare&&pt.legs.length<2)return pt;const o=E.tripTo(net,day,E.scanTo(net,day,home,pt.end),L.at,peak);return o&&o.start>=leave&&o.legs.some(l=>!l.walk)?{...o,leave:o.start,end:Math.min(o.end,pt.end),min:pt.min}:pt};
  const sc=E.scanFrom(net,day,L.at,leave),sg=E.surge(leave,weekend),tf=E.traffic(leave),go=people.filter(p=>!P[p.id].homeHost),dr=drivers.filter(p=>!P[p.id].homeHost);
  const cp=E.carpool(R,L.at,dr,go.filter(p=>!dr.includes(p)),[leave,leave+20]);
  out.carsHome=cp.cars.map(c=>({...c,min:c.min*tf}));
  for(const p of go){const q=P[p.id],c=cp.cars.find(c=>c.driver===p.id||c.ids.includes(p.id)),d=E.drive(R,L.at,p.home.at),pt=later(E.tripHome(net,day,sc,p.home.at,peak),p.home.at);
    q.back={pt,solo:{cost:E.rideFare(d,sg),min:d.min*tf+5},how:null};if(c){q.back.lift={driver:c.driver,eta:leave+(c.driver===p.id?c.min:c.eta[p.id])*tf};q.back.how=c.driver===p.id?'drive':'lift'}
    else if(worth(pt,q.back.solo))q.back.how='pt'}
  for(const p of people)if(P[p.id].homeHost)P[p.id].back={how:'home'};
  const need=go.filter(p=>!P[p.id].back.how);
  for(const g of group(L.at,need,sg))for(const i of g.ids){const b=P[i].back;b.ride={...g,eta:leave+g.eta[i]*tf+5,cost:g.share[i]};b.how='ride'}
  out.rides=[...new Set(need.map(p=>P[p.id].back.ride&&P[p.id].back.ride.ids.join()))].filter(Boolean).map(k=>k.split(','));
  out.leave=leave;out.surge=sg;
  // 5. Money
  const outs=S.filter(s=>s.kind!=='pres'&&s.price>0),avg=outs.length?outs.reduce((a,s)=>a+s.price,0)/outs.length:0,pr=S.find(s=>s.kind==='pres');
  for(const p of people){const q=P[p.id],c=q.cost;if(q.back.how==='pt')q.opal+=q.back.pt.fare;if(q.back.how==='ride')c.back=q.back.ride.cost;
    const air=q.opal>=E.OPAL.airport;c.opal=air?q.opal:Math.min(q.opal,peak?E.OPAL.cap.week:E.OPAL.cap.end);
    c.pre=pr?(p.pre||0)*(pr.price??PRICES.pres):0;c.drinks=(p.out||0)*avg;
    c.cover=S.reduce((a,s)=>a+(s.cover&&!(s.free!=null&&s.t<=s.free)?+s.cover:0),0);c.extra=S.reduce((a,s)=>a+(+s.extra||0),0);
    c.total=r2(Object.values(c).reduce((a,b)=>a+(b||0),0));q.over=p.budget>0&&c.total>p.budget?r2(c.total-p.budget):0}
  // 6. Things worth knowing
  for(const p of people){if(p.car&&!E.canDrive(p)){const d=p.pre>0||p.out>0;out.warn.push(d?{k:'drinkdrive',id:p.id}:{k:'licence',id:p.id})}}
  for(const c of out.carsHome)if(c.p1)out.warn.push({k:'p1',id:c.driver});
  for(const s of S)if(s.cover&&s.free!=null&&s.t>s.free)out.warn.push({k:'cover',stop:s.id});
  return out;
  function kind(o){const m=o.legs.filter(l=>!l.walk).map(l=>l.mode);if(!m.length)return'walk';return m.includes(1)&&!m.includes(0)?'metro':m.includes(0)?'train':m.includes(4)?'ferry':m.every(x=>x===2)?'light rail':'bus'}
  function group(hub,who,s,rev){const w=who.map(p=>({id:p.id,at:p.home.at})).sort((a,b)=>Math.atan2(a.at[0]-hub[0],a.at[1]-hub[1])-Math.atan2(b.at[0]-hub[0],b.at[1]-hub[1])),o=[];for(let i=0;i<w.length;i+=8)o.push(...E.splitRides(R,hub,w.slice(i,i+8),s,rev));return o}
}
