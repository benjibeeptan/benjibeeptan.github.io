"""Hindsight soundtrack: small studio. Parts are note lists, played by sampled instruments
(MuseScore General and FluidR3 soundfonts, MIT) or a numpy chip synth, then mixed on a loop
so the end runs straight into the start."""
import warnings; warnings.filterwarnings("ignore")
import re, subprocess, random, os, tempfile
import numpy as np, mido
from scipy.signal import butter, sosfiltfilt, resample_poly
from scipy.io import wavfile
import pyloudnorm
SR = 44100
SF = {'muse': '/usr/share/sounds/sf2/MuseScore_General_Full.sf2', 'fluid': '/usr/share/sounds/sf2/FluidR3_GM.sf2'}
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}

def n(name):                        # 'Eb5' to a MIDI number
    if isinstance(name, (int, np.integer)): return int(name)
    m = re.match(r'([A-G])([#b]?)(-?\d)$', name)
    return NOTE[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]] + 12 * (int(m[3]) + 1)

def line(text, bar0=0, vel=80, bpb=4, tr=0):
    """'0:E5:1.5 1.5:D5:.5 | ...' one bar between each |. A note can end in !vel or ~bend (semitones scooped from)."""
    out = []
    for b, bar in enumerate(text.split('|')):
        for tok in bar.split():
            f = tok.split(':'); v, bend = vel, 0
            d = f[2]
            if '~' in d: d, x = d.split('~'); bend = float(x)
            if '!' in d: d, x = d.split('!'); v = int(x)
            out.append(((bar0 + b) * bpb + float(f[0]), n(f[1]) + tr, float(d), v, bend))
    return out

class Song:
    def __init__(s, name, bpm, beats, swing=0, grid=0.5, seed=1, human=0.006):
        s.name, s.bpm, s.beats, s.swing, s.grid, s.human = name, bpm, beats, swing, grid, human
        s.parts, s.rng = [], random.Random(seed)
        s.len = int(round(beats * 60 / bpm * SR)); s.sections = []
    def part(s, name, notes, prog=0, bank='muse', drums=False, db=-20, pan=0, hp=30, lp=16000, verb=.15, chip=None, fx=None, human=None, tune=0, legato=1, sing=0, sfx=None):
        s.parts.append(dict(name=name, notes=notes, prog=prog, bank=bank, drums=drums, db=db, pan=pan, hp=hp, lp=lp, verb=verb, chip=chip, fx=fx, human=s.human if human is None else human, tune=tune, legato=legato, sing=sing, sfx=sfx))
    def at(s, beat):                 # swing: push the second half of each pair late
        if not s.swing: return beat
        pair = s.grid * 2; k = np.floor(beat / pair + 1e-9); x = (beat - k * pair) / pair
        w = 0.5 + s.swing
        x = x / .5 * w if x <= .5 else w + (x - .5) / .5 * (1 - w)
        return (k + x) * pair

def render_midi(song, p):
    tpb = 960; mid = mido.MidiFile(ticks_per_beat=tpb); tr = mido.MidiTrack(); mid.tracks.append(tr)
    ch = 9 if p['drums'] else 0; ev = []; r = song.rng
    ev.append((0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(song.bpm))))
    ev.append((0, 0, mido.Message('program_change', channel=ch, program=p['prog'])))
    for cc, v in ((101, 0), (100, 0), (6, 12), (91, 0), (93, 0)):
        ev.append((0, 1, mido.Message('control_change', channel=ch, control=cc, value=v)))
    pre = 1.0                        # a beat of room so early notes survive
    for note in p['notes']:
        beat, pitch, dur, vel = note[:4]; bend = note[4] if len(note) > 4 else 0
        j = r.gauss(0, p['human']) * song.bpm / 60
        t0 = song.at(beat) + j + pre; t1 = max(t0 + .05, song.at(beat + dur) + pre - .01) if p['legato'] else t0 + dur
        v = int(max(8, min(124, vel + r.gauss(0, 4))))
        ev.append((t0, 3, mido.Message('note_on', channel=ch, note=pitch, velocity=v)))
        ev.append((t1, 2, mido.Message('note_off', channel=ch, note=pitch, velocity=0)))
        if bend:                     # scoop into the note, like a player would
            for k in range(9):
                x = bend * (1 - k / 8) ** 1.5
                ev.append((t0 - .005 + k * .022 * song.bpm / 60, 2.5, mido.Message('pitchwheel', channel=ch, pitch=int(max(-8191, min(8191, x / 12 * 8191))))))
        if p['sing']:                # breath: swell into long notes, and let vibrato arrive late
            sec = 60 / song.bpm; L = (t1 - t0) * sec; q = lambda x: t0 + x / sec
            ev.append((t0 - .002, 1, mido.Message('control_change', channel=ch, control=11, value=108 if L < .5 else 88)))
            if L >= .5:
                for k in range(1, int(L / .05)):
                    x = k * .05; e = 88 + 36 * min(1, x / (L * .45)) - (30 * max(0, x / L - .7) / .3)
                    ev.append((q(x), 2.4, mido.Message('control_change', channel=ch, control=11, value=int(e))))
                for k in range(int(max(0, L - .3) / .02)):
                    x = .3 + k * .02; dep = p['sing'] * min(1, (x - .3) / .5)
                    ev.append((q(x), 2.6, mido.Message('pitchwheel', channel=ch, pitch=int(dep * np.sin(2 * np.pi * 5.1 * x) / 12 * 8191))))
            elif not bend: ev.append((t0 - .003, 1, mido.Message('pitchwheel', channel=ch, pitch=0)))
            if L >= .5: ev.append((t1 + .001, 2.9, mido.Message('pitchwheel', channel=ch, pitch=0)))
    ev.sort(key=lambda e: (e[0], e[1])); last = 0
    for t, _, m in ev:
        tick = int(round(max(0, t) * tpb)); m.time = max(0, tick - last); last = max(last, tick); tr.append(m)
    tr.append(mido.Message('note_off', channel=ch, note=0, velocity=0, time=tpb * 8))
    base = tempfile.mktemp(); mid.save(base + '.mid')
    subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.6', '-r', str(SR), '-O', 'float', '-T', 'wav', '-F', base + '.wav', SF[p['bank']], base + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    _, x = wavfile.read(base + '.wav'); os.remove(base + '.wav'); os.remove(base + '.mid')
    return x.astype(np.float32), int(pre * 60 / song.bpm * SR)

def render_chip(song, p):
    c = p['chip']; x = np.zeros((song.len + SR * 4, 2), np.float32); spb = 60 / song.bpm
    for note in p['notes']:
        beat, pitch, dur, vel = note[:4]; t0 = song.at(beat) * spb; L = max(.04, (song.at(beat + dur) - song.at(beat)) * spb)
        m = int((L + .06) * SR); t = np.arange(m) / SR; f = 440 * 2 ** ((pitch - 69) / 12)
        slide = note[4] if len(note) > 4 else 0
        cents = np.where(t > .18, np.minimum(1, (t - .18) * 5) * c.get('vib', .12) * np.sin(2 * np.pi * 5.6 * t), 0) + slide * np.exp(-t * 14)
        ph = 2 * np.pi * np.cumsum(f * 2 ** (cents / 12)) / SR; y = np.zeros(m); duty = c.get('duty', .25)
        top = min(c.get('harm', 24), int(15000 / f))
        for h in range(1, top + 1):
            a = np.sin(np.pi * h * duty) / h if c.get('wave', 'pulse') == 'pulse' else (0 if h % 2 == 0 else (-1) ** ((h - 1) // 2) / h ** 2)
            if a: y += a * np.sin(h * ph)
        env = np.minimum(1, t / .004) * (c.get('sus', .6) + (1 - c.get('sus', .6)) * np.exp(-t * c.get('dec', 6))) * np.clip((L + .05 - t) / .05, 0, 1)
        i = int(t0 * SR); y = (y * env * vel / 100).astype(np.float32); e = min(m, len(x) - i); x[i:i + e] += y[:e, None]
    return x, 0

def render_sfx(song, p):             # bar fight noises: (beat, name, velocity, pan)
    r = np.random.default_rng(9); x = np.zeros((song.len + SR * 4, 2), np.float32); spb = 60 / song.bpm
    def nz(m, lo, hi): return np.fft.irfft(np.fft.rfft(r.standard_normal(m)) * band(m, lo, hi), n=m)
    def make(name):
        if name == 'punch':
            m = int(.28 * SR); t = np.arange(m) / SR; y = 1.1 * np.sin(2 * np.pi * (70 * t + 5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 17) + 5 * nz(m, 700, 3500) * np.exp(-t * 75)
        elif name == 'glass':
            m = int(1.1 * SR); t = np.arange(m) / SR; y = 4 * nz(m, 3000, 12000) * np.exp(-t * 26)
            for _ in range(26):
                d = r.uniform(0, .5) ** 1.4; f = r.uniform(2300, 8200); u = np.maximum(0, t - d); y += .2 * np.sin(2 * np.pi * f * u) * np.exp(-u * r.uniform(14, 45)) * (t > d)
        elif name == 'chair':
            m = int(.6 * SR); t = np.arange(m) / SR; y = np.zeros(m)
            for d in (0, .07, .12, .21, .3): u = np.maximum(0, t - d); y += (t > d) * (np.sin(2 * np.pi * r.uniform(150, 420) * u) * np.exp(-u * 38) + 3 * nz(m, 300, 2500) * np.exp(-u * 60)) * r.uniform(.4, 1)
        elif name == 'ricochet':
            m = int(.8 * SR); t = np.arange(m) / SR; f = 2600 * np.exp(-t * 1.7); y = 5 * nz(m, 500, 6000) * np.exp(-t * 40) + .35 * np.sin(2 * np.pi * np.cumsum(f) / SR + 3 * np.sin(2 * np.pi * 23 * t)) * np.exp(-t * 5) * np.minimum(1, t / .03)
        else:                        # 'hey': a dozen rough voices
            m = int(.42 * SR); t = np.arange(m) / SR; y = np.zeros(m)
            for _ in range(12):
                f = r.uniform(120, 260) * (1 + .12 * np.exp(-t * 9)) * (1 - .25 * t); ph = 2 * np.pi * np.cumsum(f) / SR
                for h in range(1, 22): fr = h * f.mean(); y += np.sin(h * ph + r.uniform(0, 6)) * (np.exp(-((fr - 560) / 170) ** 2) + .7 * np.exp(-((fr - 1900) / 300) ** 2) + .05) * .1
            y = (y + .8 * nz(m, 500, 4000)) * np.minimum(1, t / .03) * np.exp(-np.maximum(0, t - .16) * 16)
        return y / np.abs(y).max()
    for beat, name, vel, pan in p['sfx']:
        y = make(name) * vel / 100; i = int(song.at(beat) * spb * SR); th = (pan + 1) * np.pi / 4
        x[i:i + len(y)] += (y[:, None] * np.array([np.cos(th), np.sin(th)])).astype(np.float32)
    return x, 0

def fold(x, pre, L):                 # everything past the end wraps to the start
    out = np.zeros((L, 2), np.float32); i = -pre
    for a in range(0, len(x), L):
        seg = x[a:a + L]; idx = (np.arange(len(seg)) + i + a) % L; np.add.at(out, idx, seg) if len(seg) < 1000 else None
        if len(seg) >= 1000:
            s0 = (i + a) % L; k = min(len(seg), L - s0); out[s0:s0 + k] += seg[:k]; out[:len(seg) - k] += seg[k:]
    return out

def circ(x, H):                      # filter on the loop, so there is no edge
    return np.fft.irfft(np.fft.rfft(x, axis=0) * H[:, None], n=len(x), axis=0).astype(np.float32)
def band(L, hp, lp, tilt=0):
    f = np.fft.rfftfreq(L, 1 / SR) + 1e-6
    return 1 / np.sqrt(1 + (hp / f) ** 4) / np.sqrt(1 + (f / lp) ** 4)

def room(L, secs, dark, seed=5):
    r = np.random.default_rng(seed); m = min(L, int(secs * 1.3 * SR)); t = np.arange(m) / SR; ir = np.zeros((L, 2), np.float32)
    w = r.standard_normal((m, 2)) * np.exp(-6.9 * t / secs)[:, None] * np.minimum(1, t / .025)[:, None]
    for d, a in ((.013, .5), (.021, .4), (.034, .3), (.047, .25)):
        w[int(d * SR), 0] += a * 6; w[int(d * 1.13 * SR), 1] += a * 6
    ir[:m] = w; F = np.fft.rfft(ir, axis=0) * band(L, 180, dark)[:, None]
    return F / np.sqrt((np.abs(ir) ** 2).sum() / 2)

def loud(x):                         # loudness while it is playing, not counting rests
    m = pyloudnorm.Meter(SR); l = m.integrated_loudness(x.astype(np.float64)); return l if np.isfinite(l) else -70

def mix(song, secs=1.4, dark=5000, target=-17, wow=0, master=None):
    L = song.len; dry = np.zeros((L, 2), np.float32); send = np.zeros((L, 2), np.float32); rep = []
    for p in song.parts:
        x, pre = render_sfx(song, p) if p['sfx'] else render_chip(song, p) if p['chip'] else render_midi(song, p)
        x = circ(fold(x, pre, L), band(L, p['hp'], p['lp']))
        if p['fx']: x = p['fx'](x, song)
        raw = loud(x); x *= 10 ** ((p['db'] - raw) / 20)
        mono = x.mean(1, keepdims=True); x = mono * .15 + x * .85
        th = (np.clip(p['pan'] * 1.35, -.95, .95) + 1) * np.pi / 4; x = x * np.array([np.cos(th), np.sin(th)], np.float32) * 1.414
        dry += x; send += x * p['verb']; rep.append(f"{p['name']} {raw:.0f}>{p['db']} pk{np.abs(x).max():.2f}")
    R = room(L, secs, dark); wet = np.fft.irfft(np.fft.rfft(send, axis=0) * R, n=L, axis=0).astype(np.float32)
    y = dry + wet
    if master: y = master(y, song)
    if wow:
        t = np.arange(L); k = max(1, round(L / SR * .6)); k2 = max(1, round(L / SR * 4.3))
        pos = (t + wow * SR * (np.sin(2 * np.pi * k * t / L) + .15 * np.sin(2 * np.pi * k2 * t / L))) % L
        i = pos.astype(int); fr = (pos - i)[:, None]; y = (y[i] * (1 - fr) + y[(i + 1) % L] * fr).astype(np.float32)
    y *= 10 ** ((target - loud(y)) / 20)
    y = np.tanh(y * .95) / .95                        # rounds the odd peak
    y *= 10 ** ((target - loud(y)) / 20); pk = np.abs(y).max()
    if pk > .92: y = np.where(np.abs(y) > .8, np.sign(y) * (.8 + .12 * np.tanh((np.abs(y) - .8) / .12)), y)
    wavfile.write(f'out/{song.name}.wav', SR, (y * 32767).astype(np.int16))
    print(song.name, f'{L / SR:.1f}s', f'{loud(y):.1f} LUFS peak {np.abs(y).max():.2f}', '|', ', '.join(rep))
    return y
