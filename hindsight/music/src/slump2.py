"""Queue round the block. Slow minor soul: congas and kalimba under a long, sad saxophone, 80 bpm."""
from kit import *
s = Song('slump2', 80, 56 * 4, swing=.05, grid=.25, seed=17, human=.010)
V = {'Am9': (33, 'G3 B3 C4 E4'), 'Dm9': (38, 'F3 A3 C4 E4'), 'Fj': (29, 'E3 A3 C4 G4'), 'E7': (28, 'G#3 D4 G4 B4'), 'G13': (31, 'F3 B3 E4 A4'), 'Cj': (36, 'E3 G3 B3 D4'), 'Bm7': (35, 'F3 A3 D4 E4')}
A = ['Am9', 'Am9', 'Dm9', 'Dm9', 'Am9', 'Am9', 'Fj', 'E7']; B = ['Dm9', 'G13', 'Cj', 'Fj', 'Bm7', 'E7', 'Am9', 'Am9']
form = ['Am9'] * 4 + A + B + A + A + B + A + ['Am9', 'Am9', 'Fj', 'E7']
sec = lambda b: 0 if b < 4 else 1 if b < 12 else 2 if b < 20 else 3 if b < 28 else 4 if b < 36 else 5 if b < 44 else 6 if b < 52 else 7
bs, pn, st, dr, cg, ka = [], [], [], [], [], []
for b, c in enumerate(form):
    k = sec(b); o = b * 4; r, v = V[c]; v = [n(x) for x in v.split()]; nx = V[form[(b + 1) % 56]][0]
    bs += [(o, r, 1.3, 98), (o + 1.5, r + 7, .4, 80), (o + 1.75, r + 10 if c != 'Fj' and c != 'Cj' else r + 11, .5, 84), (o + 2.5, r + 12, .7, 88), (o + 3.25, r + 7, .2, 74), (o + 3.5, nx + (2 if b % 4 < 2 else -1), .4, 86)] if b % 2 == 0 else \
          [(o, r, .9, 98), (o + 1, r, .2, 62), (o + 1.5, r + 12, .4, 86), (o + 2, r + 10 if c not in ('Fj', 'Cj') else r + 11, .4, 78), (o + 2.5, r + 7, .9, 84), (o + 3.5, nx - 1, .4, 86)]
    pn += [(o + t, p, d, vv) for t, d, vv in ([(0, 1.6, 60), (1.75, .5, 52), (2.5, 1.3, 56)] if b % 2 == 0 else [(.5, 1.2, 54), (2.5, 1.4, 58)]) for p in v]
    if k in (2, 3, 4, 5, 6): st += [(o, p + 12, 4.1, 58 + 6 * (k >= 4)) for p in v[1:]]
    if k: dr += [(o, 36, .2, 78), (o + 1.75, 36, .2, 48), (o + 2.5, 36, .2, 68), (o + 1, 37, .2, 66), (o + 3, 37, .2, 70)] + [(o + i / 4, 42, .1, 46 if i % 4 == 0 else 34 if i % 2 == 0 else 22) for i in range(16)]
    if k >= 4 and k < 7: dr += [(o + t, 38, .2, 58) for t in (1, 3)] + [(o + i / 2, 54, .1, 40 if i % 2 else 24) for i in range(8)]
    cg += [(o + t, d, .15, vv) for t, d, vv in ((0, 64, 74), (.5, 62, 50), (.75, 63, 72), (1.25, 62, 48), (1.5, 63, 82), (2, 64, 72), (2.25, 64, 56), (2.75, 63, 78), (3, 62, 50), (3.25, 63, 66), (3.5, 64, 80), (3.75, 64, 66))]
    cg += [(o + t, d, .1, vv) for t, d, vv in ((.25, 61, 40), (1, 60, 54), (1.75, 61, 44), (2.5, 60, 56), (3, 61, 46))] if b % 2 else []
    if k in (0, 3, 7): ka += [(o + t, p + 12, .5, vv) for (t, vv), p in zip(((0, 78), (.75, 62), (1.5, 74), (2, 58), (2.75, 72), (3.25, 60)), [v[0], v[2], v[3], v[1], v[3], v[2]])]
SA = "0:E5:3.2~-1 3.5:D5:.4 | 0:C5:1.4 1.5:D5:.4 2:A4:1.9 | 0:F5:2.9~-1 3:E5:.4 3.5:D5:.4 | 0:E5:.9 1:C5:2.7 | 0:G5:2.8~-2 3:E5:.4 3.5:G5:.4 | 0:A5:3.7~-1 | 0:G5:.9 1:E5:.4 1.5:C5:.9 2.5:A4:1.4 | 0:B4:1.9 2:G#4:1.8"
SB = "0:A5:2.4~-1 2.5:F5:.4 3:E5:.4 3.5:D5:.4 | 0:E5:1.4 1.5:B4:2.3 | 0:G5:2.4~-1 2.5:E5:.4 3:D5:.4 3.5:C5:.4 | 0:D5:.9 1:A4:2.8 | 0:D5:1.9 2:F5:1.8~-1 | 0:E5:.9 1:G5:.9~-1 2:G#5:1.8 | 0:A5:3.7~-2 | 1:G5:.4 1.5:E5:.4 2:D5:.4 2.5:C5:.4 3:A4:.9"
HI = "0:A5:2.9~-2 3:C6:.4 3.5:B5:.4 | 0:A5:3.7 | 0:C6:2.9~-2 3:A5:.4 3.5:F5:.4 | 0:E5:3.7~-1 | 0:E6:2.4~-2 2.5:D6:.4 3:C6:.4 3.5:A5:.4 | 0:C6:1.4 1.5:A5:2.3 | 0:G5:1.4~-1 1.5:E5:.4 2:C5:1.9 | 0:D5:.9 1:B4:.9 2:G#4:1.8"
# the Hindsight tune, on a flute high over the street
FL = "0:E5:1.4 1.5:D5:.4 2:A4:.9 3:C5:.9 | 0:B4:1.4 1.5:C5:.4 2:E5:1.9 | 0:F5:1.4 1.5:E5:.4 2:A4:.9 3:D5:.9 | 0:C5:.9 1:D5:.9 2:F5:1.9 | 0:E5:1.4 1.5:G5:.4 2:A5:1.9 | 0:B5:.9 1:A5:.4 1.5:G5:.4 2:E5:1.9 | 0:C6:1.9 2:A5:.9 3:G5:.9 | 0:G#5:1.9 2:B5:1.8"
ANS = " | 2:E5:.4 2.5:G5:.4 3:A5:.9 | | 2:A4:.4 2.5:C5:.4 3:D5:.9 | | 2:E5:.4 2.5:D5:.4 3:C5:.9 | | "      # a second sax talking back
s.part('kit', dr, 0, drums=True, db=-26, hp=45, lp=9000, verb=.14)
s.part('congas', cg, 0, drums=True, db=-23.5, pan=.35, hp=80, lp=9000, verb=.22)
s.part('bass', bs, 33, db=-20.5, hp=40, lp=2800, verb=.04)
s.part('piano', pn, 0, db=-26, pan=-.35, hp=120, lp=6000, verb=.25)
s.part('kalimba', ka, 108, db=-26, pan=.5, hp=200, lp=8000, verb=.4)
s.part('strings', st, 48, db=-26.5, pan=-.1, hp=150, lp=5200, verb=.5)
s.part('alto', line(SA, 4, 92, tr=-12) + line(SB, 12, 94, tr=-12) + line(HI, 28, 100, tr=-12) + line(SB, 36, 98, tr=-12) + line(SA, 44, 94, tr=-12), 65, db=-19, pan=-.08, hp=130, lp=7500, verb=.42, sing=.26)
s.part('tenor', line(ANS, 4, 80, tr=-12) + line(SB, 36, 76, tr=-24) + line(ANS, 44, 82, tr=-12) + line(ANS, 28, 84, tr=-12), 66, db=-24.5, pan=.4, hp=110, lp=6000, verb=.42, sing=.22)
s.part('flute', line(FL, 20, 88) + line("0:E5:1.4 1.5:D5:.4 2:A4:1.9 | 0:B4:.9 1:C5:.9 2:E5:1.9 | 0:C5:.9 1:D5:.9 2:G5:1.9 | 0:G#5:3", 52, 78), 73, db=-22.5, pan=.1, hp=220, lp=8000, verb=.5, sing=.2)
mix(s, 2.4, 4800, wow=.0003, target=-17.5)
