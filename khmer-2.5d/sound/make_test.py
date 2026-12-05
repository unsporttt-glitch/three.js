"""Build the sound test: time shots to the narration, render them, mix VO + SFX + bed, mux.

python3 -I sound/make_test.py <voice_dir> <out.mp4>
voice_dir holds 01..04 (.mp3 or .wav, narration lines). ចូល! is a sound effect (gong + drum + royal conch), not a voice.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'sound'))
import sfx  # noqa: E402

SR = sfx.SR
vdir, out_mp4 = sys.argv[1], sys.argv[2]
work = os.path.join(ROOT, 'out', 'sound_test'); os.makedirs(work, exist_ok=True)


def load(path):
    wav = os.path.join(work, os.path.basename(path) + '.wav')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), wav], check=True)
    sr, x = wavfile.read(wav)
    x = x.astype(np.float32) / 32768
    # trim leading/trailing silence
    idx = np.where(np.abs(x) > 0.01)[0]
    return x[max(0, idx[0] - 800): idx[-1] + 2400] if len(idx) else x


# narration line, its shot, caption chunks (hand-split Khmer: no spaces between words)
PLAN = [
    ('01', 's08_hero', [('ប៉ុន្តែ', 0), ('ព្រះអង្គម្ចាស់មួយអង្គ', 0), ('មិនព្រមចុះចាញ់ទេ', 0), ('ព្រះនាមរបស់ព្រះអង្គ', 0), ('ជ័យវរ្ម័ន', 1)]),
    ('02', 's10_army', [('ព្រះអង្គប្រមូល', 0), ('ទ័ពខ្មែរ', 0), ('ហើយតស៊ូ', 0), ('រយៈពេលបួនឆ្នាំ', 0)]),
    ('03', 's14_boat', [('សមរភូមិដ៏ធំមួយ', 0), ('កើតឡើងលើ', 0), ('ផ្ទៃទឹក', 0), ('បឹងទន្លេសាប', 1)]),
    ('04', 's13_clash', [('ទូកប្រឈម', 0), ('នឹងទូក', 0), ('លំពែងប្រឈម', 0), ('នឹងលំពែង', 0)]),
]
PRE, POST = 0.35, 0.45
SHOUT_EXTRA = 1.8          # extra time at the end of the army shot for "ចូល!" + roar

def vfile(k):
    for ext in ('.wav', '.mp3'):
        if os.path.exists(os.path.join(vdir, k + ext)): return os.path.join(vdir, k + ext)
    raise SystemExit('missing narration ' + k)


vo = {k: load(vfile(k)) for k, _, _ in PLAN}

shots, t = [], 0.0
for k, shot, chunks in PLAN:
    L = len(vo[k]) / SR
    dur = PRE + L + POST + (SHOUT_EXTRA if shot == 's10_army' else 0)
    # spread caption chunks over the spoken part by Khmer character count
    w = np.array([len(c) for c, _ in chunks], float); edges = PRE + np.concatenate([[0], np.cumsum(w) / w.sum()]) * L
    caps = [{'t0': round(float(edges[i]) if i else 0, 3), 't1': round(float(edges[i + 1]) if i < len(chunks) - 1 else 99, 3), 'text': c, 'hl': bool(h)} for i, (c, h) in enumerate(chunks)]
    cfg = {'dur': round(dur, 3), 'caps': caps}
    if shot == 's10_army':
        cfg['raiseAt'] = round(PRE + L + 0.25, 3)
        caps[-1]['t1'] = cfg['raiseAt']
        caps.append({'t0': cfg['raiseAt'], 't1': 99, 'text': 'ចូល!', 'hl': True})
    if shot == 's13_clash':
        cfg['hits'] = [round(x, 2) for x in np.arange(0.5, dur - 0.3, 0.68)]
    shots.append({'shot': shot, 'start': t, 'vo': k, 'cfg': cfg}); t += dur
total = t
json.dump(shots, open(os.path.join(work, 'timing.json'), 'w'), ensure_ascii=False, indent=1)

# ---------- audio ----------
# Narrator first: effects live on their own bus, sit lower, and duck under the voice.
VO_GAIN = 1.0
SFX_GAIN = 0.6           # whole effects bus about -4.4 dB
DUCK_DB = -9.0           # extra cut on the effects while the narrator speaks
vo_bus = np.zeros((int((total + 2) * SR), 2))
sfx_bus = np.zeros_like(vo_bus)
mix = sfx_bus            # put() writes effects here; narration goes to vo_bus


def put(x, at, gain=1.0, bus=None):
    bus = sfx_bus if bus is None else bus
    st = int(at * SR); x = x if x.ndim == 2 else sfx.stereo(x)
    e = min(len(bus), st + len(x)); bus[st:e] += x[:e - st] * gain


def duck_gain(v, db=DUCK_DB, lead=0.08, release=0.35):
    """Gain curve that dips the effects by `db` whenever the narration is audible.
    Ducks `lead` s before each word starts, eases back up over `release` s after it."""
    from scipy.ndimage import maximum_filter1d
    from scipy.signal import lfilter
    speech = (np.abs(v).max(1) > 0.02).astype(float)
    n = int(lead * SR); speech = maximum_filter1d(speech, 2 * n + 1, origin=0)   # open early, hold
    r = np.exp(-1 / (release * SR))
    env = np.clip(lfilter([1 - r], [1, -r], speech) * 3, 0, 1)
    return 10 ** (db * env / 20)


put(sfx.drone(total, 55), 0, 0.22)
for s in shots:
    a, d, c = s['start'], s['cfg']['dur'], s['cfg']
    put(vo[s['vo']], a + PRE, VO_GAIN, bus=vo_bus)
    if s['shot'] == 's08_hero':
        put(sfx.fire(d), a, 0.22)
        put(sfx.drum(55, 0, True), a + PRE + len(vo['01']) / SR - 0.9, 0.5)   # boom under the name reveal
    if s['shot'] == 's10_army':
        put(sfx.war_drums(d, 96), a, 0.28)
        put(sfx.whoosh(0.3), a + c['raiseAt'] - 0.15, 0.35)
        put(sfx.king_call(), a + c['raiseAt'], 0.8)
        put(sfx.army_roar(2.0), a + c['raiseAt'] + 0.35, 0.55)
    if s['shot'] == 's14_boat':
        put(sfx.water(d), a, 0.3)
        for i in range(int(d / 0.75)):
            put(sfx.oar_stroke(-0.5 if i % 2 else 0.5), a + 0.2 + i * 0.75, 0.35)
        put(sfx.war_drums(d, 120), a, 0.18)
    if s['shot'] == 's13_clash':
        put(sfx.water(d), a, 0.18)
        put(sfx.army_roar(d, 40), a, 0.18)
        for h in c['hits']:
            put(sfx.whoosh(0.25, -0.3), a + h - 0.2, 0.3)
            put(sfx.sword_clang(pan=float(np.random.uniform(-0.3, 0.3))), a + h, 0.55)
mix = vo_bus + sfx_bus * SFX_GAIN * duck_gain(vo_bus)[:, None]
mix = mix[:int(total * SR)]
# gentle limiter
mix = np.tanh(mix * 1.1) * 0.9
wav = os.path.join(work, 'mix.wav'); wavfile.write(wav, SR, (mix * 32767).astype(np.int16))

# ---------- video ----------
parts = []
for s in shots:
    o = os.path.join(work, s['shot'] + '.mp4'); parts.append(o)
    env = dict(os.environ, CFG=json.dumps(s['cfg'], ensure_ascii=False))
    subprocess.run(['node', os.path.join(ROOT, 'render.js'), s['shot'], str(s['cfg']['dur']), o], check=True, env=env)
lst = os.path.join(work, 'list.txt'); open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', out_mp4], check=True)
print(out_mp4, round(total, 2), 's')
