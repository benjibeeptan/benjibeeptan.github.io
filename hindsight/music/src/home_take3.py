"""What's it coming to. The main screen: warm early-seventies soul that is neither sad nor happy, just asking. 98 bpm.
Take 3: electric piano, two saxes and strings over congas and a wandering bass. The melody leans on blue and passing notes:
a plucked guitar on a five-note scale (takes 1 and 2) sounded Chinese, not Detroit."""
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
HOOK = "0:G5:.7~-1 .75:F5:.2 1:Eb5:.4 1.5:F5:.2 1.75:Gb5:.2 2:G5:1.6 | .5:F5:.2 .75:D5:.2 1:Bb4:.4 1.5:C5:.2 1.75:Db5:.2 2:D5:1.6 | 0:Eb5:.7~-1 .75:F5:.2 1:G5:.4 1.5:Ab5:.2 1.75:A5:.2 2:Bb5:.9~-1 3:G5:.7 | 0:F5:.4 .5:Eb5:.2 .75:D5:.2 1:C5:2.4~-1"
ASK = ".5:Eb5:.2 .75:F5:.2 1:G5:1.2~-1 2.25:F5:.2 2.5:Eb5:.2 2.75:F5:1 | 0:D5:1.4 1.75:C5:.2 2:Bb4:.4 2.5:D5:1.2 | .5:C5:.2 .75:D5:.2 1:Eb5:.7 1.75:E5:.2 2:F5:.9 3:Ab5:.4 3.5:G5:.4 | 0:F5:.2 .25:G5:1.6 2:Gb5:.2 2.25:F5:.2 2.5:Eb5:1.2 | 0:C5:.4 .5:Eb5:.4 1:G5:.7 1.75:Bb5:.2 2:C6:1.2~-2 3.25:Bb5:.2 3.5:G5:.4 | 0:Ab5:.7~-1 .75:G5:.2 1:F5:.7 1.75:Eb5:.2 2:D5:.4 2.5:B4:1.2 | 0:C5:.4 .5:D5:.2 .75:Eb5:.2 1:G5:1.7~-1 2.75:Gb5:.2 3:F5:.4 3.5:Eb5:.4 | 0:Db5:.9 1:F5:.7 1.75:Ab5:.2 2:G5:.7~-1 2.75:F5:.2 3:Db5:.7"
UNDER = "1:Eb5:1.8 | 0:Bb4:3.4 | 1:C5:2.8 | .25:D5:1.6 2.5:Bb4:1.2 | 1:Eb5:.9 2:G5:1.7 | 0:F5:1.7 2.5:F4:1.2 | 1:Eb5:2.7 | 0:Ab4:1.7 2:Db5:1.7"      # a second sax a third or so below
TALK = "3.25:C5:.2 3.5:Eb5:.4 | 3.5:F5:.4 | | 3.25:Bb4:.2 3.5:G4:.4 | | 3.25:Ab4:.2 3.5:G4:.4 | | "
TUNE = "0:G5:1.4 1.5:F5:.4 2:C5:.9 3:Eb5:.9 | 0:D5:1.4 1.5:Eb5:.4 2:G5:1.9 | 0:Ab5:1.4 1.5:G5:.4 2:C5:.9 3:F5:.9 | 0:Eb5:.9 1:F5:.9 2:G5:1.9 | 0:G5:1.4 1.5:Bb5:.4 2:C6:1.9 | 0:D6:.9 1:C6:.4 1.5:Bb5:.4 2:F5:1.9 | 0:Eb6:1.9 2:C6:.9 3:Bb5:.9 | 0:C6:1.9 2:Bb5:1.8"       # the Hindsight tune, as in the other eight
LOW = "0:Eb5:1.9 2:Ab4:1.9 | 0:Bb4:1.9 2:Eb5:1.9 | 0:F5:1.9 2:Ab4:1.9 | 0:G4:1.9 2:Eb5:1.9 | 0:Eb5:1.9 2:Ab5:1.9 | 0:Bb5:1.9 2:D5:1.9 | 0:C6:1.9 2:G5:1.9 | 0:Ab5:1.9 2:G5:1.8"      # violas under the violins
SOLO = ".5:C5:.2 .75:Eb5:.2 1:F5:.2 1.25:G5:.9~-1 2.5:Bb5:.2 2.75:G5:.9 | .5:F5:.2 .75:F#5:.2 1:G5:.7 1.75:F5:.2 2:D5:1.7 | .25:Ab4:.2 .5:C5:.2 .75:Eb5:.2 1:G5:.9~-1 2:F5:.2 2.25:Eb5:.2 2.5:C5:1.2 | 0:D5:.4 .5:Eb5:.2 .75:F5:.2 1:G5:.4 1.5:Bb5:1.4~-2 3:Ab5:.2 3.25:G5:.2 3.5:F5:.4 | 0:G5:1.4 1.5:Eb5:.4 2:C5:.4 2.5:D5:.2 2.75:Eb5:1 | 0:F5:.4 .5:Ab5:.4 1:B5:.9~-1 2:Ab5:.2 2.25:F5:.2 2.5:Eb5:.4 3:D5:.7 | 0:Eb5:.2 .25:D5:.2 .5:C5:.4 1:Bb4:.4 1.5:C5:.2 1.75:Eb5:.2 2:G5:1.7~-1 | 0:F5:.4 .5:Db5:.4 1:Bb4:.7 2:C5:.4 2.5:Db5:.2 2.75:F5:.9"
flat = lambda x: re.sub('~-[0-9]', '', x)      # keys don't bend
s.part('kit', dr, 0, drums=True, db=-25.5, hp=45, lp=9000, verb=.12)
s.part('congas', cg, 0, drums=True, db=-23.5, pan=.38, hp=80, lp=9000, verb=.2)
s.part('shaker', sh, 0, drums=True, db=-37, pan=-.5, hp=1500, lp=10000, verb=.1)
s.part('bass', bs, 33, db=-19.5, hp=40, lp=2600, verb=.03)
s.part('rhodes', ep, 4, db=-25, pan=-.3, hp=140, lp=5200, verb=.24)
s.part('chop', gt, 27, db=-37, pan=.55, hp=300, lp=5000, verb=.14)
s.part('strings', st, 48, db=-28, pan=-.1, hp=170, lp=5000, verb=.5)
s.part('piano', [(q, p, d, v - 8) for q, p, d, v in ep], 0, db=-31, pan=.3, hp=160, lp=5000, verb=.2)
s.part('keys lead', line(flat(ASK), 4, 92), 4, db=-20.5, pan=-.05, hp=130, lp=5600, verb=.3)
s.part('alto', line(HOOK, 0, 82, tr=-12) + line(ASK, 12, 92, tr=-12) + line(TUNE, 36, 86, tr=-12) + line(ASK, 44, 94, tr=-12) + line(HOOK, 52, 80, tr=-12), 65, db=-20.5, pan=-.06, hp=130, lp=5600, verb=.45, sing=.22)
s.part('tenor', line(TALK, 12, 74, tr=-12) + line(SOLO, 28, 92, tr=-12) + line(UNDER, 44, 76, tr=-12), 66, db=-22, pan=.28, hp=100, lp=5000, verb=.42, sing=.2)
s.part('violins', line(TUNE, 20, 88) + line(TUNE, 36, 84), 48, db=-22, pan=-.22, hp=200, lp=6000, verb=.5)
s.part('violas', line(LOW, 20, 80, tr=-12) + line(LOW, 36, 80, tr=-12), 48, db=-25.5, pan=.2, hp=150, lp=4500, verb=.5)
mix(s, 2.0, 4800, wow=.0002, target=-17.5)
