"""Everybody's hiring. Sunny early-seventies soul: congas, a singing bass, two saxes and strings, 108 bpm."""
from kit import *
T = 3
s = Song('boom2', 108, 56 * 4, swing=.05, grid=.25, seed=13, human=.007)
V = {'Cj': (36, 'E3 B3 D4 G4'), 'Em7': (40, 'G3 B3 D4 F#4'), 'Fj': (41, 'A3 C4 E4 G4'), 'Gs': (43, 'A3 C4 F4 G4'), 'Dm9': (38, 'F3 C4 E4 A4'), 'A7': (33, 'G3 C#4 F4 A4')}
VA = ['Cj', 'Em7', 'Fj', 'Gs']; BB = ['Fj', 'Em7', 'Dm9', 'Cj', 'Fj', 'A7', 'Dm9', 'Gs']
form = VA + VA * 2 + VA * 2 + BB + VA * 2 + VA * 2 + BB + VA
sec = lambda b: 0 if b < 4 else 1 if b < 12 else 2 if b < 20 else 3 if b < 28 else 4 if b < 36 else 5 if b < 44 else 6 if b < 52 else 7
bs, ep, gt, st, dr, cg, vb, br = [], [], [], [], [], [], [], []
for b, c in enumerate(form):
    k = sec(b); o = b * 4; r, v = V[c]; r += T - 12 if r + T > 43 else T; v = [n(x) + T for x in v.split()]; nx = V[form[(b + 1) % 56]][0]; nx += T - 12 if nx + T > 43 else T
    th = 3 if c in ('Dm9', 'Em7') else 4
    bs += [(o, r, .7, 100), (o + .75, r, .2, 70), (o + 1, r + 7, .4, 86), (o + 1.5, r + 12, .4, 92), (o + 2, r + 9 if th == 4 else r + 10, .4, 82), (o + 2.5, r + 7, .4, 86), (o + 2.75, r + th, .2, 72), (o + 3, r + 2, .4, 82), (o + 3.5, nx - 1, .4, 90)] if b % 2 == 0 else \
          [(o, r, 1.1, 100), (o + 1.25, r + 7, .2, 74), (o + 1.5, r + 12, .7, 92), (o + 2.5, r + 7, .4, 84), (o + 3, r + th, .2, 76), (o + 3.25, r + th + 1, .2, 74), (o + 3.5, nx + 2, .4, 90)]
    ep += [(o + t, p, d, vv) for t, d, vv in ([(0, 1.3, 68), (1.5, 1.8, 60)] if b % 2 == 0 else [(0, .6, 66), (.75, 1.1, 58), (2.5, 1.2, 62)]) for p in v]
    if k: gt += [(o + t, p + 12, .12, vv) for t, vv in ((1, 78), (1.75, 46), (3, 80), (3.25, 44), (3.75, 50)) for p in v[1:]]
    if k >= 2: st += [(o, p + 12, 4.05, 66) for p in v[1:]]
    dr += [(o, 36, .2, 98), (o + 1.5, 36, .2, 62), (o + 2, 36, .2, 84), (o + 2.75, 36, .2, 66)] + [(o + t, 38, .2, 88) for t in (1, 3)] + [(o + t, 38, .1, 28) for t in (1.75, 2.25, 3.75)]
    dr += [(o + i / 4, 42, .1, 62 if i % 4 == 0 else 46 if i % 2 == 0 else 32) for i in range(16)] + [(o + i / 2, 54, .1, 58 if i % 2 else 38) for i in range(8)]
    if k in (3, 6): dr += [(o + t, 39, .1, 76) for t in (1, 3)]
    if b % 8 == 3: dr += [(o + 3 + i / 4, [38, 48, 45, 43][i], .2, 70 + 8 * i) for i in range(4)]
    if b in (4, 12, 20, 28, 36, 44): dr.append((o, 49, 1, 78))
    cg += [(o + t, d, .15, vv) for t, d, vv in ((0, 64, 70), (.5, 62, 52), (.75, 62, 60), (1, 63, 88), (1.5, 62, 50), (1.75, 64, 66), (2.25, 64, 74), (2.5, 62, 54), (3, 63, 90), (3.5, 64, 80), (3.75, 64, 70))]
    if k in (2, 5): br += [(o + t, p + 12, d, 88) for t, d in ((3.25, .2), (3.5, .4)) for p in v[1:]] if b % 2 else []
A = "0:G5:1.4~-1 1.5:E5:.45 2:D5:.45 2.5:E5:1.4 | .5:G5:.45 1:B5:.9 2:A5:.45 2.5:G5:1.4 | 0:A5:1.4~-1 1.5:G5:.45 2:E5:.45 2.5:C5:1.4 | .5:D5:.45 1:E5:.45 1.5:D5:2.2 | 0:E5:.9 1:D5:.45 1.5:G4:.7 2.5:C5:1.4 | 0:B4:.9 1:C5:.45 1.5:D5:2.2 | 0:F5:.9 1:E5:.45 1.5:C5:.7 2.5:A5:1.4~-1 | 0:G5:3.4"
B = "0:A5:1.9 2:C6:1.4 3.5:B5:.45 | 0:B5:1.4 1.5:G5:2.3 | 0:F5:1.9 2:A5:1.4 3.5:G5:.45 | 0:E5:3.4 | 0:A5:1.9 2:C6:1.4 3.5:D6:.45 | 0:E6:.9 1:D6:.45 1.5:B5:.45 2:C#6:.9 3:A5:.9 | 0:D6:1.4 1.5:C6:.45 2:A5:.9 3:F5:.9 | 0:G5:3.4"
SOLO = "0:B5:2.4~-2 2.5:A5:.2 2.75:G5:.2 3:E5:.9 | 0:F#5:.45 .5:G5:2.4~-1 3:E5:.45 3.5:D5:.45 | 0:C5:.45 .5:E5:.45 1:G5:.45 1.5:A5:2.3~-2 | 0:C6:1.4~-1 1.5:A5:.45 2:G5:.45 2.5:F5:1.4 | 0:E5:.2 .25:G5:.2 .5:B5:.45 1:D6:1.9~-1 3:C6:.2 3.25:B5:.2 3.5:G5:.45 | 0:B5:3.4~-1 | 0:A5:.45 .5:G5:.45 1:E5:.45 1.5:C5:.45 2:D5:.45 2.5:E5:.45 3:G5:.9 | 0:D5:1.4 1.5:F5:.45 2:G5:1.8"
s.part('kit', dr, 0, drums=True, db=-21.5, hp=40, lp=12000, verb=.1)
s.part('congas', cg, 0, drums=True, db=-24.5, pan=.4, hp=90, lp=9000, verb=.18)
s.part('bass', bs, 33, db=-20.5, hp=42, lp=3500, verb=.03)
s.part('rhodes', ep, 4, db=-26, pan=-.3, hp=150, lp=6500, verb=.18)
s.part('guitar', gt, 28, db=-31, pan=.55, hp=300, lp=8000, verb=.1)
s.part('strings', st, 48, db=-27.5, pan=-.1, hp=180, lp=6500, verb=.4)
s.part('sax', line(A, 4, 92, tr=T - 12) + line(A, 12, 94, tr=T - 12) + line(SOLO, 28, 98, tr=T - 12) + line(A, 36, 96, tr=T - 12), 65, db=-20.5, pan=-.18, hp=130, lp=8500, verb=.28, sing=.2)
s.part('sax2', line(A, 12, 80, tr=T - 24) + line(A, 36, 82, tr=T - 24), 66, db=-25, pan=.3, hp=110, lp=6500, verb=.28, sing=.16)
s.part('flute', line(B, 20, 88, tr=T) + line(B, 44, 90, tr=T) + line(A, 36, 74, tr=T), 73, db=-23, pan=.2, hp=250, lp=9000, verb=.35, sing=.14)
s.part('hi strings', line(B, 20, 80, tr=T) + line(B, 44, 86, tr=T), 48, db=-26, pan=-.35, hp=250, lp=8000, verb=.4)
s.part('brass', br, 61, db=-28, pan=.35, hp=200, lp=8000, verb=.25)
s.part('vibes', line("0:G5:.9 1:B5:.9 2:D6:1.8 | | 0:E5:.9 1:G5:.9 2:C6:1.8 | ", 0, 74, tr=T) + line("0:G5:.9 1:B5:.9 2:D6:1.8 | | 0:E5:.9 1:G5:.9 2:C6:1.8 | ", 52, 74, tr=T), 11, db=-26, pan=.25, hp=250, verb=.35)
mix(s, 1.6, 6000, target=-17)
