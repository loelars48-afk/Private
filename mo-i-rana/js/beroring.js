// Berøringsstyring: styrefelt til venstre, pedaler til høyre. Hver finger følges for seg, så du kan gi gass og styre samtidig.
const $ = i => document.getElementById(i), kl = (v, a, b) => Math.min(b, Math.max(a, v));
export const trykk = { gass: 0, brems: 0, styr: 0, haand: false };
const UTSLAG = 62;                                                              // piksler fra midten til fullt rattutslag
let styrId = null, x0 = 0; const ped = new Map();
function vis() { $('ratt').style.transform = `translateX(${-trykk.styr * UTSLAG}px)`; $('pGass').classList.toggle('nede', !!trykk.gass); $('pBrems').classList.toggle('nede', !!trykk.brems); $('pHaand').classList.toggle('nede', trykk.haand); }
export function slipp() { styrId = null; ped.clear(); Object.assign(trykk, { gass: 0, brems: 0, styr: 0, haand: false }); vis(); }
function pedaler() { const v = [...ped.values()]; trykk.gass = v.includes('pGass') ? 1 : 0; trykk.brems = v.includes('pBrems') ? 1 : 0; trykk.haand = v.includes('pHaand'); vis(); }
/** Nærmeste pedal under fingeren, slik at tommelen kan gli fra gass til brems uten å løftes. */
function pedal(e) { let b = null; for (const i of ['pGass', 'pBrems', 'pHaand']) { const r = $(i).getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d < 46 && (!b || d < b.d)) b = { d, i }; } return b?.i; }
export function koblTil() {
  const s = $('styre'), p = $('pedaler'), fang = (el, e) => { try { el.setPointerCapture(e.pointerId); } catch { } e.preventDefault(); };
  s.addEventListener('pointerdown', e => { if (styrId !== null) return; styrId = e.pointerId; x0 = e.clientX; fang(s, e); s.classList.add('nede'); });
  s.addEventListener('pointermove', e => { if (e.pointerId !== styrId) return; let d = e.clientX - x0; if (Math.abs(d) > UTSLAG) { x0 = e.clientX - Math.sign(d) * UTSLAG; d = Math.sign(d) * UTSLAG; } const q = d / UTSLAG, a = Math.abs(q); trykk.styr = a < .06 ? 0 : -Math.sign(q) * Math.pow((a - .06) / .94, 1.35); vis(); });   // positiv = venstre
  const ut = e => { if (e.pointerId !== styrId) return; styrId = null; trykk.styr = 0; s.classList.remove('nede'); vis(); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) s.addEventListener(n, ut);
  p.addEventListener('pointerdown', e => { const q = pedal(e); if (!q) return; ped.set(e.pointerId, q); fang(p, e); pedaler(); });
  p.addEventListener('pointermove', e => { if (!ped.has(e.pointerId)) return; const q = pedal(e); ped.set(e.pointerId, q || ped.get(e.pointerId)); pedaler(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) p.addEventListener(n, e => { if (ped.delete(e.pointerId)) pedaler(); });
  for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (document.body.classList.contains('touch')) e.preventDefault(); });
}
