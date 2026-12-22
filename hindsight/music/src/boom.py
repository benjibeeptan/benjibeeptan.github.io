"""Surplus. Funky jazz, 106 bpm, over Dm9 G13 Cmaj9 A7#9."""
from kit import *
s = Song('boom', 106, 52 * 4, swing=.07, grid=.25, seed=3, human=.005)
V = {'Dm9': ('D', 'F3 C4 E4 A4'), 'G13': ('G', 'F3 B3 E4 A4'), 'Cmaj9': ('C', 'E3 B3 D4 G4'), 'A7#9': ('A', 'G3 C#4 E4 C5'),
     'Fmaj9': ('F', 'A3 C4 E4 G4'), 'Bb13': ('Bb', 'Ab3 C4 D4 G4'), 'Fm9': ('F', 'Ab3 C4 Eb4 G4'), 'Em7': ('E', 'G3 B3 D4 G4'), 'Db9': ('Db', 'F3 B3 Eb4 G4'), 'Gsus': ('G', 'F3 C4 D4 A4')}
VAMP = ['Dm9', 'G13', 'Cmaj9', 'A7#9']; BR = ['Fmaj9', 'Bb13', 'Em7', 'A7#9', 'Dm9', 'Db9', 'Cmaj9', 'Gsus']
form = VAMP + VAMP * 2 + VAMP * 2 + BR + VAMP * 2 + VAMP + VAMP * 2 + VAMP     # intro A A B solo break A tag
sec = lambda b: 0 if b < 4 else 1 if b < 12 else 2 if b < 20 else 3 if b < 28 else 4 if b < 36 else 5 if b < 40 else 6 if b < 48 else 7
ROOT = {'C': 36, 'Db': 37, 'D': 38, 'E': 28, 'F': 29, 'G': 31, 'A': 33, 'Bb': 34}
bass, ep, clav, brass, dr, org, vib = [], [], [], [], [], [], []
for b, c in enumerate(form):
    k = sec(b); o = b * 4; r = ROOT[V[c][0]]; nx = ROOT[V[form[(b + 1) % 52]][0]]; v = [n(x) for x in V[c][1].split()]
    fifth = r + 7; sev = r + (11 if 'maj' in c else 10); app = nx + (1 if b % 2 else -1)
    pat = [(0, r, .6, 104), (.75, r, .2, 72), (1.5, r + 12, .22, 96), (1.75, sev, .4, 84), (2.5, fifth, .4, 92), (3, sev, .3, 86), (3.5, app, .42, 94)] if b % 2 == 0 else \
          [(0, r, .7, 104), (1, r, .2, 70), (1.25, r + 12, .2, 90), (1.75, fifth, .3, 82), (2, r, .5, 98), (2.75, r + 12, .2, 88), (3, fifth, .3, 86), (3.25, sev, .2, 78), (3.5, app, .42, 95)]
    bass += [(o + t, p, d, vv) for t, p, d, vv in pat]
    if k:
        for t, d, vv in ([(0, .9, 66), (1.5, .3, 74), (2.75, .9, 62)] if b % 2 == 0 else [(.5, .4, 70), (1.5, 1.2, 66), (3.5, .35, 74)]):
            if k == 5: continue
            ep += [(o + t, p, d, vv) for p in v]
    if b >= 2 and k != 3:
        for t, vv in ((.5, 74), (.75, 52), (1.25, 68), (1.75, 60), (2.25, 74), (2.5, 50), (3.25, 70), (3.75, 58)):
            clav += [(o + t, p, .14, vv) for p in (v[1], v[2])]
    # kit: snare on 2 and 4, quiet ghost notes in between
    if not (k == 7 and b == 51):
        for t, vv in ((0, 108), (.75 if b % 2 else 1.75, 72), (2.5, 100), (2.75 if b % 4 == 3 else 2.25, 60)): dr.append((o + t, 36, .2, vv))
        for t in (1, 3): dr.append((o + t, 38, .2, 104))
        for t in (.25, 1.75, 2.25, 3.75): dr.append((o + t, 38, .1, 26 + (b * 7 + int(t * 4)) % 9))
        ride = k in (3, 4)
        for i in range(16):
            t = i / 4
            if ride and i % 2 == 0: dr.append((o + t, 51 if i % 4 else 53, .2, 66 if i % 4 else 52))
            elif not ride: dr.append((o + t, 46 if i == 14 and b % 2 else 42, .1, 74 if i % 4 == 0 else 58 if i % 2 == 0 else 38))
        if k in (5, 6): dr += [(o + 1, 39, .1, 70), (o + 3, 39, .1, 74)]
        if b in (4, 12, 20, 28, 36, 40): dr.append((o, 49, 1, 92))
        if b in (3, 11, 19, 27, 35, 39, 47): dr += [(o + 3 + i / 4, [38, 48, 45, 43][i], .2, 78 + i * 8) for i in range(4)]
    else:
        dr += [(o, 36, .2, 110), (o, 49, 1, 96)] + [(o + 2 + i / 4, [38, 38, 48, 48, 45, 45, 43, 43][i], .2, 60 + i * 6) for i in range(8)]
    if k == 5: org += [(o + t, p, d, vv) for t, d, vv in ((0, 1.4, 70), (1.5, .3, 86), (2.5, .3, 82), (3, .9, 74)) for p in v]
    if k in (2, 6):       # brass answers the tune in the gaps
        up = [p + 12 for p in v[1:]] 
        for t, d, vv in ([(3.25, .2, 84), (3.5, .45, 100)] if b % 2 == 0 else [(2.5, .2, 86), (3, .2, 92), (3.5, .4, 102)]): brass += [(o + t, p, d, vv) for p in up]
for o, c in ((3 * 4, 'A7#9'), (27 * 4, 'Gsus')):
    for t, d in ((0, .2), (.75, .2), (1.5, .3), (2.5, 1.2)): brass += [(o + t, n(x) + 12, d, 100) for x in V[c][1].split()[1:]]
for b in range(48, 51): brass += [(b * 4 + t, n(x) + 12, d, 98) for t, d in ((0, .25), (.75, .3), (2.5, .4)) for x in V[form[b]][1].split()[1:]]
HEAD = """0:E5:.7 .75:D5:.7 1.5:G4:.45 2.5:C5:1 | 0:B4:.7 .75:C5:.7 1.5:D5:1 2.75:B4:.2 3:C5:.2 3.25:D5:.5 |
0:E5:.7 .75:D5:.7 1.5:G4:.45 2.5:E5:1.2 | 0:A5:.7 .75:G5:.7 1.5:E5:1.2~-1 3:C#5:.4 3.5:E5:.45 |
0:F5:.7 .75:E5:.7 1.5:C5:.45 2.5:A4:1 | 0:G4:.45 .5:B4:.2 .75:D5:.7 1.5:E5:1.6 |
0:D5:.7 .75:E5:.7 1.5:C5:.45 2.5:B4:1.2 | 0:C5:1.4~-1 2:G4:.4 2.5:A4:.9"""
BRID = """0:C5:.45 .5:E5:.45 1:G5:.45 1.5:A5:1.8 3.5:G5:.45 | 0:Ab5:.7 .75:G5:.7 1.5:F5:.45 2:D5:.9 3:C5:.45 3.5:D5:.45 |
0:B4:.45 .5:D5:.45 1:E5:.45 1.5:G5:1.8 3.5:E5:.45 | 0:C#5:.7 .75:E5:.7 1.5:G5:.45 2:Bb5:.9 3:A5:.45 3.5:G5:.45 |
0:F5:1.4 1.5:E5:.45 2:D5:.45 2.5:C5:.45 3:A4:.45 3.5:C5:.45 | 0:Eb5:1.4 1.5:F5:.45 2:G5:.9 3:Ab5:.45 3.5:G5:.45 | 0:G5:.9 1:E5:.45 1.5:D5:1.8 |"""
SOLO = """.5:A4:.2 .75:C5:.2 1:D5:.45 1.5:F5:.45 2:E5:.2 2.25:F5:.2 2.5:E5:.2 2.75:C5:.2 3:A4:.9 | .5:B4:.2 .75:D5:.2 1:F5:.45 1.5:E5:.7 2.5:D5:.2 2.75:B4:.2 3:G4:.45 3.5:A4:.45 |
0:G5:.7~-1 .75:E5:.7 1.5:D5:.45 2:E5:.2 2.25:D5:.2 2.5:C5:.45 3:G4:.6 | 0:Bb4:.2 .25:C#5:.2 .5:E5:.2 .75:G5:.2 1:Bb5:.45 1.5:A5:.45 2:G5:.2 2.25:F5:.2 2.5:E5:.2 2.75:C#5:.2 3:A4:.45 3.5:E5:.45 |
0:F5:.45 .5:A5:1.3~-2 2:A5:.2 2.25:G5:.2 2.5:F5:.2 2.75:E5:.2 3:D5:.45 3.5:C5:.45 | 0:B5:.7~-1 .75:A5:.2 1:F5:.45 1.5:D5:.45 2:E5:1.4 |
.5:G4:.2 .75:A4:.2 1:C5:.2 1.25:D5:.2 1.5:E5:.45 2:G5:.45 2.5:A5:.45 3:G5:.45 3.5:E5:.45 | 0:G5:.45~-1 .5:E5:.45 1:C5:.45 1.5:Bb4:.45 2:A4:1.6"""
tpt = line(HEAD, 4, 88) + line(HEAD, 40, 96)
sax = line(HEAD, 12, 92, tr=-12) + line(HEAD, 40, 84, tr=-12) + line(SOLO, 28, 98)
s.part('kit', dr, 0, drums=True, db=-19, hp=35, verb=.06)
s.part('bass', bass, 33, db=-21, hp=42, lp=4500, verb=.02)
s.part('rhodes', ep, 4, db=-26, pan=-.25, hp=160, lp=6500, verb=.14)
s.part('clav', clav, 7, db=-31, pan=.45, hp=300, lp=6000, verb=.08)
s.part('mute', tpt, 59, db=-22, pan=.1, hp=200, lp=9000, verb=.2)
s.part('sax', sax, 65, db=-21.5, pan=-.12, hp=150, lp=9000, verb=.2)
s.part('vibes', line(BRID, 20, 88) + line(HEAD, 12, 70), 11, db=-23, pan=.2, hp=200, verb=.22)
s.part('trumpet', line(BRID, 20, 84, tr=0), 56, db=-24, pan=-.1, hp=200, lp=8000, verb=.22)
s.part('brass', brass, 61, db=-24, pan=-.35, hp=180, lp=9000, verb=.2)
s.part('organ', org, 17, db=-26, pan=-.3, hp=150, lp=7000, verb=.15)
s.part('chip', line(HEAD, 40, 80, tr=12), chip=dict(duty=.25, sus=.5), db=-29, pan=.3, hp=300, lp=9000, verb=.2)
mix(s, 1.1, 6000)
