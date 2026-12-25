importScripts('match.js');
let db;
const ready = (async () => {
  const r = await fetch('data.bin.gz');
  if (!r.ok) throw new Error('data ' + r.status);
  let buf = await r.arrayBuffer();
  // Some servers unzip it on the way, so only unzip if it still looks zipped.
  const b = new Uint8Array(buf, 0, 2);
  if (b[0] === 0x1f && b[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  db = Match.decode(buf);
  postMessage({ type: 'ready', geo: db.geo, topics: [...new Set(db.ind.map(i => i[4]))] });
})();
ready.catch(e => postMessage({ type: 'error', message: String(e) }));
onmessage = async ({ data: m }) => {
  try { await ready; } catch { return; }
  if (m.type === 'lookup') postMessage({ type: 'found', id: m.id, hit: Match.lookup(db, m.code, m.iso, m.y0, m.len, m.ys), ...Match.search(db, m.ys, {}) });
  else postMessage({ type: m.quick ? 'guess' : 'found', id: m.id, ...Match.search(db, m.ys, m) });
};
