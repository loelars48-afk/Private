"""Lager lydene til stua i det røde huset av ekte opptak: snorking, vedfyr, klokketikk, katt og bank på døra.
Opptakene er klipp fra ESC-50, alle lagt ut som CC0 av dem som spilte dem inn (se Kilder i spillet).
Bruk: python3 verktoy/bygg_stuelyd.py <mappe med wav-filene>   (trenger numpy og ffmpeg fra imageio-ffmpeg)"""
import os, subprocess, sys, wave
import numpy as np
import imageio_ffmpeg
inn, ut = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'lyd')
SR = 44100
def les(n):
    w = wave.open(os.path.join(inn, n + '.wav')); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
def kant(x, a=.01, b=.05):
    x = x.copy(); i, j = int(a * SR), int(b * SR); x[:i] *= np.linspace(0, 1, i); x[-j:] *= np.linspace(1, 0, j); return x
def nivaa(x, db):
    """Jevner lyden til en bestemt styrke, uten å klippe toppene."""
    k = 2205; e = np.array([np.sqrt(np.mean(x[i:i + k] ** 2)) for i in range(0, len(x) - k, k)]); r = np.sqrt(np.mean(np.sort(e)[-max(1, len(e) // 4):] ** 2)); x = x * 10 ** (db / 20) / r; return np.tanh(x * 1.1) / 1.1 if abs(x).max() > .9 else x
def runde(x, over):
    """Slutten tones over i begynnelsen, så lyden kan gå i ring uten hopp."""
    n = int(over * SR); a = np.sqrt(np.linspace(0, 1, n)); y = x[:-n].copy(); y[:n] = y[:n] * a + x[-n:] * a[::-1]; return y
def ring(navn, y):
    """Ringlyder får litt ekstra i hver ende, for mp3 legger til stillhet: spilles fra 0,2 s og en hel runde fram."""
    p = int(.2 * SR); z = np.concatenate([y[-p:], y, y[:p]]); lagre(navn, z); print(navn, 'ring fra .2 til %.4f' % (.2 + len(y) / SR))
def lagre(navn, x, kb='64k'):
    f = os.path.join(ut, navn); subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', kb, f], input=(np.clip(x, -.98, .98) * 32767).astype(np.int16).tobytes(), check=True); print(navn, round(len(x) / SR, 2), 's', os.path.getsize(f))
def tone(x, k): i = np.arange(0, len(x) - 1, k); return np.interp(i, np.arange(len(x)), x)
ring('snork.mp3', nivaa(kant(les('5-233312-A-28')[:int(4.98 * SR)], .05, .25), -17))
ring('ovn.mp3', nivaa(runde(les('4-181563-A-12'), .6), -24))
t = les('3-170377-A-38'); i = int(np.argmax(np.abs(t[:int(.9 * SR)]))) - 400; y = np.zeros(4 * SR)      # ett og ett tikk, litt dypere, annethvert lavere som i en gulvklokke
for n in range(4):
    q = kant(tone(t[i + n * SR:i + n * SR + int(.16 * SR)], .62 if n % 2 == 0 else .55), .001, .06); y[n * SR + 2000:n * SR + 2000 + len(q)] += q
ring('klokketikk.mp3', nivaa(y, -24))
lagre('mjau.mp3', nivaa(kant(les('5-256452-A-5')[:int(1.25 * SR)]), -18)); lagre('bank.mp3', nivaa(kant(les('3-154378-A-30')[:int(.95 * SR)]), -15))
