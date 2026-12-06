"""Time every shot to the narration, write the subtitles, and mix narration + effects.

python3 -I sound/build_audio.py <episode_dir>
episode_dir/episode.json  lists the lines (see SKILL / episodes/test for the shape)
writes episode_dir/timing.json (shot order, lengths, subtitles) and episode_dir/mix.wav
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d
from scipy.signal import lfilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'sound'))
import sfx  # noqa: E402

SR = sfx.SR
ep_dir = os.path.abspath(sys.argv[1])
ep = json.load(open(os.path.join(ep_dir, 'episode.json')))
work = os.path.join(ep_dir, '.work'); os.makedirs(work, exist_ok=True)

PRE, POST = ep.get('pre', 0.35), ep.get('post', 0.45)
CALL_EXTRA = 1.8           # extra time after the line for the king's ចូល! call + roar
VO_GAIN = 1.0
SFX_GAIN = 0.45            # whole effects bus about -7 dB (user: effects must never compete with the narrator)
DUCK_DB = -16.0            # extra cut on the effects while the narrator speaks


def load(path, cut=None):
    wav = os.path.join(work, 'vo_%d.wav' % abs(hash((path, str(cut)))))
    args = ['ffmpeg', '-y', '-loglevel', 'error'] + (['-ss', str(cut[0]), '-to', str(cut[1])] if cut else []) + ['-i', path, '-ac', '1', '-ar', str(SR), wav]
    subprocess.run(args, check=True)
    x = wavfile.read(wav)[1].astype(np.float32) / 32768
    idx = np.where(np.abs(x) > 0.01)[0]                 # trim silence at both ends
    return x[max(0, idx[0] - 800): idx[-1] + 2400] if len(idx) else x


def voice_of(line):
    if 'cut' in line:                                   # one narration file, cut into lines
        return load(os.path.join(ep_dir, ep['voice']), line['cut'])
    return load(os.path.join(ep_dir, line['voice']))    # one file per line


# ---------- timing + subtitles ----------
shots, t = [], 0.0
for line in ep['lines']:
    v = voice_of(line); L = len(v) / SR
    call = line.get('call', False)
    dur = PRE + L + POST + (CALL_EXTRA if call else 0) + line.get('hold', 0)
    chunks = line['caps']
    w = np.array([len(c) for c, _ in chunks], float)
    edges = PRE + np.concatenate([[0], np.cumsum(w) / w.sum()]) * L   # spread by Khmer character count
    caps = [{'t0': round(float(edges[i]) if i else 0, 3), 't1': round(float(edges[i + 1]) if i < len(chunks) - 1 else 99, 3),
             'text': c, 'hl': bool(h)} for i, (c, h) in enumerate(chunks)]
    cfg = {'dur': round(dur, 3), 'caps': caps}
    for k in ('title', 'next', 'recap', 'v', 'mode', 'relief', 'king'):          # per-line extras passed to the shot
        if k in line: cfg[k] = line[k]
    if call:
        cfg['raiseAt'] = round(PRE + L + 0.25, 3)
        caps[-1]['t1'] = cfg['raiseAt']
        caps.append({'t0': cfg['raiseAt'], 't1': 99, 'text': line.get('callText', 'ចូល!'), 'hl': True})
    if line['shot'].startswith('s13_clash'):
        cfg['hits'] = [round(x, 2) for x in np.arange(0.5, dur - 0.3, 0.68)]
    shots.append({'shot': line['shot'], 'start': round(t, 3), 'cfg': cfg, '_v': v}); t += dur
total = t

# ---------- mix: narrator bus + effects bus ducked under it ----------
vo_bus = np.zeros((int((total + 2) * SR), 2)); sfx_bus = np.zeros_like(vo_bus)


def put(x, at, gain=1.0, bus=None):
    bus = sfx_bus if bus is None else bus
    st = int(at * SR); x = x if x.ndim == 2 else sfx.stereo(x)
    e = min(len(bus), st + len(x)); bus[st:e] += x[:e - st] * gain


def duck_gain(v, db=DUCK_DB, lead=0.15, release=0.7):
    """Dip the effects by `db` while the narrator is audible: starts `lead` s early, eases back over `release` s."""
    speech = (np.abs(v).max(1) > 0.02).astype(float)
    n = int(lead * SR); speech = maximum_filter1d(speech, 2 * n + 1)
    r = np.exp(-1 / (release * SR))
    env = np.clip(lfilter([1 - r], [1, -r], speech) * 3, 0, 1)
    return 10 ** (db * env / 20)


# effect recipe per kind of shot (shot name prefix)
def fx_hero(a, d, c, L):
    put(sfx.fire(d), a, 0.12); put(sfx.drum(55, 0, True), a + PRE + L - 0.9, 0.5)


def fx_army(a, d, c, L):
    put(sfx.war_drums(d, 96), a, 0.28)


def fx_boat(a, d, c, L):
    put(sfx.water(d), a, 0.3); put(sfx.war_drums(d, 120), a, 0.18)
    for i in range(int(d / 0.75)):
        put(sfx.oar_stroke(-0.5 if i % 2 else 0.5), a + 0.2 + i * 0.75, 0.35)


def fx_clash(a, d, c, L):
    put(sfx.water(d), a, 0.18); put(sfx.army_roar(d, 40), a, 0.18)
    for h in c['hits']:
        put(sfx.whoosh(0.25, -0.3), a + h - 0.2, 0.3)
        put(sfx.sword_clang(pan=float(np.random.uniform(-0.3, 0.3))), a + h, 0.55)


# --- Suryavarman II episode (all effects kept low; ambience very low) ---
def fx_title(a, d, c, L): put(sfx.gong(80), a + 0.15, 0.3)
def fx_divided(a, d, c, L): put(sfx.war_drums(d, 80), a, 0.16); put(sfx.army_roar(d, 30), a, 0.06)
def fx_shero(a, d, c, L): put(sfx.drum(55, 0, True), a + PRE + L - 0.9, 0.4)
def fx_elephant(a, d, c, L):
    put(sfx.war_drums(d, 120), a, 0.18); put(sfx.army_roar(d, 30), a, 0.07)
    put(sfx.elephant_trumpet(1.3, -0.4), a + 0.3, 0.3); put(sfx.elephant_trumpet(1.1, 0.4), a + d * 0.55, 0.22)
def fx_leap(a, d, c, L):
    put(sfx.whoosh(0.5), a + 0.25 * d, 0.4); put(sfx.sword_clang(pan=0.2), a + 0.55 * d, 0.4); put(sfx.elephant_trumpet(1.2, 0.3), a + 0.58 * d, 0.25)
def fx_crown(a, d, c, L): put(sfx.gong(110), a + 0.2, 0.35); put(sfx.conch_horn(1.6), a + 0.5, 0.2)
def fx_dream(a, d, c, L): put(sfx.drone(d, 65), a, 0.06); put(sfx.gong(60, 4.0), a + 0.6, 0.18)
def fx_stone(a, d, c, L):
    put(sfx.water(d), a, 0.1)
    for i in range(int(d / 1.4)): put(sfx.oar_stroke(-0.4 if i % 2 else 0.4), a + 0.3 + i * 1.4, 0.2)
def fx_build(a, d, c, L):
    for i in range(int(d / 0.45)): put(sfx.chisel(float(np.random.uniform(-0.6, 0.6))), a + 0.2 + i * 0.45 + np.random.uniform(0, 0.1), 0.14)
def fx_parade(a, d, c, L): put(sfx.war_drums(d, 80), a, 0.15); put(sfx.conch_horn(1.6), a + 0.3, 0.18); put(sfx.elephant_trumpet(1.2, 0.2), a + 1.2, 0.18)
def fx_reveal(a, d, c, L): put(sfx.gong(70, 4.0), a + 0.2, 0.35)
def fx_flag(a, d, c, L): put(sfx.drum(55, 0, True), a + 0.2, 0.3)
def fx_next(a, d, c, L): put(sfx.drum(50, 0, True), a + 0.3, 0.35); put(sfx.gong(90), a + 0.3, 0.25)


RECIPES = {'s08_hero': fx_hero, 's10_army': fx_army, 's32_army': fx_army, 's14_boat': fx_boat, 's13_clash': fx_clash,
           's30_title': fx_title, 's20_divided': fx_divided, 's31_hero': fx_shero, 's21_elephant': fx_elephant, 's22_leap': fx_leap,
           's23_crown': fx_crown, 's24_dream': fx_dream, 's25_stone': fx_stone, 's26_build': fx_build, 's27_parade': fx_parade,
           's28_reveal': fx_reveal, 's29_flag': fx_flag, 's39_next': fx_next}

put(sfx.drone(total, 55), 0, 0.14)
for s in shots:
    a, c = s['start'], s['cfg']; d = c['dur']; L = len(s['_v']) / SR
    put(s.pop('_v'), a + PRE, VO_GAIN, bus=vo_bus)
    for k, fn in RECIPES.items():
        if s['shot'].startswith(k): fn(a, d, c, L)
    if 'raiseAt' in c:                      # the king's ចូល!: gong + drum + royal conch, then the army answers
        put(sfx.whoosh(0.3), a + c['raiseAt'] - 0.15, 0.35)
        put(sfx.king_call(), a + c['raiseAt'], 0.8)
        put(sfx.army_roar(2.0), a + c['raiseAt'] + 0.35, 0.55)

mix = vo_bus + sfx_bus * SFX_GAIN * duck_gain(vo_bus)[:, None]
mix = mix[:int(total * SR)]
speech = np.abs(vo_bus[:len(mix)]).max(1) > 0.02                 # level the narrator to about -16 dBFS RMS (≈ -16 LUFS)
mix *= min(10 ** ((-16 - 20 * np.log10(np.sqrt((vo_bus[:len(mix)][speech] ** 2).mean()) + 1e-9)) / 20),
           10 ** (-1.5 / 20) / (np.abs(mix).max() + 1e-9))       # never past -1.5 dB peak
mix = np.tanh(mix * 1.1) * 0.9                                    # gentle limiter
wavfile.write(os.path.join(ep_dir, 'mix.wav'), SR, (mix * 32767).astype(np.int16))
json.dump({'name': ep.get('name', os.path.basename(ep_dir)), 'total': round(total, 3), 'shots': shots},
          open(os.path.join(ep_dir, 'timing.json'), 'w'), ensure_ascii=False, indent=1)
print('timing.json + mix.wav', round(total, 2), 's')
