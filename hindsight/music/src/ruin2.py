"""Last orders. A bar fight in a saloon, and the piano player will not stop. 140 bpm, and it climbs a key each time round."""
from kit import *
s = Song('ruin2', 140, 68 * 4, seed=29, human=.006)
r = random.Random(12)
V = {'C': (36, 43, 'E4 G4 C5'), 'A7': (33, 40, 'E4 G4 C#5'), 'D7': (38, 33, 'F#4 A4 C5'), 'G7': (31, 38, 'F4 G4 B4'), 'Am': (33, 40, 'E4 A4 C5'), 'E7': (28, 35, 'E4 G#4 D5'), 'F': (29, 36, 'F4 A4 C5')}
A = ['C', 'C', 'A7', 'A7', 'D7', 'G7', 'C', 'G7']; B = ['Am', 'E7', 'Am', 'E7', 'F', 'C', 'D7', 'G7']
plan = [('intro', ['G7'] * 4, 0), ('A', A, 0), ('A2', A, 0), ('B', B, 0), ('stop', ['Am', 'E7', 'Am', 'E7'], 0), ('A3', A, 1), ('mad', A, 1), ('B2', B, 2), ('A4', A, 2), ('end', ['C', 'G7', 'C', 'C'], 2)]
MA = """0:E5:.22 .25:D#5:.22 .5:E5:.22 .75:G5:.45 1.25:C6:.45 1.75:G5:.22 2:E5:.22 2.25:D5:.45 2.75:G4:.45 3.25:C5:.6 | 0:B4:.22 .25:C5:.22 .5:D5:.22 .75:E5:.45 1.25:G5:.45 1.75:E5:.22 2:D5:.45 2.5:D#5:.45 3:E5:.9 |
0:E5:.22 .25:D#5:.22 .5:E5:.22 .75:A5:.45 1.25:C#6:.45 1.75:A5:.22 2:G5:.22 2.25:E5:.45 2.75:C#5:.45 3.25:E5:.6 | 0:A5:.22 .25:G#5:.22 .5:G5:.22 .75:E5:.45 1.25:C#5:.45 1.75:A4:.22 2:Bb4:.22 2.25:B4:.22 2.5:C#5:.22 2.75:D5:.22 3:D#5:.22 3.25:E5:.22 3.5:G5:.4 |
0:F#5:.22 .25:A5:.22 .5:C6:.22 .75:D6:.45 1.25:C6:.45 1.75:A5:.22 2:F#5:.22 2.25:D5:.45 2.75:F#5:.45 3.25:A5:.6 | 0:G5:.22 .25:B5:.22 .5:D6:.22 .75:F6:.45 1.25:D6:.45 1.75:B5:.22 2:G5:.22 2.25:F5:.22 2.5:E5:.22 2.75:D5:.22 3:C5:.22 3.25:B4:.22 3.5:G4:.4 |
0:E5:.45 .5:C6:.22 .75:G5:.45 1.25:E5:.45 1.75:C5:.22 2:E5:.22 2.25:G5:.22 2.5:C6:.22 2.75:E6:.22 3:G6:.45 3.5:E6:.4 | 0:C6:.9 1:G5:.22 1.25:F#5:.22 1.5:F5:.22 1.75:E5:.22 2:D5:.22 2.25:C#5:.22 2.5:D5:.22 2.75:G4:.22 3:B4:.45 3.5:D5:.4"""
AmL = "0:A5:.22 .25:G#5:.22 .5:A5:.22 .75:C6:.22 1:B5:.22 1.25:A5:.22 1.5:G#5:.22 1.75:A5:.22 2:E5:.22 2.25:D#5:.22 2.5:E5:.22 2.75:A5:.22 3:C6:.45 3.5:A5:.4"
E7L = "0:B5:.22 .25:A#5:.22 .5:B5:.22 .75:D6:.22 1:C6:.22 1.25:B5:.22 1.5:A5:.22 1.75:B5:.22 2:G#5:.22 2.25:F5:.22 2.5:E5:.22 2.75:G#5:.22 3:B5:.45 3.5:E5:.4"
MB = f"""{AmL} | {E7L} | {AmL} | {E7L} | 0:A5:.22 .25:C6:.22 .5:F6:.22 .75:C6:.22 1:A5:.22 1.25:C6:.22 1.5:F6:.22 1.75:C6:.22 2:A5:.22 2.25:G5:.22 2.5:F5:.22 2.75:E5:.22 3:D5:.22 3.25:C5:.22 3.5:A4:.4 |
0:G5:.22 .25:C6:.22 .5:E6:.22 .75:C6:.22 1:G5:.22 1.25:C6:.22 1.5:E6:.22 1.75:C6:.22 2:G5:.22 2.25:F5:.22 2.5:E5:.22 2.75:D5:.22 3:C5:.22 3.25:B4:.22 3.5:G4:.4 |
0:F#5:.22 .25:A5:.22 .5:D6:.22 .75:A5:.22 1:F#5:.22 1.25:A5:.22 1.5:D6:.22 1.75:C6:.22 2:B5:.22 2.25:A5:.22 2.5:G5:.22 2.75:F#5:.22 3:E5:.22 3.25:D5:.22 3.5:C5:.4 | 0:B4:.22 .25:C5:.22 .5:C#5:.22 .75:D5:.22 1:D#5:.22 1.25:E5:.22 1.5:F5:.22 1.75:F#5:.22 2:G5:.22 2.25:G#5:.22 2.5:A5:.22 2.75:A#5:.22 3:B5:.45 3.5:G5:.4"""
WHITE = [p for p in range(36, 101) if p % 12 in (0, 2, 4, 5, 7, 9, 11)]
lh, rh, bs, bj, fd, dr, hits, fx = [], [], [], [], [], [], [], []
def gliss(o, a, b, beats, tr=0, vel=92):
    w = [p for p in WHITE if min(a, b) <= p <= max(a, b)]; w = w if b > a else w[::-1]
    rh.extend((o + i * beats / len(w), p + tr, .12, vel) for i, p in enumerate(w))
def octs(notes, v=0): return [x for q in notes for x in (q, (q[0], q[1] + 12, q[2], q[3] - 12 + v, 0))]
bar = 0
for name, chords, tr in plan:
    o0 = bar * 4
    for i, c in enumerate(chords):
        o = o0 + i * 4; lo, fi, v = V[c]; lo += tr; fi += tr; v = [n(x) + tr for x in v.split()]
        if name in ('intro', 'end'): continue
        if name == 'stop':
            for t in (0, 1): lh.extend([(o + t, lo, .2, 112), (o + t, lo + 12, .2, 108)] + [(o + t, p, .2, 104) for p in v]); hits.extend((o + t, p, .2, 100) for p in v); fx.append((o + t, 'punch', 100, -.4 + .8 * t))
            dr.extend([(o, 36, .2, 116), (o + 1, 36, .2, 112), (o, 38, .2, 104), (o + 1, 38, .2, 104)]); continue
        for t in range(4):           # left hand: stride
            b0 = (lo, fi)[t % 2]; lh.extend([(o + t, b0 + 12, .3, 92), (o + t, b0, .3, 84)] + [(o + t + .5, p - 12 * (p > 72), .2, 74) for p in v])
            bs.append((o + t, b0 + (12 if b0 < 31 else 0), .45, 96 - 8 * (t % 2)))
            dr.extend([(o + t, 36, .1, 86), (o + t + .5, 38, .1, 92), (o + t + .25, 38, .1, 44), (o + t + .75, 38, .1, 56), (o + t, 38, .1, 38), (o + t + .5, 42, .1, 60)])
            if name != 'A': bj.extend((o + t + k / 4, v[[0, 2, 1, 2][k]] + 12 * (k == 3 and t % 2), .2, 76 if k else 90) for k in range(4))
        if name in ('mad', 'A4', 'B2'): dr.append((o, 49 if i % 2 == 0 else 57, .5, 92))
    n8 = len(chords)
    if name in ('A', 'A2', 'A3', 'A4'): rh.extend(octs(line(MA, bar, 100, tr=tr)) if name != 'A' else line(MA, bar, 98, tr=tr))
    if name in ('B', 'B2'): rh.extend(octs(line(MB, bar, 98, tr=tr)))
    if name in ('A2', 'A4'): fd.extend((x[0], x[1], x[2] * 1.2, 92, 0) for x in line(MA, bar, 92, tr=tr) if x[0] * 4 % 2 == 0 or r.random() < .5)
    if name in ('B', 'B2'): fd.extend(line(MB, bar, 96, tr=tr))
    if name == 'A3': fd.extend((o0 + i * 4 + t, n(V[c][2].split()[2]) + tr + (0 if t < 2 else -1), 1.9, 92, -1) for i, c in enumerate(chords) for t in (0, 2))
    if name == 'stop':               # the band stops, the pianist doesn't
        for i in range(4):
            o = o0 + i * 4 + 1.5; x = 76 + i * 4
            for k in range(20): rh.append((o + k / 8, x, .12, 98 + r.randint(-8, 8))); x += r.choice([1, 1, -2, 3, 1, -1, 4, -5])
            fx.append((o + 1.5, ['glass', 'chair', 'glass', 'hey'][i], 90, r.uniform(-.6, .6)))
    if name == 'mad':                # elbows, trills, runs, whatever he can reach
        for i, c in enumerate(chords):
            o = o0 + i * 4; v = [n(x) + tr for x in V[c][2].split()]; arp = sorted(p + 12 * k for p in v for k in (0, 1, 2))
            kind = i % 4
            if kind == 0: rh.extend((o + k / 8, arp[k % 9] if k % 18 < 9 else arp[8 - k % 9], .12, 100) for k in range(32))
            elif kind == 1:
                for t in range(4): rh.extend((o + t + k / 8, p, .12, 104) for k in range(6) for p in ((v[2] + 12, v[2] + 24) if k % 2 else (v[1] + 12,))); rh.extend((o + t + .75, 84 + j + t * 2, .2, 108) for j in range(4))
            elif kind == 2: gliss(o, 48, 96, 1, tr); gliss(o + 1, 96, 60, 1, tr); rh.extend((o + 2 + k / 8, v[2] + 12 + (k % 2), .12, 104) for k in range(16))
            else: rh.extend((o + k / 8, 96 + tr - k, .14, 104) for k in range(32))
    if name == 'intro':
        gliss(o0, 43, 96, 1.5); fx.extend([(1.5, 'hey', 100, 0), (2, 'glass', 100, .5)])
        rh.extend((4 + k / 4, p, .2, 88 + k) for k in range(16) for p in (67 + k // 2, 71 + k // 2)); lh.extend((4 + t, p, .3, 90) for t in range(4) for p in (31, 43))
        dr.extend((4 + k / 4, 38, .1, 50 + k * 3) for k in range(16)); fx.append((7, 'chair', 90, -.6))
        rh.extend(line("0:G5:.22 .25:F#5:.22 .5:G5:.22 .75:B5:.22 1:D6:.22 1.25:C#6:.22 1.5:D6:.22 1.75:F6:.22 2:G6:.45 2.5:D6:.22 2.75:B5:.22 3:G5:.45 | 0:D6:.22 .25:B5:.22 .5:G5:.22 .75:F5:.22 1:D5:.22 1.25:B4:.22 1.5:G4:.22 1.75:F4:.22 2:G4:.45 2.5:G5:.45 3:G6:.8", 2, 100))
        for t in (8, 9, 10, 11, 12, 13, 14): lh.extend([(t, 43 if t % 2 else 31, .3, 92)] + [(t + .5, p, .2, 78) for p in (65, 67, 71)]); bs.append((t, 43 if t % 2 else 38, .4, 92)); dr.extend([(t, 36, .1, 84), (t + .5, 38, .1, 92)])
    if name == 'end':
        for t, ps in ((0, 'C3 C4 E4 G4 C5 E5'), (1, 'G2 G3 B3 F4 G4 B4'), (2, 'C3 C4 E4 G4 C5 C6')): lh.extend((o0 + t, n(p) + tr, .5, 110) for p in ps.split()); dr.extend([(o0 + t, 36, .2, 112), (o0 + t, 49, .5, 104)]); bs.append((o0 + t, [38, 33, 38][t], .5, 104)); hits.extend((o0 + t, n(p) + tr, .3, 100) for p in ps.split()[2:5])
        gliss(o0 + 3, 96, 36, 1, 0, 100); lh.extend((o0 + 4, p, 2.5, 116) for p in (36, 37, 41, 42, 47, 48, 54, 55)); fx.extend([(o0 + 4, 'glass', 110, .3), (o0 + 4.5, 'chair', 110, -.5), (o0 + 5.5, 'glass', 70, .7), (o0 + 7, 'hey', 60, 0)])
        rh.extend(line("0:E5:.4 .5:D#5:.4 1:E5:.4 2:C5:.4 3:G4:.4 | 0:C6:.3 1:C6:.2 1.25:D6:.2 1.5:E6:.2 1.75:F6:.2 2:F#6:.2 2.25:G6:.2 2.5:A6:.2 2.75:B6:.2", bar + 2, 84, tr=0)); dr.extend((o0 + 13 + k / 8, 38, .1, 34 + k * 3) for k in range(24)); fx.append((o0 + 15.5, 'punch', 90, -.2))
    # the fight: something lands every bar or so, on the beat
    if name not in ('intro', 'end', 'stop', 'A'):
        for i in range(n8):
            o = o0 + i * 4
            fx.append((o + r.choice([1, 3]), 'punch', 88, r.uniform(-.7, .7)))
            if i % 2: fx.append((o + r.choice([1.5, 2, 3.5]), r.choice(['punch', 'chair', 'glass']), 84, r.uniform(-.8, .8)))
            if i % 4 == 3: fx.append((o + 3, 'glass', 95, r.uniform(-.7, .7))); fx.append((o + 2, 'hey', 84, r.uniform(-.3, .3)))
            if i % 8 == 5: fx.append((o + 2, 'ricochet', 80, r.choice([-.7, .7])))
    bar += n8
assert bar == 68, bar
s.part('tack piano', lh + rh, 3, db=-18, pan=-.05, hp=70, lp=9000, verb=.14, human=.005)
s.part('bass', bs, 32, db=-23.5, hp=42, lp=2500, verb=.05)
s.part('banjo', bj, 105, db=-26, pan=.5, hp=200, lp=8000, verb=.12)
s.part('fiddle', fd, 110, db=-23.5, pan=-.45, hp=220, lp=8000, verb=.18)
s.part('hits', hits, 61, db=-26, pan=.3, hp=150, lp=7000, verb=.25)
s.part('snare', dr, 40, drums=True, db=-24, hp=50, lp=10000, verb=.12)
s.part('fight', [], sfx=fx, db=-23, hp=45, lp=13000, verb=.22)
mix(s, .9, 5500, target=-16.5)
