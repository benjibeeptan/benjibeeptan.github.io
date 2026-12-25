/* Finds the stretch of real data whose shape is closest to a drawn line.
   Runs in a worker on the page and in Node for the tests. */
(function (root) {
'use strict';
const N = 40;                                    // points each shape is compared at
const LENS = [10, 12, 15, 19, 24, 30, 38, 48, 60]; // window lengths tried, in years of data

// Years when a line on the chart is mostly a record of war or disaster. The page is playful, so
// it never offers these as "your year looks like...".
const NOT_A_JOKE = [['AF',1975,2030],['RW',1990,2002],['SY',2010,2030],['YE',2011,2030],['SS',2008,2030],['SO',1980,2030],
  ['UA',2014,2030],['IQ',1980,2018],['KW',1989,1993],['LR',1988,2005],['SL',1990,2003],['BA',1990,1998],['KH',1968,1993],
  ['LB',1975,1992],['LB',2019,2030],['SD',2010,2030],['PS',2000,2030],['ET',1974,1992],['ET',2019,2023],['HT',2009,2030],
  ['LY',2010,2021],['KP',1990,2030],['ER',1996,2030],['BI',1992,2006],['CD',1990,2006],['CF',2002,2030],['TL',1974,2003],
  ['AO',1975,2003],['MZ',1977,1993],['BD',1970,1975],['VN',1960,1976],['LA',1960,1976],['LK',2004,2010],['MM',2020,2030],
  ['HR',1990,1996],['RS',1990,2001],['IR',1978,1990],['XK',1989,2002],['ID',1963,1968],['CN',1958,1963],['VE',2013,2030],['SV',1979,1992],['NI',1978,1990],['GW',1997,2000],['TD',1965,1991],['UG',1970,1987],['NG',1966,1971]];

const FAMILIAR = new Set(('AU NZ US GB IE CA FR DE IT ES PT GR NL BE CH AT SE NO DK FI IS PL HU CZ RU TR JP CN KR IN ID TH VN ' +
  'MY SG PH HK TW AR BR CL CO PE MX CU JM ZA EG MA KE NG GH SA AE IL PK BD LK NP FJ VE 1W').split(' '));

function decode(buf) {
  const dv = new DataView(buf), n = dv.getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const off = 4 + n, len = (buf.byteLength - off) / 2, raw = new Uint16Array(len);
  for (let i = 0; i < len; i++) raw[i] = dv.getUint16(off + i * 2, true);
  let at = 0;
  const series = meta.series.map(([ind, geo, y0, len, lo, hi], id) => {
    const s = { id, ind, geo, y0, len, lo, hi, at }; at += len; return s;
  });
  const bans = {};
  for (const [c, a, b] of NOT_A_JOKE) (bans[c] = bans[c] || []).push([a, b]);
  for (const s of series) s.ban = bans[meta.geo[s.geo][1]] || null;
  return { ind: meta.ind, geo: meta.geo, series, raw };
}

const value = (db, s, i) => s.lo + db.raw[s.at + i] / 65535 * (s.hi - s.lo);
const banned = (s, a, b) => !!s.ban && s.ban.some(([x, y]) => a <= y && b >= x);

function resample(ys, n) {
  const out = new Float64Array(n), k = (ys.length - 1) / (n - 1);
  for (let i = 0; i < n; i++) {
    const p = i * k, j = Math.min(ys.length - 2, p | 0), f = p - j;
    out[i] = ys[j] * (1 - f) + ys[j + 1] * f;
  }
  return out;
}
function znorm(a) {
  let m = 0, v = 0;
  for (const x of a) m += x;
  m /= a.length;
  for (const x of a) v += (x - m) * (x - m);
  const sd = Math.sqrt(v / a.length) || 1e-9;
  return Float64Array.from(a, x => (x - m) / sd);
}
function corr(a, b) { let s = 0; const x = znorm(a), y = znorm(b); for (let i = 0; i < x.length; i++) s += x[i] * y[i]; return s / x.length; }

/* Two hand-drawn bumps rarely land on exactly the right year, so allow each point to
   line up with a neighbour up to `band` steps away. Returns the average gap. */
function warpGap(a, b, band) {
  const n = a.length; let prev = new Float64Array(n + 1).fill(Infinity), cur = new Float64Array(n + 1);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    cur.fill(Infinity);
    for (let j = Math.max(1, i - band); j <= Math.min(n, i + band); j++) {
      const d = a[i - 1] - b[j - 1], off = i === j ? 0 : 0.02;
      cur[j] = d * d + off + Math.min(prev[j], cur[j - 1], prev[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[n] / n;
}
const slope = a => { const o = new Float64Array(a.length - 2); for (let i = 0; i < o.length; i++) o[i] = a[i + 2] - a[i]; return o; };

function windowValues(db, s, st, L) { const o = new Float64Array(L); for (let i = 0; i < L; i++) o[i] = value(db, s, st + i); return o; }

/* ys: the drawing, left to right, 0 = bottom of the paper, 1 = top.
   opts: geo (index or -1), topic ('' or name), quick (look at a sample, for live guesses), count */
function search(db, ys, opts) {
  const { geo = -1, topic = '', quick = false, count = 9 } = opts || {};
  const lo = Math.min(...ys), hi = Math.max(...ys), flat = hi - lo < 0.045;
  const q = znorm(resample(ys, N)), raw = db.raw, step = quick ? 5 : 1, cand = [];
  const KEEP = quick ? 30 : 500; let floor = -2;
  const w = new Float64Array(N);
  for (let si = quick ? (opts.seed || 0) % step : 0; si < db.series.length; si += step) {
    const s = db.series[si];
    if (geo >= 0 && s.geo !== geo) continue;
    if (topic && db.ind[s.ind][4] !== topic) continue;
    const span = s.hi - s.lo, big = Math.max(Math.abs(s.lo), Math.abs(s.hi));
    let lastL = 0;
    for (const L0 of LENS) {
      const L = Math.min(L0, s.len);
      if (L === lastL) break;
      lastL = L;
      const hop = Math.max(1, Math.round(L / 10)), k = (L - 1) / (N - 1);
      for (let st = s.len - L; st >= 0; st -= hop) {
        const at = s.at + st;
        let mn = 65535, mx = 0;
        for (let i = 0; i < L; i++) { const v = raw[at + i]; if (v < mn) mn = v; if (v > mx) mx = v; }
        const range = (mx - mn) / 65535;
        let score;
        if (flat) {
          const mid = Math.abs(s.lo + (mx + mn) / 131070 * span);
          if (!mid || L < 15 || mx === mn) continue;
          score = 1 - range * span / mid;
        } else {
          // Skip wobbles that are too small to mean anything.
          if (range < 0.3 || range * span < 0.15 * big) continue;
          let m = 0, v = 0, d = 0;
          for (let i = 0; i < N; i++) {
            const p = i * k, j = p | 0, f = p - j, a = raw[at + j], x = f ? a + (raw[at + j + 1] - a) * f : a;
            m += x; v += x * x; d += x * q[i];
          }
          const sd = Math.sqrt(v / N - (m / N) * (m / N));
          score = d / N / sd;
        }
        if (score <= floor) continue;
        if (banned(s, s.y0 + st, s.y0 + st + L - 1)) continue;
        cand.push({ s, st, L, r: score });
        if (cand.length > KEEP * 4) { cand.sort((a, b) => b.r - a.r); cand.length = KEEP; floor = cand[KEEP - 1].r; }
      }
    }
  }
  cand.sort((a, b) => b.r - a.r);
  if (cand.length > KEEP) cand.length = KEEP;

  const dq = slope(q);
  for (const c of cand) {
    const known = FAMILIAR.has(db.geo[c.s.geo][1]) ? 0.02 : 0;
    if (flat) { c.score = c.r + known; continue; }
    resample(windowValues(db, c.s, c.st, c.L), N).forEach((x, i) => { w[i] = x; });
    const z = znorm(w);
    c.score = 0.5 * c.r + 0.3 * (1 - warpGap(q, z, 3) / 2) + 0.2 * corr(dq, slope(z)) + known;
  }
  cand.sort((a, b) => b.score - a.score);

  // Keep the list varied: one per statistic (unless that's all there is), at most two per place.
  const out = [], byInd = {}, byGeo = {};
  for (const c of cand) {
    if (out.length >= count) break;
    if (byInd[c.s.ind] || (geo < 0 && (byGeo[c.s.geo] || 0) >= 2)) continue;
    byInd[c.s.ind] = 1; byGeo[c.s.geo] = (byGeo[c.s.geo] || 0) + 1;
    out.push(describe(db, c.s, c.st, c.L, flat ? 1 : c.r, flat));
  }
  return { flat, results: out };
}

function describe(db, s, st, L, r, flat) {
  const [code, noun, unit, fmt, topic] = db.ind[s.ind], [place, iso] = db.geo[s.geo];
  return { code, noun, unit, fmt, topic, place, iso, y0: s.y0 + st, values: Array.from(windowValues(db, s, st, L)), r, flat: !!flat };
}

/* Rebuild one exact result from a shared link. */
function lookup(db, code, iso, y0, L, ys) {
  const k = db.ind.findIndex(i => i[0] === code), g = db.geo.findIndex(x => x[1] === iso);
  const s = db.series.find(s => s.ind === k && s.geo === g && y0 >= s.y0 && y0 + L <= s.y0 + s.len);
  if (!s || L < 5 || banned(s, y0, y0 + L - 1)) return null;
  const v = windowValues(db, s, y0 - s.y0, L), flat = Math.max(...ys) - Math.min(...ys) < 0.045;
  return describe(db, s, y0 - s.y0, L, flat ? 1 : corr(resample(ys, N), resample(v, N)), flat);
}

const api = { decode, search, lookup, resample, corr, N, NOT_A_JOKE };
if (typeof module !== 'undefined') module.exports = api; else root.Match = api;
})(typeof self !== 'undefined' ? self : this);
