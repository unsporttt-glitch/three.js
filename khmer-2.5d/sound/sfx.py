"""Sound effects synthesised in code (no samples, no licences needed). 48 kHz stereo float arrays.

Each function returns a numpy array of shape (n, 2). mix.py places them on a timeline.
"""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 48000
rng = np.random.default_rng(7)


def _t(sec):
    return np.arange(int(sec * SR)) / SR


def _bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def _lp(x, f, order=2):
    return sosfilt(butter(order, f, 'lowpass', fs=SR, output='sos'), x)


def _hp(x, f, order=2):
    return sosfilt(butter(order, f, 'highpass', fs=SR, output='sos'), x)


def stereo(x, pan=0.0):
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    return np.stack([x * l * 1.414, x * r * 1.414], 1)


def norm(x, peak=0.9):
    m = np.max(np.abs(x)) or 1
    return x / m * peak


def reverb(x, sec=1.6, wet=0.25, damp=3000):
    """Simple stereo hall: decaying filtered noise impulse."""
    n = int(sec * SR)
    out = np.zeros((len(x) + n - 1, 2))
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (SR * sec / 6))
        ir = _lp(ir, damp)
        ir /= np.sqrt(np.sum(ir ** 2))
        mono = x[:, ch] if x.ndim == 2 else x
        out[:, ch] = fftconvolve(mono, ir) * wet
        out[:len(mono), ch] += mono * (1 - wet)
    return out


# ---------- effects ----------
def sword_clang(f0=None, pan=0.0):
    """Two blades striking: inharmonic metal partials + a bright noise transient + a short scrape."""
    f0 = f0 or rng.uniform(650, 900)
    t = _t(1.6)
    ratios = [1, 2.32, 2.98, 4.17, 5.43, 6.87, 8.21]
    x = sum(np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6)) * np.exp(-t * (3 + r * 1.8)) / (1 + i * 0.35) for i, r in enumerate(ratios))
    x *= 1 + 0.15 * np.sin(2 * np.pi * 7 * t)
    hit = _hp(rng.standard_normal(len(t)), 2500) * np.exp(-t * 60) * 1.6
    scrape = _bp(rng.standard_normal(len(t)), 3000, 9000) * np.exp(-((t - 0.08) / 0.06) ** 2) * 0.5
    return reverb(stereo(norm(x + hit + scrape), pan), 1.2, 0.2)


def whoosh(dur=0.35, pan=0.0):
    t = _t(dur)
    env = np.sin(np.pi * t / dur) ** 2
    x = np.zeros_like(t)
    n = rng.standard_normal(len(t))
    for i, (lo, hi) in enumerate([(300, 900), (700, 2000), (1500, 4000)]):
        x += _bp(n, lo, hi) * np.sin(np.pi * np.clip(t / dur * 1.2 - i * 0.08, 0, 1)) ** 2
    return stereo(norm(x * env, 0.6), pan)


def drum(pitch=70, pan=0.0, big=False):
    """Skor-like barrel drum: pitched body dropping in pitch + skin slap."""
    t = _t(1.2 if big else 0.7)
    f = pitch * (1 + 0.8 * np.exp(-t * 25))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (4 if big else 7))
    slap = _bp(rng.standard_normal(len(t)), 200, 1200) * np.exp(-t * 40) * 0.6
    return stereo(norm(body + slap), pan)


def war_drums(sec, bpm=96, pan_spread=0.4):
    """A steady procession rhythm: big beat on 1, small on the off-beats."""
    out = np.zeros((int(sec * SR), 2))
    beat = 60 / bpm
    pattern = [(0, True, 62), (0.5, False, 110), (1, False, 95), (1.5, False, 110)]
    bar = 0.0
    while bar < sec:
        for off, big, p in pattern:
            st = int((bar + off * beat) * SR)
            if st >= len(out):
                break
            d = drum(p, rng.uniform(-pan_spread, pan_spread), big)
            e = min(len(out), st + len(d))
            out[st:e] += d[:e - st] * (1.0 if big else 0.55)
        bar += 2 * beat
    return reverb(out, 1.4, 0.18)


def fire(sec):
    """Crackling fire: low roar + random crackles and pops."""
    t = _t(sec)
    roar = _lp(rng.standard_normal(len(t)), 300) * (0.6 + 0.4 * _lp(rng.standard_normal(len(t)), 2) * 8)
    crack = np.zeros(len(t))
    for _ in range(int(sec * 40)):
        p = rng.integers(0, len(t) - 2000)
        L = rng.integers(60, 900)
        crack[p:p + L] += _hp(rng.standard_normal(L), 1500) * np.exp(-np.arange(L) / (L / 5)) * rng.uniform(0.2, 1)
    return np.stack([norm(roar, 0.5) + norm(crack, 0.5), norm(roar, 0.5) + np.roll(norm(crack, 0.5), 400)], 1)


def water(sec):
    """Gentle lapping lake water."""
    t = _t(sec)
    n = rng.standard_normal((len(t), 2))
    out = np.zeros_like(n)
    for ch in range(2):
        lap = _bp(n[:, ch], 150, 1200) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.35 + ch * 0.07) * t + ch)) ** 3
        out[:, ch] = lap
    return norm(out, 0.4)


def oar_stroke(pan=0.0):
    """Paddle entering water: splash + low gulp."""
    t = _t(0.6)
    splash = _bp(rng.standard_normal(len(t)), 800, 5000) * np.exp(-t * 14)
    gulp = np.sin(2 * np.pi * (180 - 120 * t) * t) * np.exp(-t * 10) * 0.6
    return stereo(norm(splash + gulp, 0.7), pan)


def army_roar(sec=2.2, voices=60):
    """Crowd of men shouting together: many detuned buzzy vowel voices + breath noise, swelling."""
    t = _t(sec)
    env = np.clip(t / 0.25, 0, 1) * np.clip((sec - t) / 0.8, 0, 1)
    out = np.zeros((len(t), 2))
    for v in range(voices):
        f = rng.uniform(95, 180) * (1 + 0.04 * np.sin(2 * np.pi * rng.uniform(3, 6) * t + rng.uniform(0, 6)))
        ph = np.cumsum(f) / SR
        saw = 2 * (ph % 1) - 1
        vo = _bp(saw, 500, 1400) + 0.5 * _bp(saw, 1800, 2800)     # an open "ah/oh" shout
        d = rng.uniform(0, 0.25)
        vo *= np.clip((t - d) / 0.15, 0, 1)
        out += stereo(vo, rng.uniform(-0.9, 0.9)) / voices
    breath = _bp(rng.standard_normal((len(t), 2)).T, 300, 3000).T * 0.25
    return reverb(norm((out + breath) * env[:, None], 0.9), 1.8, 0.3)


def shout_fx(x):
    """Make a spoken take sound like a commander's shout across a field: drive, presence, big room."""
    x = np.tanh(x * 3.0) * 0.8
    x = x + _bp(x, 1800, 3500) * 0.6
    return reverb(stereo(norm(x)), 2.2, 0.35)


def drone(sec, base=55):
    """Low dramatic bed under the narration."""
    t = _t(sec)
    x = sum(np.sin(2 * np.pi * base * m * t + i) / (i + 1) for i, m in enumerate([1, 1.5, 2, 3]))
    x *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.1 * t)
    env = np.clip(t / 1.5, 0, 1) * np.clip((sec - t) / 1.5, 0, 1)
    return stereo(_lp(x, 400) * env * 0.5)


def conch_horn(sec=1.6):
    """Royal conch (saṅkh) blast: breathy brassy tone that bends up into pitch, with a wobble."""
    t = _t(sec)
    f = 233 * (1 - 0.06 * np.exp(-t * 9)) * (1 + 0.004 * np.sin(2 * np.pi * 5.5 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    tone = sum(a * np.sin(k * ph) for k, a in [(1, 1), (2, 0.55), (3, 0.35), (4, 0.18), (5, 0.1)])
    breath = _bp(rng.standard_normal(len(t)), 300, 2500) * 0.25
    env = np.minimum(1, t / 0.18) * np.clip((sec - t) / 0.45, 0, 1)
    x = np.tanh((tone * 0.6 + breath) * env * 1.6)
    return reverb(stereo(norm(_bp(x, 120, 5000), 0.8)), 2.2, 0.35)


def gong(pitch=110, sec=3.0):
    """Big bronze gong: inharmonic partials with slow beating, long tail."""
    t = _t(sec)
    x = np.zeros_like(t)
    for r, a, d in [(1, 1, 1.2), (1.48, 0.6, 1.6), (2.02, 0.45, 2.2), (2.74, 0.3, 3.0), (3.6, 0.2, 4.0), (1.003, 0.7, 1.1)]:
        x += a * np.sin(2 * np.pi * pitch * r * t) * np.exp(-t * d)
    x += _bp(rng.standard_normal(len(t)), 800, 6000) * np.exp(-t * 25) * 0.4
    return reverb(stereo(norm(x, 0.8)), 2.5, 0.3)


def king_call(sec=2.2):
    """'ចូល!' as a sound: gong + boom drum strike, then the conch blast over it."""
    out = np.zeros((int(sec * SR) + SR * 6, 2))
    g = gong(98, 3.0); out[:len(g)] += g * 0.8
    d = drum(48, 0, True); out[:len(d)] += d * 0.9
    c = conch_horn(sec); st = int(0.12 * SR); out[st:st + len(c)] += c * 0.9
    return out


def elephant_trumpet(sec=1.3, pan=0.0):
    """Elephant call: brassy rising-then-falling sweep with vibrato and breath."""
    t = _t(sec); f = 420 + 380 * np.sin(np.pi * t / sec) ** 0.6 + 18 * np.sin(2 * np.pi * 7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(ph * k) / k ** 0.8 for k in range(1, 9))
    x = np.tanh(x * 1.6) + 0.25 * _bp(np.random.randn(len(t)), 600, 3000)
    env = np.minimum(1, t / 0.08) * np.exp(-((t - sec * 0.45) / (sec * 0.6)) ** 2)
    return reverb(stereo(norm(x * env, 0.8), pan), 1.2, 0.2)


def chisel(pan=0.0):
    """One chisel tap on sandstone: click + short stony ring."""
    t = _t(0.25); x = _hp(np.random.randn(len(t)), 2500) * np.exp(-t * 90) + 0.4 * np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 40)
    return stereo(norm(x, 0.7), pan)
