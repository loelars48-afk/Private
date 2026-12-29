// Berøringsstyring: styrefelt til venstre (trykk på en side, eller dra), pedaler til høyre. Hver finger følges for seg.
const $ = i => document.getElementById(i), kl = (v, a, b) => Math.min(b, Math.max(a, v));
export const trykk = { gass: 0, brems: 0, styr: 0, haand: false, mx: 0, my: 0 }; const fots = () => document.body.classList.contains('fots');
let styrId = null; const ped = new Map();
function vis() { $('ratt').style.transform = fots() ? `translate(${trykk.mx * 42}px,${-trykk.my * 42}px)` : `translateX(${-trykk.styr * Math.max(20, $('styre').offsetWidth / 2 - 44)}px)`; $('pGass').classList.toggle('nede', !!trykk.gass); $('pBrems').classList.toggle('nede', !!trykk.brems); $('pHaand').classList.toggle('nede', trykk.haand); }
export function slipp() { styrId = null; ped.clear(); $('styre').classList.remove('nede', 'v', 'h'); Object.assign(trykk, { gass: 0, brems: 0, styr: 0, haand: false, mx: 0, my: 0 }); vis(); }
function pedaler() { const v = [...ped.values()]; trykk.gass = v.includes('pGass') ? 1 : 0; trykk.brems = v.includes('pBrems') ? 1 : 0; trykk.haand = v.includes('pHaand'); vis(); }
/** Nærmeste pedal under fingeren, slik at tommelen kan gli fra gass til brems uten å løftes. */
function pedal(e) { let b = null; for (const i of ['pGass', 'pBrems', 'pHaand']) { const r = $(i).getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < 46 && (!b || d < b.d)) b = { d, i }; } return b?.i; }
export function koblTil() {
  const s = $('styre'), p = $('pedaler'), fang = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); };
  // avstand fra midten av feltet gir rattutslag: full sving ved pilene, positiv = venstre
  // til fots er feltet en styrespak i alle retninger
  const les = e => { const r = s.getBoundingClientRect(); if (fots()) { let x = (e.clientX - r.left - r.width / 2) / 46, y = -(e.clientY - r.top - r.height / 2) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } trykk.mx = l < .15 ? 0 : x; trykk.my = l < .15 ? 0 : y; trykk.styr = 0; vis(); return; } const q = kl((e.clientX - r.left - r.width / 2) / (r.width * .30), -1, 1), a = Math.abs(q); trykk.styr = a < .12 ? 0 : -Math.sign(q) * Math.pow((a - .12) / .88, 1.2); s.classList.toggle('v', trykk.styr > 0); s.classList.toggle('h', trykk.styr < 0); vis(); };
  s.addEventListener('pointerdown', e => { if (styrId !== null) return; styrId = e.pointerId; fang(s, e); s.classList.add('nede'); les(e); });
  s.addEventListener('pointermove', e => { if (e.pointerId === styrId) les(e); });
  const ut = e => { if (e.pointerId !== styrId) return; styrId = null; trykk.styr = trykk.mx = trykk.my = 0; s.classList.remove('nede', 'v', 'h'); vis(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, ut);
  p.addEventListener('pointerdown', e => { const q = pedal(e); if (!q) return; ped.set(e.pointerId, q); fang(p, e); pedaler(); });
  p.addEventListener('pointermove', e => { if (!ped.has(e.pointerId)) return; const q = pedal(e); ped.set(e.pointerId, q || ped.get(e.pointerId)); pedaler(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(n, e => { if (ped.delete(e.pointerId)) pedaler(); });
  for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (document.body.classList.contains('touch')) e.preventDefault(); });
}
