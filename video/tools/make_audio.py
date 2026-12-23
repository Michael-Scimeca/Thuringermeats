"""Writes public/score.wav: an original two-beat tune with chops on the cuts. Needs numpy.
Tempo is set so a scene is 8 beats (4.5 s at 30 fps = 135 frames)."""
import wave, numpy as np

SR, DUR = 48000, 20.0
N = int(SR * DUR)
rng = np.random.default_rng(1973)
L, R = np.zeros(N), np.zeros(N)
BEAT = 4.5 / 8

def put(sig, t, g=1.0, pan=0.0):
    i = int(t * SR); s = sig[:max(0, N - i)]
    L[i:i + len(s)] += s * g * (1 - max(0, pan)); R[i:i + len(s)] += s * g * (1 + min(0, pan))

def pluck(f, d, damp=0.996):
    p = int(SR / f); n = int(SR * d)
    buf = rng.uniform(-1, 1, p); buf = (buf + np.roll(buf, 1) + np.roll(buf, 2)) / 3
    out = np.empty(n)
    for k in range(0, n, p):               # Karplus-Strong, one period at a time
        m = min(p, n - k); out[k:k + m] = buf[:m]
        buf = damp * 0.5 * (buf + np.roll(buf, 1))
    out -= out.mean()
    return out * np.minimum(1, np.linspace(d / 0.05, 0, n))

def lowpass(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / (1 + (f / fc) ** 4) ** 0.5, len(x))

def bandpass(x, lo, hi):
    return lowpass(x, hi) - lowpass(x, lo)

def thud(d=0.25, f0=130, f1=48):
    t = np.arange(int(SR * d)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16)

def chop():
    t = np.arange(int(SR * 0.9)) / SR
    knock = lowpass(rng.normal(0, 1, len(t)), 1800) * np.exp(-t * 60) * 1.6
    ring = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in
               [(2140, .10, 9), (3370, .07, 12), (4920, .05, 15), (6810, .03, 20)])
    body = np.pad(thud(0.35, 190, 52), (0, len(t) - int(SR * 0.35))) * 1.3
    return knock + ring + body

def swish(d=0.3):
    n = int(SR * d); t = np.linspace(0, 1, n)
    return bandpass(rng.normal(0, 1, n), 700, 5200) * np.sin(np.pi * t ** 2) ** 2

NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
# F  C7  F | bass alternates root and fifth, chord answers on the off beats
bars = [(41, 48, [57, 60, 65]), (41, 48, [57, 60, 65]), (36, 43, [58, 60, 64]), (36, 43, [58, 60, 64]),
        (41, 48, [57, 60, 65]), (46, 41, [58, 62, 65]), (36, 43, [58, 60, 64]), (41, 41, [57, 60, 65])]
for s in range(4):
    for b in range(4):
        root, fifth, ch = bars[(s * 4 + b) % 8]
        t0 = s * 4.5 + b * 2 * BEAT
        put(pluck(NOTE(root if b % 2 == 0 else fifth), 0.55), t0, 0.62)
        for j, m in enumerate(ch):
            put(pluck(NOTE(m), 0.28, 0.988), t0 + BEAT + j * 0.006, 0.20, (j - 1) * 0.35)
        br = bandpass(rng.normal(0, 1, int(SR * 0.09)), 3500, 9000) * np.exp(-np.linspace(0, 6, int(SR * 0.09)))
        put(br, t0 + BEAT, 0.10, 0.2)
for j, m in enumerate([41, 53, 57, 60, 65]):       # last chord
    put(pluck(NOTE(m), 1.6, 0.998), 18.0 + j * 0.02, 0.34, (j - 2) * 0.2)

for cut in (4.5, 9.0, 13.5):                       # cleaver cuts
    put(swish(), cut - 0.27, 0.20); put(chop(), cut, 0.75); put(swish(0.45), cut + 0.1, 0.10)
for t in (0.4, 1.5, 2.2, 5.6, 9.9, 10.5, 11.1, 11.9, 14.4):  # titles landing
    put(thud(), t, 0.38)

mix = np.stack([L, R], 1)
fade = np.ones(N); k = int(SR * 0.6); fade[-k:] = np.linspace(1, 0, k)
mix = np.tanh(mix * fade[:, None] * 1.1)
mix *= 0.84 / np.abs(mix).max()
with wave.open("public/score.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype("<i2").tobytes())
