"""Pakker hele spillet i én HTML-fil som kan åpnes med dobbeltklikk, uten nett, konto eller server.
Bruk: python bygg_enkeltfil.py <mappe med spillet> <ut.html> [sti til esbuild]
Filene ligger som base64 i siden (tekst og høydedata er gzip-pakket), og fetch henter dem derfra i stedet for fra nettet.
All kode slås sammen til ett vanlig skript med esbuild (npm i esbuild), siden mange forhåndsvisninger nekter å starte moduler og blob-skript."""
import base64, gzip, os, re, subprocess, sys
rot, ut = sys.argv[1:3]; ESB = sys.argv[3] if len(sys.argv) > 3 else 'esbuild'; MIME = {'.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary'}
filer = sorted(os.path.relpath(os.path.join(d, f), rot).replace(os.sep, '/') for d, _, F in os.walk(rot) for f in F); filer = [f for f in filer if f.split('/')[0] in ('data', 'tex', 'lyd', 'musikk', 'modell') and os.path.splitext(f)[1] in MIME]
L = os.path.abspath(f'{rot}/lib'); kode = subprocess.run([ESB, f'{rot}/js/hoved.js', '--bundle', '--format=iife', '--minify', '--charset=utf8', '--legal-comments=eof', f'--alias:three/addons={L}/addons', f'--alias:three={L}/three.module.js'], check=True, capture_output=True).stdout.decode('utf-8'); kode = re.sub(r'</(script)', r'<\\/\1', kode, flags=re.I).replace('<!--', '<\\!--')
html = open(f'{rot}/index.html', encoding='utf-8').read(); css = open(f'{rot}/stil.css', encoding='utf-8').read(); assert 'url(' not in css; biter = []
for f in filer:
    e = os.path.splitext(f)[1]; d = open(f'{rot}/{f}', 'rb').read()
    z = gzip.compress(d, 9, mtime=0) if e in ('.json', '.bin', '.glb') else d; g = len(z) < len(d) * .97; biter.append(f'<script type="x/{"g" if g else "r"}" data-f="{f}" data-m="{MIME[e]}">{base64.b64encode(z if g else d).decode()}</script>')
def bytt(a, b):
    global html; assert html.count(a) == 1, a; html = html.replace(a, b)
bytt('<link rel="stylesheet" href="stil.css">', '<style>' + css + '</style>'); html = re.sub(r'<script type="importmap">.*?</script>\n?', '', html); html = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', html)
START = r"""<script>
window.enkeltfil = true;
{ const F = new Map(), rens = p => { p = String(p).split(/[?#]/)[0]; const m = /(?:^|\/)((?:data|tex|lyd|musikk|modell)\/.+)$/.exec(decodeURIComponent(p)); return m && F.has(m[1]) ? m[1] : null; };
  for (const e of document.querySelectorAll('script[data-f]')) { F.set(e.dataset.f, { t: e.textContent, m: e.dataset.m, g: e.type === 'x/g' }); e.remove(); }
  const pakkUt = async q => { const s = atob(q.t), d = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i); return q.g ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : d; };
  const nett = window.fetch.bind(window), R0 = window.Request; window.fetch = async (u, o) => { const f = rens(u && u.url || u); return f ? new Response(await pakkUt(F.get(f)), { headers: { 'content-type': F.get(f).m } }) : nett(u, o); };
  window.Request = class extends R0 { constructor(u, o) { const f = typeof u === 'string' && rens(u); super(f ? 'https://spill.invalid/' + f : u, o); } }; }
</script>"""
bytt('<script type="module" src="js/hoved.js"></script>', '<script>' + kode + '</script>'); i = html.index('<script>\n// Kommer ikke'); html = html[:i] + '\n'.join(biter) + '\n' + START + '\n' + html[i:]; html = re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n?', '', html); open(ut, 'w', encoding='utf-8').write(html); print(len(filer), 'filer,', round(os.path.getsize(ut) / 1e6, 1), 'MB')
