"""Lager lyd/verk.mp3, en sømløs sløyfe av ekte verkslyd. Bruk: python bygg_verk.py ut.mp3 fil[:dB] [fil[:dB] ...]
Første fil er grunnlaget. Fra hver fil brukes det jevneste stykket, og filene legges oppå hverandre."""
import subprocess, sys, tempfile, os, numpy as np, imageio_ffmpeg
FF, SR, LEN, KRYSS = imageio_ffmpeg.get_ffmpeg_exe(), 44100, 34., 3.
def les(f):
    r = subprocess.run([FF, '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-af', 'highpass=f=38,highpass=f=38', '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)
def jevnest(d, n):
    """Starten på det stykket der styrken svinger minst, uten knepp og stillhet."""
    b = SR // 5; r = np.array([np.sqrt((d[i:i + b] ** 2).mean()) for i in range(0, len(d) - b, b)]); k = n // b; q = 20 * np.log10(r + 1e-6)
    if k >= len(q): return 0
    return min(range(0, len(q) - k, 2), key=lambda i: q[i:i + k].std() + .5 * max(0, np.ptp(q[i:i + k]) - 12)) * b
def sloyfe(d, n):
    """n punkter som går rundt uten skjøt. Korte opptak skjøtes med seg selv først."""
    x = int(KRYSS * SR); t = np.linspace(0, 1, x); inn, ut = np.sin(t * np.pi / 2), np.cos(t * np.pi / 2)
    while len(d) < n + x: a = d; y = min(x, len(a) // 3); u = np.linspace(0, np.pi / 2, y); d = np.concatenate([a[:-y], a[-y:] * np.cos(u) + a[:y] * np.sin(u), a[y:]])
    s = jevnest(d, n + x); e = d[s:s + n + x].copy(); e[:x] = e[:x] * inn + e[n:n + x] * ut; return e[:n]
def main():
    ut, n, M = sys.argv[1], int(LEN * SR), None
    for i, a in enumerate(sys.argv[2:]):
        f, _, db = a.rpartition(':') if a.count(':') else (a, '', '0'); s = sloyfe(les(f), n); s /= np.sqrt((s ** 2).mean()); s *= 10 ** (float(db) / 20); M = s if M is None else M + np.roll(s, i * n // 3)
    M /= np.sqrt((M ** 2).mean()); M *= 10 ** (-19 / 20); M = np.tanh(M * 1.2) / 1.2; p = np.concatenate([M[-SR // 2:], M, M[:SR // 2]])   # et halvt sekund ekstra i hver ende, så mp3-skjøten ligger utenfor sløyfa
    b = np.array([np.sqrt((M[i:i + SR] ** 2).mean()) for i in range(0, n - SR, SR)]); S = np.abs(np.fft.rfft(M)) ** 2; q = np.fft.rfftfreq(n, 1 / SR); print(f'topp {np.abs(M).max():.2f}  svingning {20 * np.log10(b.max() / b.min()):.1f} dB  hopp i skjøten {abs(M[0] - M[-1]):.4f} mot {np.abs(np.diff(M)).max():.4f}  tyngdepunkt {(S * q).sum() / S.sum():.0f} Hz')
    with tempfile.NamedTemporaryFile(suffix='.raw', delete=False) as t: t.write((p * 32767).astype('<i2').tobytes())
    subprocess.run([FF, '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', t.name, '-b:a', '80k', ut], check=True); os.unlink(t.name); print(ut, os.path.getsize(ut), 'byte')
main()
