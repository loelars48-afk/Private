"""Pakker hele spillet i én HTML-fil som kan åpnes med dobbeltklikk, uten nett, konto eller server.
Bruk: python bygg_enkeltfil.py <mappe med spillet> <ut.html>
Filene ligger som base64 i siden (tekst og høydedata er gzip-pakket). fetch og modulene peker til dem i stedet for til nettet."""
import base64, gzip, os, re, sys
rot, ut = sys.argv[1:3]; MIME = {'.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.bin': 'application/octet-stream', '.glb': 'model/gltf-binary'}
filer = sorted(os.path.relpath(os.path.join(d, f), rot).replace(os.sep, '/') for d, _, F in os.walk(rot) for f in F); filer = [f for f in filer if f.split('/')[0] in ('js', 'lib', 'data', 'tex', 'lyd', 'musikk', 'modell') and os.path.splitext(f)[1] in MIME]
def modul(f, s):
    """Modulene får faste navn (mir/sti), siden en side uten server ikke kan slå opp ./fil.js."""
    def til(m): p = m[2]; return m[1] + ('mir/' + os.path.normpath(os.path.join(os.path.dirname(f), p)).replace(os.sep, '/') if p.startswith('.') else p) + m[3]
    return re.sub(r"(\bfrom\s*['\"])([^'\"]+)(['\"])", til, s)
html = open(f'{rot}/index.html', encoding='utf-8').read(); css = open(f'{rot}/stil.css', encoding='utf-8').read(); assert 'url(' not in css; biter = []
for f in filer:
    e = os.path.splitext(f)[1]; d = open(f'{rot}/{f}', 'rb').read()
    if e == '.js': d = modul(f, d.decode('utf-8')).encode('utf-8')
    z = gzip.compress(d, 9, mtime=0) if e in ('.js', '.json', '.bin', '.glb') else d; g = len(z) < len(d) * .97; biter.append(f'<script type="x/{"g" if g else "r"}" data-f="{f}" data-m="{MIME[e]}">{base64.b64encode(z if g else d).decode()}</script>')
def bytt(a, b):
    global html; assert html.count(a) == 1, a; html = html.replace(a, b)
bytt('<link rel="stylesheet" href="stil.css">', '<style>' + css + '</style>'); html = re.sub(r'<script type="importmap">.*?</script>\n?', '', html); html = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', html)
START = r"""<script>
(async () => {
  const F = new Map(), rens = p => { p = String(p).split(/[?#]/)[0]; const m = /(?:^|\/)((?:js|lib|data|tex|lyd|musikk|modell)\/.+)$/.exec(decodeURIComponent(p)); return m && m[1]; };
  for (const e of document.querySelectorAll('script[data-f]')) { F.set(e.dataset.f, { t: e.textContent, m: e.dataset.m, g: e.type === 'x/g' }); e.remove(); }
  const pakkUt = async q => { const s = atob(q.t), d = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) d[i] = s.charCodeAt(i); return q.g ? new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : d; };
  const nett = window.fetch.bind(window); window.fetch = async (u, o) => { const q = F.get(rens(u && u.url || u)); return q ? new Response(await pakkUt(q), { headers: { 'content-type': q.m } }) : nett(u, o); };
  const kart = {}; for (const [f, q] of F) if (f.endsWith('.js')) kart['mir/' + f] = URL.createObjectURL(new Blob([await pakkUt(q)], { type: 'text/javascript' }));
  kart.three = kart['mir/lib/three.module.js']; kart['three/addons/loaders/GLTFLoader.js'] = kart['mir/lib/addons/loaders/GLTFLoader.js'];
  const lag = (type, t) => { const s = document.createElement('script'); s.type = type; s.textContent = t; document.body.append(s); }; lag('importmap', JSON.stringify({ imports: kart })); lag('module', "import 'mir/js/hoved.js';");
})().catch(e => { document.getElementById('under').textContent = 'Nettleseren er for gammel til å kjøre spillet. Prøv nyeste Chrome eller Edge. (' + e.message + ')'; });
</script>"""
bytt('<script type="module" src="js/hoved.js"></script>', '\n'.join(biter) + '\n' + START); open(ut, 'w', encoding='utf-8').write(html); print(len(filer), 'filer,', round(os.path.getsize(ut) / 1e6, 1), 'MB')
