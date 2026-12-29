// Lager modell/ferrari.glb av «Ferrari 458» (vicent091036), slik modellen ligger i three.js-eksemplene.
// Trenger: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions draco3dgltf
// Bruk: 1) node ferrari.mjs <three.js>/examples/models/gltf/ferrari.glb raa.glb   (pakker ut)
//       2) node ferrari_synlig.js raa.glb synlig.json                               (finner synlige trekanter)
//       3) node ferrari.mjs raa.glb ../modell/ferrari.glb synlig.json               (spillversjonen)
import fs from 'fs';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { weldPrimitive, quantize, prune, dedup } from '@gltf-transform/functions'; import draco from 'draco3dgltf'; 
const [, , inn, ut, syn] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() }), d = await io.read(inn), R = d.getRoot(); for (const e of R.listExtensionsUsed()) e.dispose(); if (!syn) { await io.write(ut, d); process.exit(); }
// materiale etter del, siden kilden bruker samme materiale på ulike flater
const MAT = { trim: 'Pynt', lights_red: 'Bakglass', plastic_gray: 'Plast', metal: 'Eksos', lights: 'Lykt', leds: 'Dagslys', leather: 'Skinn', interior_light: 'Svart', grills: 'Svart', glass: 'Glass', chrome: 'Krom', carpet: 'Teppe', carbon_fibre_trim: 'Karbon', 'carbon fibre': 'Karbon', brakes: 'Bremselys', interior_dark: 'Svart', body: 'Lakk', blue: 'Svart', wipers: 'Svart', yellow_trim: 'Gul', wheel: 'Felg', rim_fl: 'Felg', rim_fr: 'Felg', rim_rl: 'Felg', rim_rr: 'Felg', tire: 'Dekk', centre: 'Gul', brake: 'Skive', nuts: 'Svart', steering_carbon: 'Karbon', steering_centre: 'Gul', steering_column: 'Plast', steering_leather: 'Skinn', steering_metal: 'Krom', steering_red_lights: 'Pynt', steering_trim: 'Pynt' };
const SYN = JSON.parse(fs.readFileSync(syn, 'utf8'));
let nr_ = 0; const mat = n => R.listMaterials().find(m => m.getName() === n) || d.createMaterial(n).setBaseColorFactor([(nr_ = nr_ + .031) % 1, .5, .5, 1]); let for_ = 0, etter = 0;
for (const [nr, n] of R.listNodes().entries()) { const m = n.getMesh(); if (!m) continue; const navn = n.getName(); if (!MAT[navn]) throw new Error('Ukjent del: ' + navn); for (const p of m.listPrimitives()) {
  p.setAttribute('TEXCOORD_0', null); p.setMaterial(mat(MAT[navn])); for_ += p.getIndices().getCount() / 3; if (SYN[nr]) { const I = p.getIndices().getArray(), a = []; for (const t of SYN[nr]) a.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); p.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(a)).setBuffer(R.listBuffers()[0])); } weldPrimitive(p); etter += p.getIndices().getCount() / 3;
  if (navn === 'leds') { // dagslysene i lyktene for seg, sideblinkene for seg (lokal x = lengderetning, lyktene ligger lengst fram)
    const P = p.getAttribute('POSITION'), I = p.getIndices().getArray(), a = [], b = [], v = []; for (let i = 0; i < I.length; i += 3) (P.getElement(I[i], v)[0] < 0 ? a : b).push(I[i], I[i + 1], I[i + 2]); const buf = R.listBuffers()[0], lag = l => d.createAccessor().setType('SCALAR').setArray(new Uint32Array(l)).setBuffer(buf); const q = p.clone(); p.setIndices(lag(a)); q.setIndices(lag(b)).setMaterial(mat('Blink')); m.addPrimitive(q); break; } } }
R.getAsset().copyright = '«Ferrari 458» av vicent091036 (sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), via three.js. Forenklet og med nye materialer.';
await d.transform(dedup({ propertyTypes: ['Accessor'] }), prune(), quantize({ quantizePosition: 14, quantizeNormal: 12, quantizationVolume: 'mesh' })); await io.write(ut, d); console.log('trekanter', for_, '->', Math.round(etter));
