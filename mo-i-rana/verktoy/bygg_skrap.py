"""Lager lyd/skrap.mp3: brøyteskjæret mot asfalten, en løkke på seks sekunder uten hørbar skjøt.
Bruk: python3 bygg_skrap.py <mappe med opptakene> <utmappe> [ffmpeg]. Opptakene er «Scrapes» av AntumDeluge, CC0 fra OpenGameArt: en gjenstand dratt over en murstein."""
import sys, subprocess, wave, numpy as np
I, UT = sys.argv[1:3]; FF = sys.argv[3] if len(sys.argv) > 3 else 'ffmpeg'; SR = 44100; rng = np.random.default_rng(7); N = SR * 6; ut = np.zeros(N)
def les(n, r):
    b = subprocess.run([FF, '-v', 'error', '-i', f'{I}/scrape-{n}.wav', '-af', f'aformat=channel_layouts=mono,aresample={SR},asetrate={int(SR * r)},aresample={SR},highpass=f=70', '-f', 's16le', '-'], check=True, capture_output=True).stdout
    a = np.frombuffer(b, np.int16) / 32768; k = int(.28 * SR); a = a[int(.12 * SR):-int(.12 * SR)]; a = a / (np.sqrt((a ** 2).mean()) + 1e-6); w = np.ones(len(a)); w[:k] = np.sin(np.linspace(0, np.pi / 2, k)); w[-k:] = np.cos(np.linspace(0, np.pi / 2, k)); return a * w
import tempfile, os; TMP = os.path.join(tempfile.mkdtemp(), 'skrap.wav'); t = 0; L = [1, 2, 4, 1, 5, 2, 3, 8, 1, 6, 2, 7]
for lag, r0, v in [(0, .62, 1.0), (1, .42, .8), (2, .95, .28)]:          # tre lag: det tunge stålet, rumlingen under og den lyse skrapingen
    t = int(rng.integers(0, N)); slutt = t + N; i = lag * 3
    while t < slutt:
        a = les(L[i % len(L)], r0 * rng.uniform(.93, 1.07)); i += 1; a = a[:max(1, slutt - t + int(.25 * SR))]; np.add.at(ut, (t + np.arange(len(a))) % N, a * v); t += max(int(.35 * SR), len(a) - int(.3 * SR))
e = np.sqrt(np.convolve(np.r_[ut[-SR // 4:], ut, ut[:SR // 4]] ** 2, np.ones(SR // 2) / (SR // 2), 'valid'))[:N]; ut = ut / (e + .15 * e.mean()); ut = np.tanh(ut / np.abs(ut).max() * 2.4); ut *= .7 / np.abs(ut).max()
k = int(.1 * SR); p = np.r_[ut[-k:], ut, ut[:k]]                          # litt ekstra i hver ende, så løkka kan klippes rett i nettleseren
w = wave.open(TMP, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((p * 32767).astype(np.int16).tobytes()); w.close()
subprocess.run([FF, '-v', 'error', '-y', '-i', TMP, '-b:a', '80k', f'{UT}/skrap.mp3'], check=True)
