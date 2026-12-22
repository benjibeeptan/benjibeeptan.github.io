"""Quiet quarter, second take. Same tune, quicker and joined up: the gaps now have an answer in them."""
from kit import *
T = 2
s = Song('calm', 92, 48 * 4, seed=8, human=.010)
C = {'C9': 'C3 G3 D4 E4', 'F9': 'F2 C3 G3 A3', 'Em': 'E2 B2 G3 D4', 'G/B': 'B2 G3 D4 G4', 'Am9': 'A2 E3 B3 C4', 'C/E': 'E3 G3 C4 D4', 'Dm11': 'D3 A3 F4 G4', 'Gs': 'G2 D3 C4 D4', 'C/G': 'G2 E3 C4 D4'}
A = ['C9', 'G/B', 'C9', 'G/B', 'Am9', 'F9', 'Am9', 'F9', 'F9', 'C/E', 'F9', 'C/E', 'Dm11', 'Gs', 'C9', 'Gs']
form = ['C9', 'F9', 'C9', 'Gs'] + A + ['Am9', 'Em', 'F9', 'C/G', 'Am9', 'Dm11', 'F9', 'Gs'] + ['C9', 'G/B', 'Am9', 'F9', 'F9', 'C/E', 'Dm11', 'Gs'] * 2 + ['C9', 'F9', 'C9', 'Gs']
lh, pad, bs, gtr, dr = [], [], [], [], []
for b, c in enumerate(form):
    v = [n(x) + T for x in C[c].split()]; o = b * 4; full = 28 <= b < 44
    seq = [0, 1, 2, 3, 2, 1, 2, 3] if b % 2 == 0 else [0, 1, 2, 1, 3, 2, 1, 2]
    lh += [(o + i / 2, v[k], .9 if i else 2.2, (54 if i == 0 else 42 if i % 2 else 47) + 5 * full) for i, k in enumerate(seq)]
    if b >= 4: bs += [(o, v[0] - (12 if v[0] > 43 else 0), 1.4, 70), (o + 1.5, v[0] - (12 if v[0] > 43 else 0), .4, 52), (o + 2, v[0] - (12 if v[0] > 43 else 0) + 7, 1.8, 62)]
    if b >= 12: pad += [(o, p + (12 if p < 55 else 0), 4.1, 62) for p in v[1:]]
    if b >= 4: gtr += [(o + t, v[k] + 12, .8, 58 + 8 * (t in (1, 3))) for t, k in ((.5, 1), (1, 2), (1.5, 3), (2.5, 2), (3, 3), (3.5, 1))] if b >= 20 or b % 4 in (2, 3) else []
    if b >= 12 and b < 46:
        dr += [(o, 36, .2, 58), (o + 2.5, 36, .2, 46)] + [(o + t, 38, .3, 50) for t in (1, 3)] + [(o + i / 2, 42, .1, 40 + 10 * (i % 2)) for i in range(8)]
        if b >= 20: dr += [(o + i / 2 + .25, 70, .1, 26 + 8 * (i % 2)) for i in range(8)]
TH = ["0:E5:1.5 1.5:D5:.5 2:G4:1 3:C5:1 | 0:B4:1.5 1.5:C5:.5 2:D5:2", "0:E5:1.5 1.5:D5:.5 2:G4:1 3:E5:1 | 0:A5:1 1:G5:1 2:E5:2",
      "0:F5:1.5 1.5:E5:.5 2:C5:1 3:A4:1 | 0:G4:1 1:C5:1 2:E5:2", "0:D5:1.5 1.5:E5:.5 2:C5:1 3:B4:1 | 0:C5:3.5"]
ANS = ["0:G5:.5 .5:E5:.5 1:D5:.5 1.5:C5:1 2.5:D5:.5 3:E5:1 | 0:D5:1 1:B4:.5 1.5:G4:.5 2:A4:.5 2.5:B4:.5 3:D5:1", "0:C6:.5 .5:B5:.5 1:G5:.5 1.5:E5:1 2.5:G5:.5 3:B5:1 | 0:A5:1.5 1.5:G5:.5 2:E5:.5 2.5:C5:1.5",
       "0:A5:.5 .5:G5:.5 1:E5:.5 1.5:C5:1 2.5:E5:.5 3:G5:1 | 0:G5:1 1:E5:1 2:D5:.5 2.5:C5:.5 3:D5:1", "0:E5:.5 .5:G5:.5 1:C6:1.5 2.5:B5:.5 3:G5:1 | 0:C6:1 1:A5:.5 1.5:G5:.5 2:D5:2"]
mel, cel, cla = [], [], []
for i in range(4):
    mel += line(TH[i], 4 + i * 4, 72, tr=T); cel += line(ANS[i], 6 + i * 4, 62, tr=T)
    mel += line(TH[i], 28 + i * 2, 78, tr=T) + line(TH[i], 36 + i * 2, 80, tr=T + (12 if i == 1 else 0)); cla += line(TH[i], 36 + i * 2, 76, tr=T)
B = "0:C5:1.5 1.5:B4:.5 2:C5:1 3:E5:1 | 0:D5:2 2:B4:.5 2.5:D5:.5 3:G5:1 | 0:C5:1 1:A4:1 2:G4:1 3:A4:1 | 0:E5:1.5 1.5:D5:.5 2:C5:.5 2.5:D5:.5 3:E5:1 | 0:C5:1 1:D5:1 2:G5:2 | 0:F5:1.5 1.5:E5:.5 2:D5:1 3:F5:1 | 0:E5:1.5 1.5:D5:.5 2:C5:1 3:A4:1 | 0:D5:2 2:E5:.5 2.5:F5:.5 3:G5:1"
mel += line(B, 20, 70, tr=T); cla += line(B, 20, 68, tr=T)
cel += line(ANS[0] + '|' + ANS[1] + '|' + ANS[2] + '|' + ANS[3], 36, 50, tr=T + 12)
mel += line("0:E5:1.5 1.5:D5:.5 2:G4:2 | 0:A4:1 1:C5:1 2:D5:2 | 0:E5:1 1:G5:1 2:D5:2 | 0:D5:1 1:C5:1 2:B4:1.5", 44, 62, tr=T)
s.part('piano', lh + mel, 0, db=-19, hp=45, lp=7000, verb=.28)
s.part('bass', bs, 32, db=-25, hp=38, lp=1800, verb=.08)
s.part('nylon', gtr, 24, db=-28, pan=.45, hp=140, lp=6000, verb=.25)
s.part('strings', pad, 48, db=-29, pan=-.15, hp=130, lp=4200, verb=.45)
s.part('celesta', cel, 8, db=-25.5, pan=.3, hp=300, lp=9000, verb=.4)
s.part('clarinet', cla, 71, db=-26, pan=-.35, hp=180, lp=6000, verb=.35, sing=.12)
s.part('brushes', dr, 40, drums=True, db=-31, hp=60, lp=9000, verb=.2)
mix(s, 2.2, 5200, wow=.0004, target=-17.5)
