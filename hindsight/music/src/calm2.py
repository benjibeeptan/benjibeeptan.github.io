"""Open for business. A tack piano, pizzicato and a clarinet bouncing along at 112. Chipper, slightly wonky."""
from kit import *
T = 5
s = Song('calm2', 112, 60 * 4, swing=.10, grid=.5, seed=21, human=.009)
C = {'C': 'C3 E4 G4', 'C/B': 'B2 E4 G4', 'Am7': 'A2 E4 G4', 'C7/G': 'G2 E4 Bb4', 'Fj': 'F2 E4 A4', 'Fm6': 'F2 D4 Ab4', 'C/E': 'E2 E4 G4', 'Gs': 'G2 F4 C5', 'G7': 'G2 F4 B4', 'Am': 'A2 E4 C5', 'E/G#': 'G#2 E4 B4', 'C/G': 'G2 E4 C5', 'D/F#': 'F#2 D4 C5'}
A1 = ['C', 'C/B', 'Am7', 'C7/G', 'Fj', 'Fm6', 'C/E', 'Gs']; A2 = A1[:6] + ['Gs', 'C']; B = ['Am', 'E/G#', 'C/G', 'D/F#', 'Fj', 'Fm6', 'C/G', 'G7']
form = A1[4:] + A1 + A2 + B + A2 + ['C', 'C/B', 'Am7', 'Gs'] + B + A2 + A1[4:]
sec = lambda b: 0 if b < 4 else 1 if b < 12 else 2 if b < 20 else 3 if b < 28 else 4 if b < 36 else 5 if b < 40 else 6 if b < 48 else 7 if b < 56 else 8
pn, bs, pz, st, dr, uke = [], [], [], [], [], []
for b, c in enumerate(form):
    k = sec(b); o = b * 4; v = [n(x) + T for x in C[c].split()]; r = v[0]; r5 = r - 5 if r > 45 else r + 7
    if k != 5:
        pn += [(o, r, .5, 66), (o + 2, r5, .5, 58)] + [(o + t, p, .35, 54 + 6 * (t == 3)) for t in (1, 3) for p in v[1:]] + ([(o + 3.5, p, .3, 46) for p in v[1:]] if b % 2 else [])
        bs += [(o, r - 12 if r > 45 else r, .8, 80), (o + 2, (r5 - 12) if r5 > 45 else r5, .8, 72)] + ([(o + 3.5, r - 1 if r > 40 else r + 2, .4, 60)] if b % 4 == 3 else [])
    else: pn += [(o + i / 2, v[[0, 1, 2, 1, 2, 1, 2, 1][i]] + (12 if i else 0), .6, 50) for i in range(8)]
    if k in (2, 4, 6, 7): pz += [(o + t, p, .3, 74) for t, p in ((.5, v[1]), (1.5, v[2]), (2.5, v[1] + 12), (3, v[2]), (3.5, v[1]))]
    if k in (3, 4, 6, 7): st += [(o, p + 12, 4.05, 66) for p in v[1:]]
    if k in (1, 2, 3, 4, 6, 7): uke += [(o + t, p + 12, .25, 60 + 10 * (t % 1 == 0)) for t in (1, 1.5, 3, 3.5) for p in v[1:]]
    if k not in (0, 5, 8):
        dr += [(o, 36, .2, 66), (o + 2, 36, .2, 60)] + [(o + t, 38, .2, 56) for t in (1, 3)] + [(o + i / 2, 42, .1, 36 + 14 * (i % 2)) for i in range(8)]
        if k in (4, 7): dr += [(o + t, 54, .1, 48) for t in (1, 3)] + [(o + 3.5, 39, .1, 30)]
        if b % 8 == 3: dr += [(o + 3 + i / 3, 38, .1, 44 + 8 * i) for i in range(3)]
M1 = "0:E5:1.4 1.5:D5:.45 2:G4:.9 3:C5:.9 | 0:B4:1.4 1.5:C5:.45 2:D5:1.8 | 0:E5:1.4 1.5:D5:.45 2:G4:.9 3:E5:.9 | 0:A5:.9 1:G5:.9 2:E5:1.8 | 0:F5:1.4 1.5:E5:.45 2:C5:.9 3:A4:.9 | 0:G4:.45 .5:Ab4:.45 1:C5:.9 2:D5:1.6 | "
END1 = "0:G5:1.4 1.5:E5:.45 2:C5:.9 3:D5:.9 | 0:C5:.9 1:D5:2.4"; END2 = "0:D5:1.4 1.5:E5:.45 2:C5:.9 3:B4:.9 | 0:C5:1.8 2.5:G5:.4 3:C6:.8"
BM = "0:E5:.9 1:C5:.45 1.5:E5:.45 2:A5:1.4 3.5:G5:.45 | 0:E5:.9 1:D5:.45 1.5:E5:.45 2:G#5:1.4 3.5:A5:.45 | 0:G5:.9 1:E5:.45 1.5:G5:.45 2:C6:1.4 3.5:B5:.45 | 0:A5:2.4 3:F#5:.45 3.5:G5:.45 | 0:A5:.9 1:F5:.45 1.5:A5:.45 2:C6:1.4 3.5:A5:.45 | 0:Ab5:.9 1:F5:.45 1.5:Ab5:.45 2:C6:1.4 3.5:D6:.45 | 0:E6:1.4 1.5:C6:.45 2:G5:.9 3:E5:.9 | 0:F5:.9 1:D5:.9 2:B4:1.4"
lead = line(M1 + END1, 4, 82, tr=T) + line(M1 + END2, 28, 84, tr=T) + line(M1 + END2, 48, 86, tr=T)
cla = line(M1 + END2, 12, 88, tr=T - 12) + line(BM, 20, 86, tr=T - 12) + line(BM, 40, 88, tr=T - 12) + line(M1 + END2, 48, 80, tr=T - 12)
glock = line(M1 + END1, 4, 52, tr=T + 12) + line("0:E5:1.4 1.5:D5:.45 2:G4:.9 3:C5:.9 | 0:B4:1.4 1.5:C5:.45 2:D5:1.8 | 0:E5:.9 1:G5:.9 2:C6:1.8 | 0:B5:.9 1:G5:.9 2:D5:1.8", 36, 70, tr=T + 12) + line(BM, 40, 52, tr=T) + line("2:G5:.4 2.5:A5:.4 3:C6:.8 | | 2:E5:.4 2.5:G5:.4 3:C6:.8 | ", 0, 60, tr=T + 12) + line("2:G5:.4 2.5:A5:.4 3:C6:.8 | | 2:E5:.4 2.5:G5:.4 3:C6:.8 | ", 56, 60, tr=T + 12)
# notes that swell backwards into the next section
back = [(s.beats - at, n(p) + T, 3.5, 80) for at, ps in ((20, 'A4 C5 E5'), (28, 'C5 E5 G5'), (40, 'A4 C5 E5'), (36, 'E4 G4 C5'), (48, 'C5 E5 G5'), (4, 'E4 G4 C5')) for at in [at * 4] for p in ps.split()]
s.part('piano', pn + lead, 3, db=-19.5, pan=-.12, hp=60, lp=7500, verb=.16)
s.part('piano2', lead, 0, db=-24, pan=.12, hp=150, lp=7000, verb=.2)
s.part('bass', bs, 32, db=-23.5, hp=40, lp=2500, verb=.05)
s.part('clarinet', cla, 71, db=-22, pan=.18, hp=150, lp=7000, verb=.22, sing=.14)
s.part('pizz', pz, 45, db=-26, pan=.45, hp=150, lp=7000, verb=.25)
s.part('strings', st, 48, db=-29, pan=-.3, hp=180, lp=3800, verb=.4)
s.part('uke', uke, 24, db=-30, pan=-.5, hp=250, lp=7000, verb=.12)
s.part('glock', glock, 9, db=-29.5, pan=.35, hp=400, lp=9000, verb=.35)
s.part('back', back, 0, db=-29, pan=-.2, hp=200, lp=5000, verb=.5, fx=lambda x, song: x[::-1].copy())
s.part('kit', dr, 40, drums=True, db=-27.5, hp=60, lp=10000, verb=.12)
mix(s, 1.3, 5200, wow=.0008, target=-17.5)
