// Saving and sharing. Two ways to share:
//  - live: the plan is encrypted in the browser, and only the scrambled copy goes to Firestore. The key sits after the # in the link, which browsers never send to a server.
//  - link: the whole plan travels inside the link itself. Used until FIREBASE is filled in.
export const FIREBASE=null; // {project:'...',key:'...'}
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
export const rid=(n=6)=>b64(crypto.getRandomValues(new Uint8Array(n))).replace(/[-_]/g,'x');
const pipe=async(u,S)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
export const pack=async o=>b64(await pipe(new TextEncoder().encode(JSON.stringify(o)),new CompressionStream('deflate-raw')));
export const unpack=async s=>JSON.parse(new TextDecoder().decode(await pipe(un(s),new DecompressionStream('deflate-raw'))));
// Newest edit wins, separately for the plan and for each person, so two people can edit at once
export function merge(a,b){if(!a||a.id!==b.id)return b;const o=(b.t||0)>(a.t||0)?{...b}:{...a},m=new Map();for(const p of[...a.people,...b.people]){const q=m.get(p.id);if(!q||(p.t||0)>(q.t||0))m.set(p.id,p)}o.people=[...m.values()];return o}
export function live(cfg,id,keyText,base='https://firestore.googleapis.com'){
  const url=`${base}/v1/projects/${cfg.project}/databases/(default)/documents/nights/${id}?key=${cfg.key}`,key=crypto.subtle.importKey('raw',un(keyText),'AES-GCM',false,['encrypt','decrypt']);
  const enc=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12));return b64(iv)+'.'+b64(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await key,new TextEncoder().encode(JSON.stringify(o)))))},
   dec=async s=>{const[a,b]=s.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(a)},await key,un(b))))};
  return{async read(){const r=await fetch(url,{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw Error('read '+r.status);const f=(await r.json()).fields||{};if(!f.plan)return null;const o=await dec(f.plan.stringValue);o.people=await Promise.all(Object.keys(f).filter(k=>k.startsWith('p_')).map(k=>dec(f[k].stringValue)));return o},
   async write(parts){const fields={};for(const[k,v]of Object.entries(parts))fields[k]={stringValue:await enc(v)};const r=await fetch(url+Object.keys(fields).map(k=>'&updateMask.fieldPaths=%60'+k+'%60').join(''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});if(!r.ok)throw Error('write '+r.status)}}}
export const newKey=()=>b64(crypto.getRandomValues(new Uint8Array(16)));
