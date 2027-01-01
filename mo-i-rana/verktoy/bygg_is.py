"""Lager lyd/is1.mp3 (isen slår en sprekk), lyd/is2.mp3 (en del av skulpturen faller av) og lyd/kasse.mp3 (en trekasse settes ned).
Bruk: python3 bygg_is.py <mappe med opptakene> <utmappe> [ffmpeg]. Opptakene er CC0 fra OpenGameArt: «Ice breaking/shattering» av IgnasD og
«75 CC0 breaking / falling / hit sfx» av rubberduck."""
import sys, subprocess
I, UT = sys.argv[1:3]; FF = sys.argv[3] if len(sys.argv) > 3 else 'ffmpeg'
def lag(L, fil, topp, lengde):
    a = sum((['-i', f'{I}/{n}'] for n, *_ in L), []); f = ';'.join(f'[{i}]aformat=channel_layouts=mono,aresample=44100,asetrate={int(44100 * r)},aresample=44100,adelay={int(t * 1000)},volume={v}[a{i}]' for i, (n, t, v, r) in enumerate(L))
    f += ';' + ''.join(f'[a{i}]' for i in range(len(L))) + f'amix=inputs={len(L)}:normalize=0,atrim=0:{lengde},afade=t=out:st={lengde - .25}:d=0.25,alimiter=limit={topp}:level=disabled[u]'
    subprocess.run([FF, '-v', 'error', '-y', *a, '-filter_complex', f, '-map', '[u]', '-b:a', '96k', f'{UT}/{fil}.mp3'], check=True)
lag([('a/IceShatters/LedasLuzta2.ogg', 0, .8, .82), ('a/IceShatters/LedasLuzta.ogg', .03, .35, .7)], 'is1', .8, .75)
lag([('a/IceShatters/LedasLuzta33.ogg', 0, .9, .85), ('a/IceShatters/LedasLuzta5.ogg', .12, .5, .8), ('b/bfh1_glass_falling_02.ogg', .30, .35, .8)], 'is2', .9, 2.0)
lag([('b/bfh1_wood_hit_01.ogg', 0, .9, .8), ('b/bfh1_wood_hit_02.ogg', .07, .5, .7)], 'kasse', .85, .9)
