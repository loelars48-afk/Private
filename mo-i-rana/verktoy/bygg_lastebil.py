"""Lager lastebillyden av ekte opptak av dieselmotorer (se kilder i LES-MEG.md). Trenger numpy, scipy, soundfile og ffmpeg.
Bruk: python bygg_lastebil.py <mappe med klippene fra ESC-50> <ffmpeg> <mappe for resultatet>
Sløyfene lages som i bygg_motor.py: turtallet følges gjennom opptaket, og biter rettes til fast turtall. T = tomgang, P = pådrag, S = slipp av gassen."""
import json, subprocess, sys, os, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bygg_motor import spor, fase, Kilde, sloyfe, SR
from scipy.signal import butter, sosfiltfilt, resample_poly
H, V = (.5, 1, 1.5, 2, 3), (.6, 1, .7, .6, .4)

def klang(x, bunn, loft):
    """Opptakene er gjort tett på og er tunge i bassen. Demp det høyttalere i telefon og laptop ikke klarer, og løft det man hører."""
    x = sosfiltfilt(butter(2, bunn, 'high', fs=SR, output='sos'), x); return x + loft * sosfiltfilt(butter(1, 260, 'high', fs=SR, output='sos'), x)

if __name__ == '__main__':
    inn, ff, mappe = sys.argv[1:4]
    def lag(navn, omr, t0, t1, bunn, loft):
        x, sr = sf.read(f'{inn}/{navn}-44.wav'); assert sr == SR; T, f = spor(x, omr=omr, t0=t0, t1=t1, n=8192, H=H, V=V, strid=90); print(navn, 'tenning %.1f–%.1f Hz' % (f.min(), f.max())); y = klang(x, bunn, loft); return Kilde(resample_poly(y, 4, 1), *fase(x, T, f))
    TOM = lag('3-128160-A', (39, 46), .1, 4.9, 32, .0); AKS = [lag('1-18527-A', (54, 80), .1, 4.9, 38, 4.5), lag('1-18527-B', (72, 80), .1, 4.35, 38, 4.5)]; RUL = lag('5-243783-A', (49, 55), .1, 4.9, 36, 1.2); KRYP = lag('1-22882-A', (41, 49), .1, 4.9, 36, 2.2)
    L, ut, pos = [], [], 0
    # rpm er merkelappen spillet bruker: tomgangen er tatt opp på 640, resten følger tenningsfrekvensen (seks sylindre: 20 omdreininger per Hz)
    for type, K, hz, rpm, o in (('T', [TOM], float(np.median(TOM.F)), 640, {}), ('P', AKS, 58.5, 1170, {'vidde': .13}), ('P', AKS, 75, 1500, {'vidde': .06}), ('S', [KRYP], float(np.median(KRYP.F)), 890, {}), ('S', [RUL], float(np.median(RUL.F)), 1300, {})):
        y, c = sloyfe(K, hz, sek=2.6, korn=.42, over=.10, **({'vidde': .06} | o)); e = sosfiltfilt(butter(1, 400, 'high', fs=SR, output='sos'), y); y = y * .13 / np.sqrt(np.mean(e ** 2)); kant = round(.12 * SR); z = np.concatenate([y[-kant:], y, y[:kant]])
        q = np.sqrt(np.convolve(y ** 2, np.ones(2205) / 2205, 'same'))[2205:-2205]; print(f'{type}{rpm}: {len(y)/SR:.2f} s, skjøt {c:.2f}, topp {np.abs(y).max():.2f}, styrke {20*np.log10(y.std()):.1f} dB, svinger {20*np.log10(q.max()/q.min()):.1f} dB'); L.append([type, rpm, (pos + kant) / SR, len(y) / SR]); ut.append(z); pos += len(z)
    x, _ = sf.read(f'{inn}/4-195451-A-44.wav'); x = klang(x, 40, 1.2); s = x[:int(3.4 * SR)].copy(); s *= .55 / np.abs(s).max(); s[:300] *= np.linspace(0, 1, 300); s[-30000:] *= np.linspace(1, 0, 30000) ** 1.5; L.append(['start', 0, pos / SR, len(s) / SR]); ut.append(s)
    y = np.concatenate(ut); g = .97 / np.abs(y).max(); print('demping', round(g, 2), 'lengde', round(len(y) / SR, 1)); sf.write(f'{mappe}/lastebil.wav', np.clip(y * min(1, g), -1, 1), SR)
    subprocess.run([ff, '-v', 'error', '-y', '-i', f'{mappe}/lastebil.wav', '-c:a', 'libmp3lame', '-b:a', '112k', '-ac', '1', f'{mappe}/lastebil.mp3'], check=True); json.dump({'L': [[a, b, round(c, 5), round(d, 5)] for a, b, c, d in L]}, open(f'{mappe}/lastebil.json', 'w'))
