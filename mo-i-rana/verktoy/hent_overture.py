"""Henter bygg, veier, steder og vann fra Overture Maps (åpne data på S3) for Mo i Rana sentrum, pluss byggpunkter i omegnen til fjerne lys.
Bruk: python hent_overture.py <rådata-mappe> [utgave]   Krever pyarrow og numpy. Bruker HTTPS_PROXY og SSL_CERT_FILE hvis de er satt."""
import os, pickle, sys, urllib.parse, numpy as np, pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs
UT = sys.argv[1]; UTG = sys.argv[2] if len(sys.argv) > 2 else '2026-12-16.0'; kw = dict(anonymous=True, region='us-west-2')
if os.environ.get('HTTPS_PROXY'): p = urllib.parse.urlparse(os.environ['HTTPS_PROXY']); kw['proxy_options'] = {'scheme': p.scheme, 'host': p.hostname, 'port': p.port}
if os.environ.get('SSL_CERT_FILE'): kw['tls_ca_file_path'] = os.environ['SSL_CERT_FILE']
s3 = fs.S3FileSystem(**kw); f = lambda k: pc.field('bbox', k); ramme = lambda v, s, o, n: (f('xmin') < o) & (f('xmax') > v) & (f('ymin') < n) & (f('ymax') > s)
apne = lambda tema, typ: ds.dataset(f'overturemaps-us-west-2/release/{UTG}/theme={tema}/type={typ}/', filesystem=s3, format='parquet')
for typ, tema in {'building': 'buildings', 'segment': 'transportation', 'place': 'places', 'water': 'base', 'infrastructure': 'base'}.items():
    r = apne(tema, typ).to_table(filter=ramme(14.115, 66.303, 14.170, 66.322)).to_pylist(); pickle.dump(r, open(f'{UT}/{typ}.pkl', 'wb')); print(typ, len(r), flush=True)
t = apne('buildings', 'building').to_table(columns={'x': f('xmin'), 'y': f('ymin')}, filter=ramme(13.90, 66.22, 14.40, 66.40)); np.save(f'{UT}/vidbygg.npy', np.stack([t['x'].to_numpy(), t['y'].to_numpy()], 1)); print('fjerne bygg', len(t))
