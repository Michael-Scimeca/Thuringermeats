"""Writes public/score-2.wav to score-4.wav, one per number of scenes: an original two-beat tune with a blade slide on each scene change. Needs numpy.
Tempo is set so a scene is 8 beats (4.5 s at 30 fps = 135 frames)."""
import wave, numpy as np

SR = 48000
rng = np.random.default_rng(1973)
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

def steel(d=1.0):
    """Soft ring of a blade being drawn, no knock."""
    t = np.arange(int(SR * d)) / SR
    env = np.minimum(1, t / 0.12) * np.exp(-t * 4.5)
    return env * sum(a * np.sin(2 * np.pi * f * t) for f, a in [(2140, .5), (3370, .35), (4920, .22), (6810, .12)])

def swish(d=0.3):
    n = int(SR * d); t = np.linspace(0, 1, n)
    return bandpass(rng.normal(0, 1, n), 700, 5200) * np.sin(np.pi * t ** 2) ** 2

NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
# F  C7  F | bass alternates root and fifth, chord answers on the off beats
bars = [(41, 48, [57, 60, 65]), (41, 48, [57, 60, 65]), (36, 43, [58, 60, 64]), (36, 43, [58, 60, 64]),
        (41, 48, [57, 60, 65]), (46, 41, [58, 62, 65]), (36, 43, [58, 60, 64]), (41, 41, [57, 60, 65])]
def write(scenes):
    global N, L, R
    last = scenes * 4.5
    N = int(SR * (last + 3.0)); L, R = np.zeros(N), np.zeros(N)
    for s in range(scenes):
        for b in range(4):
            root, fifth, ch = bars[(s * 4 + b) % 8]
            t0 = s * 4.5 + b * 2 * BEAT
            put(pluck(NOTE(root if b % 2 == 0 else fifth), 0.55), t0, 0.62)
            for j, m in enumerate(ch):
                put(pluck(NOTE(m), 0.28, 0.988), t0 + BEAT + j * 0.006, 0.20, (j - 1) * 0.35)
            br = bandpass(rng.normal(0, 1, int(SR * 0.09)), 3500, 9000) * np.exp(-np.linspace(0, 6, int(SR * 0.09)))
            put(br, t0 + BEAT, 0.10, 0.2)
    for j, m in enumerate([41, 53, 57, 60, 65]):       # last chord
        put(pluck(NOTE(m), 1.6, 0.998), last + j * 0.02, 0.34, (j - 2) * 0.2)

    for s in range(1, scenes):                         # the knife sliding down
        put(swish(1.2), s * 4.5 - 0.6, 0.30); put(steel(), s * 4.5 - 0.45, 0.07)
    for s in range(scenes):                            # titles landing
        for t in (0.47, 1.1):
            put(thud(), s * 4.5 + t, 0.34)

    mix = np.stack([L, R], 1)
    fade = np.ones(N); k = int(SR * 0.6); fade[-k:] = np.linspace(1, 0, k)
    mix = np.tanh(mix * fade[:, None] * 1.1)
    mix *= 0.62 / np.abs(mix).max()
    with wave.open(f"public/score-{scenes}.wav", "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())

for n in (2, 3, 4):
    write(n)
