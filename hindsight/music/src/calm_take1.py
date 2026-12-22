"""Quiet quarter. Felt piano with a lot of air, 74 bpm, D major (written in C)."""
from kit import *
T = 2
s = Song('calm', 74, 44 * 4, seed=8, human=.014)
C = {'C9': 'C3 G3 D4 E4', 'F9': 'F2 C3 G3 A3', 'Em': 'E2 B2 G3 D4', 'G/B': 'B2 G3 D4 G4', 'Am9': 'A2 E3 B3 C4', 'C/E': 'E3 G3 C4 D4', 'Dm11': 'D3 A3 F4 G4', 'Gs': 'G2 D3 C4 D4', 'G': 'G2 D3 B3 D4', 'C/G': 'G2 E3 C4 D4', 'Csus': 'C3 G3 C4 D4'}
form = ['C9', 'F9', 'C9', 'F9',
        'C9', 'G/B', 'C9', 'G/B',  'Am9', 'F9', 'Am9', 'F9',  'F9', 'C/E', 'F9', 'C/E',  'Dm11', 'Gs', 'C9', 'F9',
        'Am9', 'Em', 'F9', 'C/G',  'Am9', 'Dm11', 'F9', 'Gs',
        'C9', 'G/B', 'Am9', 'F9',  'F9', 'C/E', 'Dm11', 'C9',
        'C9', 'F9', 'C9', 'Gs',  'C9', 'F9', 'C9', 'Csus']
lh, pad, lo = [], [], []
for b, c in enumerate(form):
    v = [n(x) + T for x in C[c].split()]; o = b * 4; soft = 44 if 4 <= b < 40 else 38
    shape = [(0, 0), (1, 1), (1.5, 2), (2.5, 3)] if b % 2 == 0 else [(0, 0), (.5, 1), (1.5, 2), (3, 1)]
    if 28 <= b < 36: shape = [(0, 0), (.5, 1), (1, 2), (1.5, 3), (2, 2), (2.5, 1), (3, 2), (3.5, 3)]
    if b >= 40: shape = [(0, 0), (1.5, 1), (2.5, 2)]
    lh += [(o + t, v[i], 4 - t + .3, soft + (6 if t == 0 else 0)) for t, i in shape]
    if b >= 10: pad += [(o, p + (12 if p < 55 else 0), 4.15, 60) for p in v[1:]]
    if 28 <= b < 40: lo += [(o, v[0] - (12 if v[0] > 45 else 0), 4.1, 60)]
TH = ["0:E5:1.5 1.5:D5:.5 2:G4:1 3:C5:1 | 0:B4:1.5 1.5:C5:.5 2:D5:4", "0:E5:1.5 1.5:D5:.5 2:G4:1 3:E5:1 | 0:A5:1 1:G5:1 2:E5:4",
      "0:F5:1.5 1.5:E5:.5 2:C5:1 3:A4:1 | 0:G4:1 1:C5:1 2:E5:4", "0:D5:1.5 1.5:E5:.5 2:C5:1 3:B4:1 | 0:C5:6"]
mel, cel = [], []
for i, t in enumerate(TH):
    mel += line(t, 4 + i * 4, 60, tr=T); mel += line(t, 28 + i * 2, 66, tr=T)
# the answer in each gap, up high and nearly not there
cel += line("0:G5:1 1.5:B5:1 3:D6:3 | | | | 0:E6:1 1.5:C6:1 3:G5:3 | | | | 1:C6:1 2.5:B5:1 3.5:G5:3 | | | | 0:G5:1 1:C6:1 2:E6:4", 7, 46, tr=T)
B = "0:C5:2 2:B4:1 3:E5:1 | 0:D5:3.5 | 0:C5:1 1:A4:1 2:G4:2 | 2:G4:1 3:A4:1 | 0:C5:1 1:D5:1 2:G5:2 | 0:F5:2 2:E5:1 3:D5:1 | 0:E5:2 2:D5:1 3:C5:1 | 0:D5:4"
mel += line(B, 20, 58, tr=T)
mel += line("| 2:G4:1 3:D5:3 | | 0:C5:1.5 1.5:G4:2.5", 36, 50, tr=T) + line("0:E5:1.5 1.5:D5:.5 2:G4:5 | | 0:D5:1 1:E5:1 2:G4:5", 40, 44, tr=T)
s.part('piano', lh + mel, 0, db=-20, hp=45, lp=4200, verb=.42)
s.part('pad', pad, 89, db=-32, hp=150, lp=2600, verb=.5)
s.part('strings', [x for x in pad if x[0] >= 28 * 4 and x[0] < 39 * 4] + lo, 48, db=-29, hp=70, lp=3200, verb=.5)
s.part('celesta', cel + line(TH[0] + '|' + TH[1] + '|' + TH[2] + '|' + TH[3], 28, 40, tr=T + 12), 8, db=-32, pan=.35, hp=300, lp=7000, verb=.7)
mix(s, 3.4, 3800, wow=.0006, target=-19)
