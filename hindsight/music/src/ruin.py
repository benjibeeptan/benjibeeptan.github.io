"""Run on the banks. Fast, lopsided, and the jazz band from the boom falls to pieces in the middle."""
from kit import *
s = Song('ruin', 152, 188, seed=11, human=.004)
r = random.Random(4)
A0, B0, C0, D0, E0, F0 = 0, 32, 64, 92, 124, 164      # A 8x4, B 8x4, C 8x3.5, D 8x4, B again 10x4, E 9x4
bass, dr, timp, pn, brass, lead, tbn, xyl, trem, siren, hits, org = ([] for _ in range(12))
OST = ['C2', 'C2', 'Eb2', 'C2', 'Gb2', 'F2', 'C2', 'B1']
def groove(o, beats, lv=1, shift=0, dens=1):
    for i in range(int(beats * 2)):
        bass.append((o + i / 2, n(OST[i % 8]) + shift, .42, 104 if i % 2 == 0 else 84))
    for i in range(int(beats)):
        dr.append((o + i, 36, .2, 112)); dr.append((o + i + .5, 38 if i % 2 else 36, .2, 100 if i % 2 else 74))
        dr.append((o + i, 42, .1, 80)); dr.append((o + i + .5, 42, .1, 62))
        if i % 2: dr.append((o + i, 38, .2, 114))
        if dens > 1 and i % 4 == 3: dr.extend((o + i + k / 4, [38, 48, 45, 43][k], .2, 88 + k * 8) for k in range(4))
dim = lambda root: [root, root + 3, root + 6, root + 9]
def scramble(o, beats, base, vel, p=.85):
    x = base
    for i in range(int(beats * 4)):
        x += r.choice([-1, 1, -1, 1, 3, -3, 6, -6]); x = max(base - 8, min(base + 12, x))
        if r.random() < p: xyl.append((o + i / 4, x, .2, vel + (14 if i % 4 == 0 else 0)))
# the Hindsight tune, bent into C minor with the wrong fifth
BAD = """0:Eb5:.9 1:D5:.4 1.5:Gb4:.9 2.5:C5:.4 3:C5:.9 | 0:B4:.9 1:C5:.4 1.5:Db5:1.4 3:Gb5:.9 | 0:Eb5:.9 1:D5:.4 1.5:Gb4:.9 2.5:Eb5:1.4 | 0:Ab5:.9 1:G5:.4 1.5:Gb5:.9 2.5:Eb5:1.4 |
0:F5:.9 1:E5:.4 1.5:C5:.9 2.5:Ab4:1.4 | 0:Gb4:.4 .5:A4:.4 1:C5:.4 1.5:Eb5:.4 2:Gb5:1.9~-2 | 0:D5:.9 1:Eb5:.4 1.5:C5:.9 2.5:B4:1.4 | 0:C5:1.9 2:Gb5:.4 2.5:F5:.4 3:Eb5:.4 3.5:Db5:.4"""
ROOTS = [48, 47, 48, 44, 41, 42, 43, 48]
def theme(o, bars, oct=0, bars_text=BAD):
    lead.extend((x[0] + o, x[1] + oct, x[2], 100, x[4]) for x in line(bars_text))
    tbn.extend((x[0] + o, x[1] - 18 + oct, x[2], 96, 0) for x in line(bars_text))        # a tritone under the tune
# A: the run starts
groove(A0, 32, dens=1)
for b in range(8):
    o = A0 + b * 4
    for t in (0, .75, 1.5, 2.25, 3) if b % 2 == 0 else (.5, 1.25, 2, 2.5, 3.5): pn += [(o + t, p, .3, 78 + b * 3) for p in dim(60 + (b % 4 == 3))]
    if b in (3, 5, 7): brass += [(o + 3, p, .3, 108) for p in (60, 61, 66, 67)] + [(o + 3.5, p, .3, 112) for p in (61, 62, 67, 68)]
    trem += [(o, p, 4, 50 + b * 6) for p in (72 + b // 2, 78 + b // 2)]
scramble(A0 + 16, 16, 79, 66)
# B: the tune, wrong
groove(B0, 32, dens=2); theme(B0, 8)
for b in range(8):
    o = B0 + b * 4; pn += [(o + t, p, .22, 84) for t in (.5, 1.5, 2.5, 3.5) for p in dim(ROOTS[b] + 12)]
    timp += [(o, 36, .8, 104), (o + 1.5, 42, .4, 92), (o + 3, 36, .4, 98)]
siren += [(B0 + 28, 67, 4, 80, -12)]
# C: seven-eight, everyone counting differently
for b in range(8):
    o = C0 + b * 3.5; sh = [0, 0, 3, 3, 6, 6, 5, 1][b]
    for i, p in enumerate(['C2', 'C3', 'C2', 'Eb2', 'Gb2', 'C2', 'B1']): bass.append((o + i / 2, n(p) + sh, .4, 106 if i in (0, 3, 5) else 86))
    for t, d in ((0, 36), (.5, 42), (1, 42), (1.5, 38), (2, 42), (2.5, 36), (3, 38)): dr.append((o + t, d, .2, 108 if d != 42 else 70))
    hits += [(o + t, 48 + sh, .4, 108) for t in (0, 1.5, 2.5)]
    xyl += [(o + i / 4, 72 + sh + [0, 3, 6, 9, 11, 9, 6, 3, 1, 4, 7, 10, 8, 5][i], .2, 84) for i in range(14)]
    brass += [(o + 2.5, p + sh, .9, 104) for p in (54, 60, 61, 66)]
    trem += [(o, 84 + sh, 3.5, 74), (o, 85 + sh, 3.5, 74)]
timp += [(C0 + 24.5 + i / 4, 36 + i % 2 * 6, .2, 60 + i * 4) for i in range(14)]
# D: the boom band comes back on, playing on a record that won't hold its speed
import boom_notes as J
sc = lambda x, lo, hi, o: [(t[0] - lo + o,) + tuple(t[1:4]) for t in x if lo <= t[0] < hi]
jk = sc(J.dr, 160, 192, D0); jb = sc(J.bass, 160, 192, D0); jh = sc(J.tpt, 160, 192, D0); jr = sc(J.ep, 160, 192, D0)
for b in (3, 6, 7): hits += [(D0 + b * 4 + t, 47, .3, 90) for t in (1, 2.5)]
dr += [(D0 + 28 + i / 8, 38, .1, 40 + i * 2.4) for i in range(32)]
# B again, higher, with everything on
groove(E0, 40, dens=2, shift=0); theme(E0, 8, 0); theme(E0 + 8, 8, 1)
scramble(E0, 40, 84, 70, .7)
for b in range(10):
    o = E0 + b * 4; timp += [(o, 36, .8, 106), (o + 1.5, 42, .4, 94), (o + 2.5, 37, .4, 90), (o + 3, 36, .4, 100)]
    brass += [(o + t, p + b % 3, .3, 108) for t in (1.5, 3.5) for p in (60, 61, 66, 71)]; dr.append((o, 49, 1, 100))
    trem += [(o, 78 + b, 4, 70 + b * 3), (o, 79 + b, 4, 70 + b * 3)]
siren += [(E0 + 8, 72, 8, 84, 7), (E0 + 24, 79, 8, 90, -12), (E0 + 36, 67, 4, 96, 12)]
# E: the crash, then a clock ticking in an empty bank
brass += [(F0, p, 3, 116) for p in (48, 54, 59, 60, 61, 66)]; hits += [(F0, 36, 2, 120), (F0, 48, 2, 118)]; timp += [(F0, 36, 3, 116)]; dr += [(F0, 49, 2, 118), (F0, 57, 2, 112), (F0, 36, .3, 120)]
dr += [(F0 + 4 + i, 76 if i % 2 else 77, .1, 104) for i in range(16)]
pn += line("0:C3:3 1:Eb5:.9 2:D5:.4 2.5:Gb4:2 | 0:B2:3 1:B4:.9 2:C5:.4 2.5:Db5:1.4 | 0:Gb2:3 1:Eb5:.9 2:Gb5:.4 2.5:C6:2", 42, 84)
trem += [(F0 + 4, 60, 20, 62), (F0 + 4, 66, 20, 64), (F0 + 12, 61, 12, 74)]
dr += [(F0 + 16 + i / 4, 38 if i % 4 else 36, .1, 40 + i * 2.2) for i in range(32)]; timp += [(F0 + 20 + i / 4, 36, .2, 50 + i * 4) for i in range(16)]
groove_end = [bass.append((F0 + 20 + i / 2, n(OST[i]), .4, 70 + i * 4)) for i in range(8)]
def record(x, song, lo=D0, hi=D0 + 32):              # wow, flutter, a jump, then the needle drags to a stop
    spb = 60 / song.bpm; i0, i1 = int(lo * spb * SR), int(hi * spb * SR); m = i1 - i0; t = np.arange(m) / m
    rate = 1 + .035 * np.sin(2 * np.pi * 7 * t) + .012 * np.sin(2 * np.pi * 41 * t); rate *= np.where(t > .8, np.clip(1 - (t - .8) / .2, 0, 1) ** .7, 1)
    pos = np.cumsum(rate); j = (t > .45) & (t < .56); step = int(spb * SR * .75); pos[j] = pos[np.argmax(j)] + (np.arange(j.sum()) % step)     # stuck groove
    pos = np.clip(pos, 0, m - 2); k = pos.astype(int); f = (pos - k)[:, None]; src = x[i0:i1].copy(); y = np.zeros_like(x); y[i0:i1] = src[k] * (1 - f) + src[k + 1] * f; return y
def glide(notes):                                    # sirens: slow slides, built from chip notes
    out = []
    for t, p, d, v, g in notes:
        m = int(d * 8); out += [(t + i / 8, p + g * i / m, .14, v) for i in range(m)]
    return out
s.part('kit', dr, 0, bank='muse', drums=True, db=-19.5, hp=35, verb=.08)
s.part('bass', bass, 38, db=-21, hp=38, lp=2600, verb=.03)
s.part('chipbass', [(a, p + 12, d, v) for a, p, d, v in bass], chip=dict(duty=.5, sus=.3, dec=9, harm=16), db=-27, lp=3500, verb=.05)
s.part('piano', pn, 0, db=-23, pan=-.3, hp=120, lp=8000, verb=.18)
s.part('lead', lead, chip=dict(duty=.25, sus=.7, vib=.3), db=-22.5, pan=.12, hp=250, lp=8000, verb=.22)
s.part('trombone', tbn, 57, db=-23.5, pan=-.18, hp=90, lp=6000, verb=.2)
s.part('brass', brass, 61, db=-22.5, pan=.3, hp=110, lp=8000, verb=.25)
s.part('timpani', timp, 47, db=-23, hp=40, lp=4000, verb=.3)
s.part('xylo', xyl, 13, db=-27, pan=.5, hp=300, lp=9000, verb=.2)
s.part('tremolo', trem, 44, db=-26, pan=-.45, hp=200, lp=7000, verb=.35)
s.part('siren', glide(siren), chip=dict(wave='tri', sus=1, vib=0), db=-30, pan=-.2, hp=200, lp=5000, verb=.5)
s.part('hits', hits, 55, db=-24, hp=60, lp=8000, verb=.25)
for nm, x, pr, d, db in (('j-kit', jk, 0, True, -24), ('j-bass', jb, 33, False, -23), ('j-mute', jh, 59, False, -21), ('j-rhodes', jr, 4, False, -25)):
    s.part(nm, x, pr, drums=d, db=db, hp=140, lp=3400, verb=.12, fx=record)
mix(s, 1.7, 5000, target=-17.5)
