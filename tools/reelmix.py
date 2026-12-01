#!/usr/bin/env python3
# The overview film's soundtrack: cuts the score to the picture, adds the sound design, masters it, lays it under the frames.
#   usage: reelmix.py [FRAMES_DIR] [OUT.mp4]      default: /tmp/reelf  masters/HOMABLE-overview-30s.mp4
#
# The film runs on a bar grid (src/reel.js): 100 BPM in four, downbeats at 0.8 s + 2.4 s × j. The score is a 31 s instrumental at the
# same tempo (prompts/lot.md has the job); its bars are measured here, and whole bars are laid on the film's bars:
#     film bar   1    2  3  4  5   6  7    8  9  10 11  12
#     score bar  1  | 5  6  7  8   9 10 |  9 10  11 12  13       (| = a splice, always into an accented downbeat; REEL_SEQ overrides)
#   so the score's accent opens the frame (3.2 s), its turnaround plays while the model turns into a photograph, its drop is the photograph
#   (12.8 s), and its final hit is the price (27.2 s). Of the orders that fit, this one joins most cleanly: nothing is cut off at either
#   splice (measured as the level that vanishes across the bar line: 0.0 and 0.7 dB, against 0.9 to 5.9 dB at the score's own bar lines).
# Sound design, all quiet: a reversed swell into the first chord, a whoosh as the sign lies down, one soft tuned tick per build step,
# a rising whoosh into the photograph, a long reverb tail on the last hit.
# Inputs (lotwork/ is not in the repo; the raw sounds are licensed for use in the film, not for redistribution):
#   lotwork/reel_cues.json           the film's own cue sheet (tools/reelcues.py)
#   lotwork/audio/music_a.wav        the score
#   lotwork/audio/sfx/whoosh_soft_airy.wav, whoosh_airy_clean.wav
import json, os, subprocess, sys, re
import numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly, stft, fftconvolve, butter, sosfilt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); AUD = f'{ROOT}/lotwork/audio'; SR = 48000
FRAMES = sys.argv[1] if len(sys.argv) > 1 else '/tmp/reelf'
OUT = sys.argv[2] if len(sys.argv) > 2 else f'{ROOT}/masters/HOMABLE-overview-30s.mp4'
cues = json.load(open(f'{ROOT}/lotwork/reel_cues.json')); T, BEAT, BAR0, S = cues['T'], cues['BEAT'], cues['BAR0'], cues['S']; BAR = 4 * BEAT
N = int(round(T * SR)); rng = np.random.default_rng(7)
SEQ = [tuple(map(int, r.split('-'))) for r in os.environ.get('REEL_SEQ', '1-1,5-10,9-13').split(',')]   # runs of score bars, in film order
LUFS, CEIL = -14.0, -1.5                                   # integrated loudness target; limiter ceiling, dBFS
db = lambda v: 20 * np.log10(np.maximum(v, 1e-9)); lin = lambda d: 10 ** (d / 20)


def load(path):
    sr, x = wavfile.read(path); x = x.astype(np.float64) / 32768.0
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: g = np.gcd(SR, sr); x = resample_poly(x, SR // g, sr // g, axis=0)
    return x


def onset_env(mono):
    hop, win = 128, 1024
    _, tt, Z = stft(mono, SR, nperseg=win, noverlap=win - hop, boundary=None, padded=False)
    lm = np.log1p(200 * np.abs(Z)); return tt[1:], np.maximum(lm[:, 1:] - lm[:, :-1], 0).sum(0)


def downbeats(x, nb=13, per=.6, ph=.02):
    """the score's downbeats: the strongest onset near each expected one, then a straight line through them"""
    tf, fl = onset_env(x.mean(1)); meas = []
    for k in range(nb):
        t0 = ph + k * 4 * per; w = (tf > t0 - .07) & (tf < t0 + .07); meas.append(tf[w][np.argmax(fl[w])])
    meas = np.array(meas); k = np.arange(nb); bar, p0 = np.polyfit(k, meas, 1)
    return p0 + k * bar, meas, bar


def add(dst, src, at, gain=1.0):
    """mix src (samples × 2) into dst starting at film time `at` (seconds)"""
    i = int(round(at * SR)); a, b = max(i, 0), min(i + len(src), len(dst))
    if b > a: dst[a:b] += gain * src[a - i:b - i]


def fade(x, fin=0.0, fout=0.0):
    x = x.copy(); n = len(x); a, b = min(int(fin * SR), n), min(int(fout * SR), n)
    if a: x[:a] *= np.sin(.5 * np.pi * np.linspace(0, 1, a))[:, None]
    if b: x[n - b:] *= np.cos(.5 * np.pi * np.linspace(0, 1, b))[:, None]
    return x


def reverb_ir(rt60, dur, lo=180, hi=6500, dark=1500, pre=.012):
    """a plain synthetic hall: decaying stereo noise, darker as it rings"""
    n = int(dur * SR); t = np.arange(n) / SR; out = np.zeros((n, 2))
    for ch in range(2):
        a = sosfilt(butter(2, [lo, hi], btype='band', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-6.91 * t / (rt60 * .6))
        b = sosfilt(butter(2, [lo, dark], btype='band', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-6.91 * t / rt60)
        out[:, ch] = a + b
    out[:int(pre * SR)] = 0; out *= (1 - np.exp(-t / .004))[:, None]
    return out / np.sqrt((out ** 2).sum() / 2)


def tick(f0, level, low=False):
    """a soft wood-block tick on the fifth of the score's key (A): a very short sine, a shorter bright partial, a 2 ms breath of noise"""
    n = int(.22 * SR); t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f0 * t) * np.exp(-t / .014) + .25 * np.sin(2 * np.pi * 4 * f0 * t) * np.exp(-t / .006)
    if low: y += .55 * np.sin(2 * np.pi * .5 * f0 * t) * np.exp(-t / .022)
    c = sosfilt(butter(2, [1500, 5000], btype='band', fs=SR, output='sos'), rng.standard_normal(n)) * np.exp(-t / .0018)
    y = (y + .35 * c / np.abs(c).max()) * (1 - np.exp(-t / .0008)); y *= lin(level) / np.abs(y).max()
    return np.stack([y, y], 1)


def build():
    m = load(f'{AUD}/music_a.wav'); on, meas, bar = downbeats(m); B = lambda k: on[k - 1]             # B(k): downbeat of score bar k, seconds
    film = lambda j: BAR0 + BAR * j                                                                 # downbeat of film bar j + 1
    X, H = .025, .010                                                                               # splices sit 25 ms ahead of the downbeat, 20 ms long
    seg = lambda a, b: m[int(round(a * SR)):int(round(b * SR))]
    mus = np.zeros((N + SR, 2)); j = 0
    for a, b in SEQ:                                                                                # each run of score bars a…b goes on the next film bars
        first, last = a == SEQ[0][0] and j == 0, (a, b) == SEQ[-1]
        s0 = 0 if first else B(a) - X - H; s1 = len(m) / SR if last else B(b + 1) - X + H
        add(mus, fade(seg(s0, s1), .004 if first else 2 * H, 0 if last else 2 * H), film(j) - (B(a) - s0)); j += b - a + 1
    mus = mus[:N]

    # the reversed swell into the first chord: the chord's own first second, run backwards through the hall
    chord = seg(B(1), B(1) + 1.2); ir = reverb_ir(1.1, 1.3); n0 = int(film(0) * SR)
    sw = np.stack([fftconvolve(chord[:, c], ir[::-1, c]) for c in range(2)], 1)[len(ir) - 1 - n0:len(ir) - 1]
    sw = fade(sw, .30, .02); sw *= lin(-26) / np.sqrt((sw[-int(.2 * SR):] ** 2).mean())
    swell = np.zeros((N, 2)); add(swell, sw, 0)

    # the tail: the last fill and the final hit ring on through the price
    send = mus.copy(); t = np.arange(N) / SR; send *= np.clip((t - (film(11) - BEAT)) / BEAT, 0, 1)[:, None]
    ir = reverb_ir(4.6, 3.4); i0 = int((film(11) - BEAT) * SR)
    tail = np.zeros((N, 2)); wet = np.stack([fftconvolve(send[i0:, c], ir[:, c]) for c in range(2)], 1)[:N - i0]; tail[i0:] = wet * lin(-5)

    # the build: one tick a step, a little brighter and firmer as it goes; the four enclosure layers an octave fuller
    fx = np.zeros((N, 2)); steps = [c for c in cues['cards'] if c['g'] in ('frame', 'enc')]; A5 = 880.0
    room = reverb_ir(.35, .5, 300, 5000, 2500, .006)
    for i, c in enumerate(steps):
        enc = c['g'] == 'enc'; y = np.vstack([tick(A5, (-14.5 if enc else -17.5) + 2.0 * i / len(steps), low=enc), np.zeros((int(.4 * SR), 2))])
        wet = np.stack([fftconvolve(y[:, ch], room[:, ch])[:len(y)] for ch in range(2)], 1)
        add(fx, y + lin(-12) * wet, c['t'])
    # whooshes
    w1 = load(f'{AUD}/sfx/whoosh_soft_airy.wav'); w2 = load(f'{AUD}/sfx/whoosh_airy_clean.wav')
    pk = lambda w: np.argmax(np.convolve(np.abs(w).max(1), np.ones(2400) / 2400, 'same')) / SR
    add(fx, w1, 2.32 - pk(w1), lin(-8))                                                            # the sign lies down (1.9 → 2.9 s)
    w2 = fade(w2[int(1.05 * SR):], .25, .3); add(fx, w2, S['lapse'] - pk(w2), lin(-6))              # the model turns into the photograph; peak on the downbeat
    mix = mus + swell + tail + fx
    mix[-int(.30 * SR):] *= np.cos(.5 * np.pi * np.linspace(0, 1, int(.30 * SR)))[:, None]
    return mix, dict(mus=mus, swell=swell, tail=tail, fx=fx), dict(on=on, meas=meas, bar=bar)


def loudness(path):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = r[r.rfind('Summary:'):]; g = lambda k: float(re.search(k + r':\s+(-?[\d.]+)', s).group(1))
    return g('I'), g('LRA'), g('Peak')


def write(path, x): wavfile.write(path, SR, np.round(np.clip(x, -1, 1) * 32767).astype(np.int16))


def master(mix):
    pre, out = f'{AUD}/overview_premix.wav', f'{AUD}/overview_mix.wav'; write(pre, mix * lin(-3)); l0 = loudness(pre)[0]; g = LUFS - l0
    for _ in range(3):                                                                              # the limiter takes a little loudness back: correct for it
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', pre, '-af', f'volume={g:.2f}dB,alimiter=limit={lin(CEIL):.4f}:attack=4:release=60:level=0', '-ar', str(SR), out], check=True)
        l, lra, pk = loudness(out)
        if abs(l - LUFS) < .15: break
        g += LUFS - l
    return out, dict(lufs=l, lra=lra, true_peak=pk, gain_db=round(g - 3, 2))


def report(out, parts, info):
    sr, y = wavfile.read(out); y = y.astype(np.float64) / 32768.0; mono = y.mean(1); tf, fl = onset_env(mono)
    print(f"score: bar {info['bar']:.5f} s ({240 / info['bar']:.3f} BPM); measured downbeats minus the fitted line, ms: " + ' '.join(f'{1000 * (a - b):+.0f}' for a, b in zip(info['meas'], info['on'])))
    # 1. is the music on the film's beats?
    beats = np.arange(BAR0 % BEAT, T - 2.9, BEAT); off = []
    for b in beats[1:]:
        w = (tf > b - .1) & (tf < b + .1); off.append(tf[w][np.argmax(fl[w])] - b)
    off = np.array(off); near = np.abs(off) < .05
    print(f'beats: {near.sum()} of {len(off)} film beats have their strongest onset within 50 ms; those sit {1000 * off[near].mean():+.1f} ms from the beat (sd {1000 * off[near].std():.1f} ms)')
    # 2. the arc, bar by bar on the film's grid
    rms = lambda sig, a, b: db(np.sqrt(np.mean(sig[int(max(a, 0) * SR):int(b * SR)] ** 2) + 1e-14))
    print('film bars (start s: level dB, first-beat level dB): ' + '  '.join(f'{BAR0 + BAR * j:.1f}: {rms(mono, BAR0 + BAR * j, min(BAR0 + BAR * (j + 1), T)):.1f}/{rms(mono, BAR0 + BAR * j, BAR0 + BAR * j + BEAT):.1f}' for j in range(int((T - BAR0) / BAR) + 1)))
    print(f'head 0–0.8 s: {rms(mono, 0, .8):.1f} dB;  last second: {rms(mono, T - 1, T):.1f} dB;  last 50 ms: {rms(mono, T - .05, T):.1f} dB')
    # 3. the splices: the largest sample-to-sample step near each, against the largest anywhere else
    d = np.abs(np.diff(mono)); sp = [BAR0 + BAR * j - .025 for j in np.cumsum([b - a + 1 for a, b in SEQ])[:-1]]
    print('splices: largest step within 20 ms ' + ', '.join(f'{d[int((s - .02) * SR):int((s + .02) * SR)].max():.4f} at {s:.3f} s' for s in sp) + f'; largest in the whole mix {d.max():.4f}')
    # 4. the sound design against the music under it
    m, fx = parts['mus'].mean(1), parts['fx'].mean(1); steps = [c['t'] for c in cues['cards'] if c['g'] in ('frame', 'enc')]
    pkdb = lambda sig, a, b: db(np.abs(sig[int(a * SR):int(b * SR)]).max())
    print('ticks: peak dB (tick / music in the same 60 ms): ' + ' '.join(f'{pkdb(fx, t, t + .06):.0f}/{pkdb(m, t, t + .06):.0f}' for t in steps))
    hp = lambda sig: sosfilt(butter(4, 2000, btype='high', fs=SR, output='sos'), sig); fh, mh = hp(fx), hp(m)
    print('ticks above 2 kHz, level dB over 40 ms (tick / music): ' + ' '.join(f'{rms(fh, t, t + .04):.0f}/{rms(mh, t, t + .04):.0f}' for t in steps))
    print(f"whooshes above 2 kHz (effect / music): sign {rms(fh, 2.1, 2.6):.1f}/{rms(mh, 2.1, 2.6):.1f};  into the photograph {rms(fh, S['lapse'] - .5, S['lapse']):.1f}/{rms(mh, S['lapse'] - .5, S['lapse']):.1f}")
    print(f"whooshes, level dB (effect / music): sign {rms(fx, 2.1, 2.6):.1f}/{rms(m, 2.1, 2.6):.1f};  into the photograph {rms(fx, S['lapse'] - .5, S['lapse']):.1f}/{rms(m, S['lapse'] - .5, S['lapse']):.1f};  tail at +1 s {rms(parts['tail'].mean(1), BAR0 + BAR * 11 + 1, BAR0 + BAR * 11 + 1.5):.1f}, at +2 s {rms(parts['tail'].mean(1), BAR0 + BAR * 11 + 2, BAR0 + BAR * 11 + 2.5):.1f}")


if __name__ == '__main__':
    mix, parts, info = build(); out, m = master(mix); print('master:', m); report(out, parts, info)
    n = len([f for f in os.listdir(FRAMES) if f.endswith('.jpg')]); assert n == round(T * 24), f'{n} frames, expected {round(T * 24)}'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', f'{FRAMES}/f%04d.jpg', '-i', out, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-maxrate', '10M', '-bufsize', '20M', '-pix_fmt', 'yuv420p',
                    '-profile:v', 'high', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', str(SR), '-movflags', '+faststart', '-shortest', OUT], check=True)
    print('wrote', OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB')
