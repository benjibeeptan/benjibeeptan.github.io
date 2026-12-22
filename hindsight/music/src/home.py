"""What's it coming to. The main screen: warm early-seventies soul that is neither sad nor happy, just asking. 98 bpm.
Guitar, vibes, flute and strings over congas and a wandering bass. One soft alto sax answers now and then. No brass."""
from kit import *
s = Song('home', 98, 56 * 4, swing=.045, grid=.25, seed=71, human=.009)
V = {'Abj': (32, 'G3 C4 Eb4 Bb4'), 'Gm7': (31, 'F3 Bb3 D4 F4'), 'Fm9': (29, 'Ab3 C4 Eb4 G4'), 'Bbs': (34, 'Ab3 C4 Eb4 G4'), 'Ebj': (39, 'G3 Bb3 D4 F4'), 'G7': (31, 'F3 B3 Eb4 Ab4'),
     'Cm9': (36, 'Eb3 Bb3 D4 G4'), 'Bbm': (34, 'Ab3 Db4 F4 C5'), 'Eb13': (39, 'G3 Db4 F4 C5'), 'Dbj': (37, 'F3 Ab3 C4 Eb4')}
A = ['Abj', 'Gm7', 'Fm9', 'Ebj', 'Abj', 'G7', 'Cm9', 'Bbm Eb13']; B = ['Dbj', 'Cm9', 'Dbj', 'Cm9', 'Fm9', 'Gm7', 'Abj', 'Bbs']
form = A[:3] + ['Bbs'] + A + A + B + A + B + A + ['Abj', 'Gm7', 'Fm9', 'Bbs']
sec = lambda b: 0 if b < 4 else min(7, 1 + (b - 4) // 8)      # intro, A, A, B, vibes, B, A, out
MIN = ('Gm7', 'Fm9', 'Cm9', 'Bbm')
bs, ep, gt, st, dr, cg, sh = [], [], [], [], [], [], []
for b, name in enumerate(form):
    k = sec(b); o = b * 4; cs = name.split(); nx = V[form[(b + 1) % 56].split()[0]][0]
    if len(cs) == 1:
        r, v = V[cs[0]]; v = [n(x) for x in v.split()]; sv = 10 if cs[0] in MIN or cs[0] in ('Bbs', 'G7') else 11; th = 3 if cs[0] in MIN else 5 if cs[0] == 'Bbs' else 4
        bs += [[(o, r, .7, 98), (o + .75, r, .2, 62), (o + 1.25, r + 7, .2, 74), (o + 1.5, r + sv, .4, 84), (o + 2, r + 12, .7, 90), (o + 2.75, r + sv, .2, 68), (o + 3, r + 7, .4, 80), (o + 3.5, nx + (1 if nx < r + 4 else -1), .4, 84)],
               [(o, r, 1.2, 98), (o + 1.5, r + 7, .2, 72), (o + 1.75, r + 9 if th == 4 else r + 10, .5, 82), (o + 2.5, r + 7, .4, 78), (o + 3, r + th, .2, 72), (o + 3.25, r + 2, .2, 66), (o + 3.5, nx + 2, .2, 78), (o + 3.75, nx + 1, .2, 72)],
               [(o, r, .45, 98), (o + .5, r + 12, .2, 74), (o + 1, r + 12, .7, 86), (o + 1.75, r + sv, .2, 68), (o + 2, r + 7, .9, 82), (o + 3, r + th, .4, 76), (o + 3.5, nx - 1, .4, 84)]][(b * 2 + b // 4) % 3]
        ep += [(o + t, p, d, vv) for t, d, vv in ([(0, 1.6, 62), (1.75, 1.9, 52)] if b % 2 == 0 else [(.25, 1.1, 56), (1.5, .8, 50), (2.75, 1.1, 54)]) for p in v]
        if k in (2, 3, 4, 5, 6): st += [(o, p + 12, 4.1, 58 if k != 5 else 66) for p in v[1:]]
        if k: gt += [(o + t, p + 12, .1, vv) for t, vv in ((1, 70), (1.75, 38), (3, 72), (3.75, 40)) for p in v[1:]]
    else:
        for i, c in enumerate(cs):
            r, v = V[c]; v = [n(x) for x in v.split()]; q = o + 2 * i
            bs += [(q, r, .7, 96), (q + .75, r + 7, .2, 70), (q + 1, r + 10, .4, 82), (q + 1.5, (V[cs[1]][0] - 1 if i == 0 else nx + 1), .4, 82)]
            ep += [(q, p, 1.7, 58) for p in v]
            if k in (2, 3, 4, 5, 6): st += [(q, p + 12, 2.1, 60) for p in v[1:]]
            if k: gt += [(q + 1, p + 12, .1, 70) for p in v[1:]]
    if k:                            # brushed, never bashed: a rim click on two and four, a snare only when it lifts
        dr += [(o, 36, .2, 84), (o + 1.75, 36, .2, 46), (o + 2.5, 36, .2, 72)] + [(o + t, 37, .2, 70) for t in (1, 3)] + [(o + i / 4, 42, .1, 48 if i % 4 == 0 else 36 if i % 2 == 0 else 22) for i in range(16)]
        if k in (3, 5, 6): dr += [(o + t, 38, .2, 56) for t in (1, 3)] + [(o + i / 2, 54, .1, 42 if i % 2 else 24) for i in range(8)]
        if b in (12, 20, 28, 36, 44): dr.append((o, 49, 1, 52))
        if b % 8 == 3: dr += [(o + 3.25, 38, .2, 40), (o + 3.5, 45, .2, 52), (o + 3.75, 43, .2, 58)]
    if k in (0, 2, 4, 7): dr += [(o + t, 39, .1, 40) for t in (1, 3)]          # people clapping along at the back
    cg += [(o + t, d, .15, vv) for t, d, vv in ((0, 64, 66), (.5, 62, 48), (.75, 62, 56), (1, 63, 84), (1.5, 62, 46), (1.75, 64, 62), (2.25, 64, 72), (2.5, 62, 50), (3, 63, 86), (3.5, 64, 78), (3.75, 64, 66))]
    if b % 2: cg += [(o + t, d, .1, vv) for t, d, vv in ((.25, 61, 36), (1.25, 60, 46), (2, 60, 50), (2.75, 61, 42))]
    sh += [(o + i / 4, 70, .1, 52 if i % 4 == 2 else 34 if i % 2 == 0 else 26) for i in range(16)]
ASK = ".5:C5:.45 1:Eb5:.9~-1 2:D5:.2 2.25:C5:.2 2.5:Bb4:1.4 | 1:D5:.7 1.75:C5:.2 2:Bb4:1.9 | .5:Ab4:.45 1:C5:.9 2:Eb5:.7 2.75:D5:.2 3:C5:.45 3.5:D5:.5 | 0:Bb4:2.4~-1 | .5:C5:.45 1:Eb5:.7 1.75:F5:.2 2:G5:1.4~-1 3.5:F5:.45 | 0:Eb5:.7 .75:D5:.2 1:B4:1.4 2.5:D5:.45 3:F5:.9 | 0:Eb5:1.9~-1 2:D5:.2 2.25:C5:.2 2.5:G4:1.4 | 1:Ab4:.45 1.5:C5:.45 2:Bb4:.7 2.75:G4:1.2"
REPLY = " | 0:F5:.45 .5:G5:.45 | 3.5:G5:.45 | 1:G5:.45 1.5:Bb5:.45 2:F5:1.8 | | 3:Ab5:.45 3.5:G5:.45 | 3:G5:.2 3.25:F5:.2 3.5:Eb5:.45 | 0:F5:.9 3:Eb5:.45 3.5:F5:.45"
TUNE = "0:G5:1.4 1.5:F5:.4 2:C5:.9 3:Eb5:.9 | 0:D5:1.4 1.5:Eb5:.4 2:G5:1.9 | 0:Ab5:1.4 1.5:G5:.4 2:C5:.9 3:F5:.9 | 0:Eb5:.9 1:F5:.9 2:G5:1.9 | 0:G5:1.4 1.5:Bb5:.4 2:C6:1.9 | 0:D6:.9 1:C6:.4 1.5:Bb5:.4 2:F5:1.9 | 0:Eb6:1.9 2:C6:.9 3:Bb5:.9 | 0:C6:1.9 2:Bb5:1.8"       # the Hindsight tune, as in the other eight
VIBE = "0:G5:.45 .5:Eb5:.2 .75:F5:.2 1:G5:.9 2.5:Bb5:.45 3:G5:.9 | 0:F5:.45 .5:D5:.45 1:Bb4:1.4 3:C5:.2 3.25:D5:.2 3.5:F5:.45 | 0:G5:.9 1:Eb5:.45 1.5:C5:.45 2:Ab5:.2 2.25:G5:.2 2.5:Eb5:1.2 | 0:F5:.45 .5:G5:.45 1:Bb5:1.9 3.5:Bb5:.45 | 0:C6:.9 1:Bb5:.2 1.25:G5:.2 1.5:Eb5:.9 3:F5:.2 3.25:G5:.2 3.5:Bb5:.45 | 0:B5:.9 1:Ab5:.45 1.5:F5:.45 2:Eb5:.45 2.5:D5:1.2 | 0:Eb5:.2 .25:G5:.2 .5:Bb5:.45 1:D6:1.4 2.75:C6:.2 3:Bb5:.45 3.5:G5:.45 | 0:F5:.9 1:Db5:.45 1.5:C5:.45 2:Bb4:.45 2.5:G4:1.2"
OUT = ".5:C5:.45 1:Eb5:.9~-1 2:D5:.2 2.25:C5:.2 2.5:Bb4:1.4 | 1:D5:.7 1.75:C5:.2 2:Bb4:1.9 | 1:C5:.7 1.75:D5:.2 2:Eb5:1.8 | 0:F5:2.9~-1"
s.part('kit', dr, 0, drums=True, db=-25.5, hp=45, lp=9000, verb=.12)
s.part('congas', cg, 0, drums=True, db=-23.5, pan=.38, hp=80, lp=9000, verb=.2)
s.part('shaker', sh, 0, drums=True, db=-37, pan=-.5, hp=1500, lp=10000, verb=.1)
s.part('bass', bs, 33, db=-19.5, hp=40, lp=2600, verb=.03)
s.part('rhodes', ep, 4, db=-25, pan=-.3, hp=140, lp=5200, verb=.24)
s.part('chop', gt, 26, db=-34, pan=.55, hp=300, lp=5000, verb=.14)
s.part('strings', st, 48, db=-28, pan=-.1, hp=170, lp=5000, verb=.5)
s.part('guitar', line(ASK, 4, 88) + line(ASK, 44, 92), 26, db=-20.5, pan=-.08, hp=130, lp=5200, verb=.3)
s.part('flute', line(REPLY, 4, 72) + line(TUNE, 20, 86) + line(TUNE, 36, 82), 73, db=-23.5, pan=.22, hp=230, lp=7500, verb=.45, sing=.14)
s.part('hi strings', line(TUNE, 36, 80), 48, db=-26, pan=-.3, hp=220, lp=6000, verb=.5)
s.part('vibes', line(VIBE, 28, 84) + line("0:C5:.9 1:G5:.45 1.5:Bb5:2 | 0:D5:.9 1:F5:2.5 | 0:C5:.9 1:G5:.45 1.5:Ab5:2 | 0:C5:.45 .5:Eb5:.45 1:G5:2.5", 0, 72), 11, db=-23, pan=.18, hp=220, lp=8000, verb=.4)
# the sax asks first, then leaves room: a hook at the top, a verse of its own, and answers near the end
HOOK = "0:G5:.7~-1 .75:F5:.2 1:Eb5:.45 1.5:G5:2.2 | 1:F5:.45 1.5:D5:.2 1.75:Eb5:.2 2:F5:1.8~-1 | 0:G5:.7~-1 .75:F5:.2 1:Eb5:.45 1.5:C5:2 | 0:D5:.45~-1 .5:Eb5:.45 1:F5:2.4"
CALL = "0:Eb5:.9~-1 1:G5:.45 1.5:Bb5:1.6 3.25:G5:.2 3.5:F5:.45 | 0:D5:1.4~-1 1.5:F5:.2 1.75:G5:.2 2:F5:1.7 | .5:G5:.45 1:Ab5:.7~-1 1.75:G5:.2 2:Eb5:.9 3:C5:.45 3.5:Eb5:.45 | 0:D5:.9 1:F5:2.2~-1 | 0:G5:1.4~-2 1.5:Bb5:.45 2:C6:1.4 3.5:Bb5:.45 | 0:Ab5:.7~-1 .75:F5:.2 1:Eb5:.9 2.25:D5:.2 2.5:B4:1.2 | 0:C5:.45 .5:Eb5:.45 1:G5:2.4~-1 3.5:F5:.45 | 0:F5:.9~-1 1:Db5:.45 1.5:C5:.45 2:G4:1.6"
s.part('alto', line(HOOK, 0, 80, tr=-12) + line(CALL, 12, 90, tr=-12) + line(REPLY, 44, 84, tr=-12) + line(HOOK, 52, 82, tr=-12), 65, db=-22, pan=.12, hp=130, lp=5200, verb=.45, sing=.2)
mix(s, 2.0, 4800, wow=.0002, target=-17.5)
