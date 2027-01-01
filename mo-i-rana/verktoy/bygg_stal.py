"""Lager lyd/stal1.mp3 (wiren strammes og stålet løftes), lyd/stal2.mp3 (stålet settes ned) og lyd/luft.mp3 (trykkluftbrems).
Bruk: python3 bygg_stal.py <mappe med opptakene> <utmappe>. Krever numpy og ffmpeg.
Opptakene er CC0 fra OpenGameArt: «Metal Impact Sounds» av Hazmat Harry og «Metal clang sounds» av HaelDB, gjort om til 16 bit mono 44,1 kHz wav.
Trykkluft er i seg selv sus, og lages derfor av formet støy."""
import sys, wave, subprocess, os
import numpy as np
INN, UT = sys.argv[1:3]; SR = 44100
def les(n):
    w = wave.open(f'{INN}/{n}.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768; a = a - a.mean()
    i = np.argmax(np.abs(a) > .08 * np.abs(a).max()); return a[max(0, i - 200):] / np.abs(a).max()
def sett(L, lengde, fil, topp):
    ut = np.zeros(int(lengde * SR))
    for n, t, v, fart in L:
        a = les(n); a = np.interp(np.arange(0, len(a) - 1, fart), np.arange(len(a)), a); i = int(t * SR); a = a[:len(ut) - i]; ut[i:i + len(a)] += a * v
    lagre(ut, fil, topp)
def lagre(ut, fil, topp):
    n = int(.25 * SR); ut[-n:] *= np.linspace(1, 0, n) ** 2; ut *= topp / np.abs(ut).max(); t = f'{UT}/{fil}.wav'
    with wave.open(t, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((ut * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-b:a', '96k', f'{UT}/{fil}.mp3'], check=True); os.remove(t)
sett([('clink1_0', 0, .35, .8), ('bing1', .10, .12, .6), ('clink1_0', .22, .30, .65), ('6', .34, .60, .9), ('9', .62, .35, .8)], 2.2, 'stal1', .8)
sett([('10', 0, 1, .92), ('thud3', .01, .45, .6), ('11', .13, .7, .85), ('bong1', .16, .12, .6), ('8', .34, .35, .9), ('clink1_0', .52, .12, .8)], 2.6, 'stal2', .92)
r = np.random.default_rng(7); n = int(.95 * SR); F = np.fft.rfft(r.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); F *= (f / 2600) ** 1.1 / (1 + (f / 4200) ** 3.2) * (f > 250); a = np.fft.irfft(F, n); t = np.arange(n) / SR
lagre(a * (np.minimum(1, t / .006) * np.exp(-t * 5.2) + .5 * np.exp(-((t - .34) / .035) ** 2)), 'luft', .7)
