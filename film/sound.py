# Sound tracks for the film, all made here from noise and sine waves, so there is no licence to check.
#   viento          wind all the way, which swells a little at each cut, and waves at Rapa Nui
#   acorde          a long, slow chord: one chord for Chile, one for Santiago, one for Rapa Nui and one for the end. No melody
#   acorde-viento   the chord with the wind and the waves under it
#   santiago        the chord and the wind, without waves, timed to the Santiago film (santiago/promo.sh)
# ../.venv/bin/python film/sound.py [name ...]   (from the repository root) writes film/renders/sound-<name>.wav. The shot times come from film/clips.mjs
import json, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi, fftconvolve
from scipy.io import wavfile

R = 48000
js = "import('./film/clips.mjs').then(({CLIPS})=>{let t=0;console.log(JSON.stringify(CLIPS.map((c,i)=>{if(i)t-=c.fade[0];const s=t;t+=c.dur;return{id:c.id,start:s,end:t,fade:i?c.fade[0]:0}})))})"
SANTIAGO = sys.argv[1:] == ['santiago']
if SANTIAGO:
    # One flight without cuts: the sound changes slowly along the route. Seconds from the captions in santiago/promo_captions.py
    starts = [('estadio', 0), ('moneda', 12), ('cristobal', 20.5), ('costanera', 26), ('bahai', 39), ('final', 46)]
    ends = [s for _, s in starts[1:]] + [52]
    SHOTS = [{'id': i, 'start': s, 'end': e, 'fade': 3 if s else 0} for (i, s), e in zip(starts, ends)]
else:
    SHOTS = json.loads(subprocess.check_output(['node', '-e', js]))
AT = {s['id']: s for s in SHOTS}
T = SHOTS[-1]['end']
N = int(T * R)
t = np.arange(N) / R

# Per shot: wind level, waves level, wind brightness (0 dull, 1 airy), chord brightness
LOOK = {
    'espacio': (0.55, 0.0, 0.9, 0.55),
    'lagos': (0.75, 0.0, 0.6, 0.7),
    'hielo': (1.00, 0.0, 0.7, 0.9),
    'moneda': (0.45, 0.0, 0.35, 0.6),
    'costanera': (0.40, 0.0, 0.3, 0.75),
    'oceano': (0.55, 1.0, 0.45, 0.65),
    'moai': (0.45, 0.75, 0.4, 0.8),
    'final': (0.30, 0.25, 0.3, 0.5),
    # Only in the Santiago film
    'estadio': (0.55, 0.0, 0.45, 0.55),
    'cristobal': (0.55, 0.0, 0.45, 0.7),
    'bahai': (0.70, 0.0, 0.55, 0.8),
}


def smooth(x):
    return x * x * (3 - 2 * x)


def ramp(a, b):
    return smooth(np.clip((t - a) / max(b - a, 1e-3), 0, 1))


# A value per sample that moves from one shot's value to the next during the cross-fade
def curve(k):
    out = np.full(N, LOOK[SHOTS[0]['id']][k])
    for s in SHOTS[1:]:
        w = ramp(s['start'], s['start'] + s['fade'])
        out = out * (1 - w) + LOOK[s['id']][k] * w
    return out


def slow(rng, hz):  # smooth random movement between 0 and 1
    n = int(T * hz) + 4
    x = np.interp(t * hz, np.arange(n), rng.random(n))
    return sosfilt(butter(2, hz, fs=R, output='sos'), x - x[0]) + x[0]


def pink(rng, n=N):
    f = np.fft.rfft(rng.standard_normal(n))
    k = np.arange(len(f))
    k[0] = 1
    x = np.fft.irfft(f / np.sqrt(k), n)
    return x / np.abs(x).max()


# A band-pass filter whose middle moves with time: worked in blocks that carry the filter state
def sweep(x, hz, q=1.2, block=256):
    y = np.empty_like(x)
    zi = None
    for i in range(0, len(x), block):
        f = float(np.clip(hz[i], 40, R / 2.3))
        sos = butter(2, [f / (1 + 0.5 / q), f * (1 + 0.5 / q)], btype='band', fs=R, output='sos')
        if zi is None:
            zi = sosfilt_zi(sos) * 0
        y[i : i + block], zi = sosfilt(sos, x[i : i + block], zi=zi)
    return y


def norm(x):
    return x / (np.sqrt((x**2).mean()) + 1e-12)


# Wind: a low roar and a higher whistle. At each cut it swells a little, each time by a different amount and length, never the same twice
def wind():
    rng = np.random.default_rng(7)
    lvl, bright = curve(0), curve(2)
    swell = np.zeros(N)
    for s in SHOTS[1:]:
        c = s['start'] + s['fade'] / 2 + rng.uniform(-0.3, 0.3)
        up, down, size = rng.uniform(0.8, 1.6), rng.uniform(1.5, 3), rng.uniform(0.25, 0.55)
        swell += size * np.where(t < c, np.exp(-(((c - t) / up) ** 2)), np.exp(-(((t - c) / down) ** 2)))

    def channel():
        gust = 0.55 + 0.6 * slow(rng, 0.35) + 0.25 * slow(rng, 1.1)
        b = bright * (1 + 0.6 * swell)
        low = sweep(pink(rng), 180 + 320 * slow(rng, 0.25) * (0.5 + b), q=0.7)
        high = sweep(pink(rng), 700 + 1800 * slow(rng, 0.4) * b, q=2.5)
        return gust * (low + 0.35 * b * high)

    return lvl * (1 + swell) * norm(np.stack([channel(), channel()]))


# Waves: each one swells, breaks and washes back. A deep rumble plus the hiss of foam that comes a little later
def waves():
    rng = np.random.default_rng(11)

    def channel(seed):
        r = np.random.default_rng(seed)
        swell = np.zeros(N)
        foam = np.zeros(N)
        w = AT['oceano']['start'] - 2.0 + r.random()
        while w < T:
            L = 5.5 + 2.5 * r.random()
            size = 0.6 + 0.4 * r.random()
            k = np.clip((t - w) / L, 0, 1)
            on = (t >= w) & (t < w + L)
            swell[on] += size * np.sin(np.pi * k[on] ** 0.7) ** 2
            k2 = np.clip((t - w - 0.35 * L) / (0.65 * L), 0, 1)
            on2 = (t >= w + 0.35 * L) & (t < w + L)
            foam[on2] += size * np.exp(-k2[on2] * 4) * smooth(np.minimum(1, k2[on2] * 6))
            w += L * (0.55 + 0.3 * r.random())
        rumble = sosfilt(butter(3, 380, fs=R, output='sos'), pink(rng)) * 2.2
        hiss = sweep(rng.standard_normal(N), 1500 + 3500 * foam / (foam.max() + 1e-9), q=0.6)
        return swell * rumble + 0.55 * foam * hiss

    return curve(1) * norm(np.stack([channel(1), channel(2)]))


# The chord. Notes as MIDI numbers; each section's chord shares notes with the next, so the changes are soft.
# Each note is a few slightly detuned copies of a soft tone, with its own slow swell, then a long synthetic room
CHORDS = [  # (from shot, notes)
    ('espacio', [38, 45, 52, 54, 57, 64]),  # D major with the 9th: open, airy
    ('moneda', [35, 42, 50, 52, 57, 61]),  # B minor with the 11th: a little warmer
    ('oceano', [31, 43, 50, 54, 57, 59]),  # G major 7 with the 9th: wide, by the sea
    ('final', [38, 45, 50, 52, 57, 62]),  # D with the 2nd: comes home, not quite closed
]
if SANTIAGO:
    CHORDS = [
        ('estadio', [38, 45, 52, 54, 57, 64]),
        ('moneda', [35, 42, 50, 52, 57, 61]),
        ('costanera', [31, 43, 50, 54, 57, 59]),
        ('final', [38, 45, 50, 52, 57, 62]),
    ]


def chord():
    rng = np.random.default_rng(3)
    bright = curve(3)
    # How much of each chord sounds: the change starts a little before the cut and ends a little after
    weights = []
    for i, (shot, _) in enumerate(CHORDS):
        a = 0 if i == 0 else AT[shot]['start'] - 1.2
        b = T + 9 if i == len(CHORDS) - 1 else AT[CHORDS[i + 1][0]]['start'] - 1.2
        weights.append(ramp(a, a + 2.6) * (1 - ramp(b, b + 2.6)) if i else 1 - ramp(b, b + 2.6))
    out = np.zeros((2, N))
    for w, (_, notes) in zip(weights, CHORDS):
        for n in notes:
            f0 = 440 * 2 ** ((n - 69) / 12)
            breath = 0.6 + 0.4 * slow(rng, rng.uniform(0.06, 0.16))
            level = (1.0 if n < 45 else 0.7) / (1 + max(0, n - 60) / 12)
            for d in (-5, 0, 5):  # cents
                f = f0 * 2 ** (d / 1200)
                ph = rng.uniform(0, 2 * np.pi, 9)
                tone = np.zeros(N)
                for h in range(1, 9):
                    if f * h > 7000:
                        break
                    # Brighter shots let the upper partials through
                    a = (1 / h**1.5) * bright ** ((h - 1) / 2)
                    tone += a * np.sin(2 * np.pi * f * h * t + ph[h])
                pan = 0.5 + d / 14 + rng.uniform(-0.15, 0.15)
                out[0] += w * breath * level * tone * np.cos(pan * np.pi / 2)
                out[1] += w * breath * level * tone * np.sin(pan * np.pi / 2)
    # A soft shimmer an octave above the top two notes of each chord, that comes in on the brighter shots
    for w, (_, notes) in zip(weights, CHORDS):
        for n in notes[-2:]:
            f = 440 * 2 ** ((n + 12 - 69) / 12)
            for d, c in ((-7, 0), (7, 1)):
                out[c] += (
                    w
                    * 0.12
                    * np.clip(bright - 0.5, 0, 1)
                    * 2
                    * (0.5 + 0.5 * slow(rng, 0.2))
                    * np.sin(2 * np.pi * f * 2 ** (d / 1200) * t + rng.uniform(0, 6.3))
                )
    # A thin breath of filtered noise inside the chord, so it is not purely electronic
    air = sweep(pink(rng), 900 + 900 * slow(rng, 0.2), q=3) * 0.15
    out += np.stack([air, np.roll(air, 2400)]) * bright
    # Room: 4 s of decaying noise, different left and right
    L = int(4 * R)
    e = np.exp(-np.arange(L) / R * 1.7)
    ir = [sosfilt(butter(1, 4000, fs=R, output='sos'), rng.standard_normal(L)) * e for _ in (0, 1)]
    wet = np.stack([fftconvolve(out[c], ir[c])[:N] for c in (0, 1)])
    return norm(0.45 * norm(out) + norm(wet))


def finish(mix):
    mix = mix * np.clip(t / 1.2, 0, 1) * np.clip((T - t) / 2.5, 0, 1) ** 1.5
    mix = np.tanh(mix * 1.2) / 1.2
    return mix * 0.89 / np.abs(mix).max()


TRACKS = {
    'viento': lambda: 0.22 * wind() + 0.12 * waves(),
    'acorde': lambda: 0.25 * chord(),
    'acorde-viento': lambda: 0.22 * chord() + 0.07 * wind() + 0.06 * waves(),
    'santiago': lambda: 0.22 * chord() + 0.07 * wind(),
}

for name in sys.argv[1:] or [n for n in TRACKS if n != 'santiago']:
    out = f'film/renders/sound-{name}.wav'
    wavfile.write(out, R, (finish(TRACKS[name]()).T * 32767).astype(np.int16))
    print(out)
