/* Tough Crowd listening maths, shared by the web page and the offline test harness.
   Everything here is plain JavaScript with no dependencies, so the exact same code
   that is scored offline is the code that runs in the browser. */
(function (root) {
  'use strict';
  const TC = {};

  /* ---------- small helpers ---------- */
  const pct = (a, p) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
  const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
  const std = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
  const semi = f => 12 * Math.log2(f / 100);
  TC.pct = pct; TC.mean = mean; TC.semi = semi;

  TC.rmsDb = function (b) { let s = 0; for (let i = 0; i < b.length; i++) s += b[i] * b[i]; const r = Math.sqrt(s / b.length); return r > 0 ? 20 * Math.log10(r) : -120; };

  // Autocorrelation pitch, 70-420 Hz. Returns Hz or 0 when there is no clear pitch.
  TC.pitch = function (b, sr) {
    const n = b.length, minL = Math.floor(sr / 420), maxL = Math.min(Math.floor(sr / 70), n - 32);
    let e = 0; for (let i = 0; i < n; i++) e += b[i] * b[i];
    if (e < 1e-6) return 0;
    let best = 0, bestL = 0;
    for (let L = minL; L <= maxL; L++) {
      let c = 0; for (let i = 0; i < n - L; i++) c += b[i] * b[i + L];
      c /= e * (n - L) / n;
      if (c > best) { best = c; bestL = L; }
    }
    if (best < 0.6 || !bestL) return 0;
    return sr / bestL;
  };

  /* ---------- FFT and spectral features ---------- */
  function fftMag(x) { // x: Float32Array length power of 2, returns magnitude of first n/2 bins
    const n = x.length, re = Float64Array.from(x), im = new Float64Array(n);
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
    const m = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) m[i] = Math.hypot(re[i], im[i]); return m;
  }
  const melCache = {};
  function melBank(n, sr, bands) {
    const key = n + ':' + sr + ':' + bands; if (melCache[key]) return melCache[key];
    const hz2mel = h => 2595 * Math.log10(1 + h / 700), mel2hz = m => 700 * (10 ** (m / 2595) - 1);
    const lo = hz2mel(80), hi = hz2mel(Math.min(7600, sr / 2 - 100));
    const pts = []; for (let i = 0; i < bands + 2; i++) pts.push(Math.floor(mel2hz(lo + (hi - lo) * i / (bands + 1)) / (sr / n)));
    const bank = []; for (let b = 0; b < bands; b++) bank.push([pts[b], pts[b + 1], pts[b + 2]]);
    return (melCache[key] = bank);
  }
  TC.BANDS = 16;
  // Per-frame features from the newest ~40 ms of audio.
  TC.frameFeatures = function (buf, sr) {
    let n = 1; while (n * 2 <= Math.min(buf.length, Math.round(sr * 0.04))) n *= 2;
    const x = new Float32Array(n), off = buf.length - n;
    for (let i = 0; i < n; i++) x[i] = buf[off + i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));
    const mag = fftMag(x), binHz = sr / n;
    let tot = 0, cen = 0, low = 0, logSum = 0, cnt = 0;
    for (let i = 1; i < mag.length; i++) {
      const p = mag[i] * mag[i] + 1e-12, hz = i * binHz;
      if (hz > 7600) break;
      tot += p; cen += p * hz; if (hz < 400) low += p; logSum += Math.log(p); cnt++;
    }
    const flat = Math.exp(logSum / cnt) / (tot / cnt);
    const bank = melBank(n, sr, TC.BANDS), mel = new Float64Array(TC.BANDS);
    bank.forEach(([a, b, c], k) => { let s = 0; for (let i = a; i <= c; i++) { const w = i <= b ? (i - a) / Math.max(1, b - a) : (c - i) / Math.max(1, c - b); s += w * mag[i] * mag[i]; } mel[k] = Math.log10(s + 1e-10); });
    let z = 0; for (let i = off + 1; i < buf.length; i++) if ((buf[i] >= 0) !== (buf[i - 1] >= 0)) z++;
    return { centroid: cen / tot, flat, low: low / tot, zcr: z / n, mel };
  };

  /* ---------- segment features ----------
     A segment is a voiced stretch (pitch present, short gaps allowed): roughly one
     syllable or a held sound. Ums and uhs are long, steady voiced segments. */
  TC.FEATURE_NAMES = ['dur', 'f0spread', 'f0slope', 'f0rel', 'dbstd', 'dbrel', 'cen', 'censtd', 'flat', 'low', 'zcr', 'flux', 'voicedfrac']
    .concat(Array.from({ length: TC.BANDS }, (_, i) => 'mel' + i));
  TC.segmentFeatures = function (fr, ctx) { // fr: frames [{t,db,f0,centroid,flat,low,zcr,mel}], ctx: {f0med, dbmed}
    const t0 = fr[0].t, t1 = fr[fr.length - 1].t, dur = Math.max(0.01, t1 - t0);
    const f0s = fr.filter(f => f.f0).map(f => semi(f.f0));
    const tt = fr.filter(f => f.f0).map(f => f.t);
    let slope = 0;
    if (f0s.length > 2) { const mt = mean(tt), mf = mean(f0s); let a = 0, b = 0; for (let i = 0; i < f0s.length; i++) { a += (tt[i] - mt) * (f0s[i] - mf); b += (tt[i] - mt) ** 2; } slope = b ? a / b : 0; }
    const dbs = fr.map(f => f.db);
    let flux = 0;
    for (let i = 1; i < fr.length; i++) { let d = 0; const a = fr[i].mel, b = fr[i - 1].mel, ma = mean(Array.from(a)), mb = mean(Array.from(b)); for (let k = 0; k < a.length; k++) d += ((a[k] - ma) - (b[k] - mb)) ** 2; flux += Math.sqrt(d / a.length); }
    flux /= Math.max(1, fr.length - 1);
    const melMean = Array.from({ length: TC.BANDS }, (_, k) => mean(fr.map(f => f.mel[k])));
    const mm = mean(melMean);
    return [dur, f0s.length ? pct(f0s, 0.8) - pct(f0s, 0.2) : 0, Math.max(-40, Math.min(40, slope)), f0s.length ? pct(f0s, 0.5) - (ctx.f0med || 0) : 0,
      std(dbs), mean(dbs) - (ctx.dbmed || mean(dbs)), mean(fr.map(f => f.centroid)) / 1000, std(fr.map(f => f.centroid)) / 1000, mean(fr.map(f => f.flat)),
      mean(fr.map(f => f.low)), mean(fr.map(f => f.zcr)), flux, f0s.length / fr.length]
      .concat(melMean.map(v => v - mm));
  };

  /* ---------- segmenter ----------
     Feed frames in time order. Calls onSegment(frames) for each voiced stretch. */
  TC.Segmenter = function (onSegment, opts) {
    opts = opts || {};
    const gap = opts.gap ?? 0.12, minDur = opts.minDur ?? 0.15, maxDur = opts.maxDur ?? 2.5;
    let cur = null, last = 0;
    this.push = function (f) {
      if (f.voice && f.f0) {
        if (!cur) cur = [];
        cur.push(f); last = f.t;
      } else if (cur) {
        if (f.t - last > gap) { this.flush(); }
        else cur.push(f);
      }
    };
    this.flush = function () {
      if (cur) {
        while (cur.length && !cur[cur.length - 1].f0) cur.pop();
        const d = cur.length ? cur[cur.length - 1].t - cur[0].t : 0;
        if (d >= minDur && d <= maxDur && cur.length >= 4) onSegment(cur);
      }
      cur = null;
    };
  };

  /* ---------- classifier ----------
     model = {mean:[], scale:[], layers:[{W:[[...]], b:[...]}...]} from the training script.
     Returns the probability that a segment is an um or uh. */
  TC.classify = function (model, feats) {
    if (!model) return 0;
    let x = feats.map((v, i) => (v - model.mean[i]) / (model.scale[i] || 1));
    model.layers.forEach((L, li) => {
      const y = L.b.map((b, j) => { let s = b; for (let i = 0; i < x.length; i++) s += x[i] * L.W[i][j]; return s; });
      x = li < model.layers.length - 1 ? y.map(v => Math.max(0, v)) : y;
    });
    return 1 / (1 + Math.exp(-x[0]));
  };

  /* ---------- the old hand-written rule, kept as a baseline ---------- */
  TC.ruleIsFiller = function (feats) {
    const dur = feats[0], spread = feats[1];
    return dur >= 0.22 && dur <= 2.0 && spread < 2.5;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = TC; else root.TC = TC;
})(typeof self !== 'undefined' ? self : this);
