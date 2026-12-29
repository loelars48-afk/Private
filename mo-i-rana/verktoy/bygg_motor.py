"""Lager motorlyden av et ekte opptak av en Ferrari 458 Italia (se kilder i LES-MEG.md). Trenger numpy, scipy, soundfile og ffmpeg.
Bruk: python bygg_motor.py <opptak.wav, 44,1 kHz mono> <ffmpeg> <mappe for lyd/>
Opptaket har tomgang, turing og to fulle akselerasjoner på rulle. Turtallet følges gjennom lyden, og korte biter av opptaket rettes til fast turtall
og settes sammen til sømløse sløyfer: P = pådrag, S = slipp av gassen. Spillet blander nabosløyfer og justerer farten på dem (js/motorlyd.js)."""
import json, subprocess, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt, hilbert, resample_poly
SR = 44100; R = np.random.default_rng(458)

def spor(x, A=None, tol=.13, H=(1, 1.5, 2, 2.5, 3), V=(1, .35, 1, .35, .6), n=4096, h=441, strid=60, omr=None, t0=0, t1=0):
    """Tenningsfrekvensen over tid ved dynamisk programmering på en harmonisk sum. A: ankerpunkter (sekund, Hz), eller omr=(Hz fra, til) uten."""
    if A: T = np.arange(A[0][0], A[-1][0], h / SR); g = np.interp(T, [a[0] for a in A], np.log([a[1] for a in A])); K = np.linspace(-tol, tol, 81)
    else: T = np.arange(t0, t1, h / SR); g = np.zeros(len(T)); K = np.linspace(*np.log(omr), 180)
    W = np.hanning(n); C = np.zeros((len(T), len(K))); F = np.arange(2 * n + 1) * SR / (4 * n)
    for i, t in enumerate(T):
        c = int(t * SR); s = x[max(0, c - n // 2):c + n // 2]; M = np.log(np.abs(np.fft.rfft(np.pad(s, (0, n - len(s))) * W, 4 * n)) + 1e-3); M -= np.median(M[:4000]); f = np.exp(g[i] + K)
        for q, v in zip(H, V): C[i] += v * np.interp(f * q, F, M)
    D = C[0].copy(); B = np.zeros(C.shape, int); st = np.abs(K[:, None] - K[None]) * strid
    for i in range(1, len(T)): q = D[None] - st; B[i] = q.argmax(1); D = q.max(1) + C[i]
    p = [int(D.argmax())]
    for i in range(len(T) - 1, 0, -1): p.append(B[i][p[-1]])
    f = np.exp(g + K[np.array(p[::-1])]); w = np.hanning(15); w /= w.sum(); return T, np.convolve(np.pad(f, 7, 'edge'), w, 'valid')

def fase(x, T, f):
    """Fase i tenninger for hver prøve, låst til den målte bølgen."""
    a, b = int(T[0] * SR), int(T[-1] * SR); F = np.interp(np.arange(a, b) / SR, T, f); P = np.cumsum(F) / SR; z = hilbert(x[a:b]) * np.exp(-2j * np.pi * P); s = butter(2, 14, fs=SR, output='sos')
    P = P + np.unwrap(np.angle(sosfiltfilt(s, z.real) + 1j * sosfiltfilt(s, z.imag))) / 2 / np.pi; return a, np.maximum.accumulate(P + np.arange(len(P)) * 1e-9), np.gradient(P) * SR

class Kilde:
    """En del av opptaket der fasen er kjent."""
    def __init__(s, x4, a, P, F): s.x, s.a, s.P, s.F = x4, a, P, F
    def bit(s, p0, n, trinn): t = np.interp(p0 + np.arange(n) * trinn, s.P, np.arange(len(s.P)) + s.a) * 4; i = t.astype(int); q = t - i; return s.x[i] * (1 - q) + s.x[i + 1] * q

def sloyfe(K, hz, sek=2.6, korn=.20, over=.055, vidde=.14):
    """Setter tilfeldige biter nær hz etter hverandre, skjøtt der bølgene passer sammen. Lengden er et helt antall motorsykluser (8 tenninger)."""
    sy = 8 / hz; G = max(1, round(korn / sy)) * 8; X = max(2, round(over * hz)); n = round(sek / (G / hz)); tr = hz / SR; N = round(n * G / tr); tr = n * G / N; g = N // n; ov = round(X / tr); ut = np.zeros(N + ov); C = []
    for k in K:
        ok = np.abs(np.log(np.maximum(k.F, 1) / hz)) < vidde; i = np.flatnonzero(ok); 
        if len(i): C += [(k, p) for p in np.arange(np.ceil(k.P[i[0]]), k.P[i[-1]] - G - X - 2, 1.) if ok[np.searchsorted(k.P, p + G / 2)]]
    assert len(C) > 6, (hz, len(C))  # hopp over biter med smell eller annen klang enn de fleste
    if n == 1:  # ett sammenhengende stykke, skjøtt der slutten ligner mest på starten
        best = max(((np.corrcoef(b[:ov], b[-ov:])[0, 1], i) for i, b in ((i, C[i][0].bit(C[i][1], N + ov, tr)) for i in range(0, len(C), max(1, len(C) // 90)))), key=lambda q: q[0]); k, p = C[best[1]]; b = k.bit(p, N + ov, tr); y = b[:N].copy(); w = np.sin(np.linspace(0, np.pi / 2, ov)) ** 2; y[:ov] = b[:ov] * w + b[N:N + ov] * (1 - w); return y, best[0]
    if len(C) > 24: B = [k.bit(p, g + ov, tr) for k, p in C]; h = np.array([[np.log(np.std(np.diff(b)) / np.std(b)), np.log(np.abs(np.diff(b)).max() / np.std(np.diff(b)))] for b in B]); a = np.abs(h[:, 0] - np.median(h[:, 0])); v = np.argsort(np.argsort(a)) + np.argsort(np.argsort(h[:, 1])); C = [C[i] for i in np.argsort(v)[:max(20, len(C) // 2)]]
    inn = np.sin(np.linspace(0, np.pi / 2, ov)) ** 2; brukt = []; forst = None
    for j in range(n):
        best = None; nye = [C[m] for m in R.permutation(len(C)) if not any(C[m][0] is k2 and abs(C[m][1] - p2) < G * .3 for k2, p2 in brukt[-2:])]
        for k, p in (nye or C)[:140]:
            b = k.bit(p, g + ov, tr); b = b / (np.sqrt(np.mean(b ** 2)) + 1e-9)
            if j == 0: best = (0, b, k, p); break
            c = np.corrcoef(hale, b[:ov])[0, 1]
            if j == n - 1: c += np.corrcoef(b[-ov:], forst)[0, 1]
            if best is None or c > best[0]: best = (c, b, k, p)
        c, b, k, p = best; brukt.append((k, p)); w = np.ones(g + ov); w[:ov] = inn; w[-ov:] = 1 - inn; ut[j * g:j * g + g + ov] += b * w; hale = b[-ov:]; forst = b[:ov].copy() if j == 0 else forst
        # motfase i skjøten: gang opp så styrken holder seg jevn
    ut[:ov] += ut[N:]; return ut[:N], c

if __name__ == '__main__':
    fil, ff, mappe = sys.argv[1:4]; x, sr = sf.read(fil); assert sr == SR; x = sosfiltfilt(butter(2, 45, 'high', fs=SR, output='sos'), x); x4 = resample_poly(x, 4, 1)
    lag = lambda T, f: Kilde(x4, *fase(x, T, f)); PAA = [lag(*spor(x, A)) for A in ([(84.6, 100), (86, 120), (88, 190), (88.4, 170), (90, 200), (90.2, 180), (91.9, 245)], [(100, 92), (102, 105), (104, 185), (105, 280), (106.4, 415)], [(107.4, 340), (108.5, 400), (109.9, 488)])]
    TOM = [lag(*spor(x, [(25.6, 68), (29.4, 68)], tol=.05))]; T, f = spor(x, omr=(62, 300), t0=46.5, t1=80.5, n=3072, h=220, strid=34, H=(1, 2, 3, 4), V=(.5, 1, .3, .4)); SL = []; d = np.gradient(np.log(f)) / (220 / SR); i = 0; topp = []
    while i < len(T):  # turtallet faller: gassen er sluppet
        if d[i] < -.12:
            j = i
            while j < len(T) - 1 and d[j] < -.05: j += 1
            if T[j] - T[i] > .5 and f[i] > 150 and f[i] < 285: SL.append(lag(T[i:j], f[i:j])); topp.append((round(float(T[i]), 1), round(float(f[i] * 15)), round(float(f[j] * 15))))
            i = j
        i += 1
    print('slipp:', topp); PN, SN = [2000, 2700, 3500, 4500, 5700, 6900], [2700, 3500, 4300, 5300]
    MB = [lag(*spor(x, A, tol=.08)) for A in ([(113.1, 342), (114.7, 330)], [(115.35, 392), (117.05, 340)], [(118.65, 297), (120.2, 293)])]; SL += MB
    L = []; ut = []; pos = 0
    for type, K, nivaa in (('T', TOM, [1000]), ('P', PAA, PN), ('S', SL, SN)):
        for r in nivaa:
            hz = r / 15 if type != 'T' else float(np.median(TOM[0].F)); y, c = sloyfe(K if r != 4300 else MB[2:], hz, **({'sek': 2.9, 'korn': 2.9, 'over': .15, 'vidde': .06} if type == 'T' else {'vidde': .16 if type == 'P' and r < 2500 else .11 if type == 'P' else .15}))
            # like sterk etter øret: målt med demping av bassen
            e = sosfiltfilt(butter(1, 400, 'high', fs=SR, output='sos'), y); y = y * .13 / np.sqrt(np.mean(e ** 2)); kant = round(.12 * SR); z = np.concatenate([y[-kant:], y, y[:kant]]); L.append([type, round(hz * 15), (pos + kant) / SR, len(y) / SR]); ut.append(z); pos += len(z); print(f'{type}{r}: {len(y)/SR:.2f} s, skjøt {c:.2f}, topp {np.abs(y).max():.2f}')
    hf = sosfiltfilt(butter(4, 2500, 'high', fs=SR, output='sos'), x); q = np.convolve(hf ** 2, np.ones(882) / 882, 'same'); tatt = []  # ekte smell i eksosen like etter at gassen slippes
    for t in np.arange(47, 80.5, .02):
        c = int(t * SR); v = q[c - 4410:c + 4410]
        if q[c] == v.max() or c - 4410 + v.argmax() in range(c - 441, c + 441):
            if q[c] > 6 * np.median(q[c - 26460:c + 26460]) and all(abs(t - u) > .5 for u, _ in tatt): tatt.append((t, q[c] / np.median(q[c - 26460:c + 26460])))
    print('smell:', [(round(float(a), 2), round(float(b), 1)) for a, b in tatt])
    for t, _ in sorted(tatt, key=lambda a: -a[1])[:4]:
        c = int(t * SR); y = sosfiltfilt(butter(3, 220, 'high', fs=SR, output='sos'), x[c - 1800:c + 11000]); y[:300] *= np.linspace(0, 1, 300); y *= np.concatenate([np.ones(3000), np.exp(-np.arange(len(y) - 3000) / 2200)]); y *= .6 / np.abs(y).max(); L.append(['smell', 0, pos / SR, len(y) / SR]); ut += [y, np.zeros(2000)]; pos += len(y) + 2000
    start = x[int(15.45 * SR):int(18.4 * SR)].copy(); start *= .5 / np.abs(start).max(); start[:400] *= np.linspace(0, 1, 400); start[-26000:] *= np.linspace(1, 0, 26000) ** 1.5; L.append(['start', 0, pos / SR, len(start) / SR]); ut.append(start); y = np.concatenate(ut); g = .97 / np.abs(y).max(); print('demping', round(g, 2), 'lengde', round(len(y) / SR, 1))
    sf.write(f'{mappe}/motor.wav', np.clip(y * min(1, g), -1, 1), SR); subprocess.run([ff, '-v', 'error', '-y', '-i', f'{mappe}/motor.wav', '-c:a', 'libmp3lame', '-b:a', '128k', '-ac', '1', f'{mappe}/motor.mp3'], check=True); json.dump({'L': [[a, b, round(c, 5), round(d, 5)] for a, b, c, d in L]}, open(f'{mappe}/motor.json', 'w'))
