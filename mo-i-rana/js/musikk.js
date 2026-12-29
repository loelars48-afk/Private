// Musikk laget for spillet. Tre låter spilles av note for note, så lagene kan følge kjøringen: rolig når bilen står, trommer og bass når den går fort.
const hz = m => 440 * 2 ** ((m - 69) / 12), ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Melodi: takter skilt med |, noter som steg:lengde:tone (steg og lengde i sekstendeler, tone som MIDI-nummer). */
const mel = s => s.split('|').map(t => t.trim().split(/\s+/).filter(Boolean).map(n => n.split(':').map(Number)));
/** Akkorder: bass/tone,tone,tone – én per takt. */
const akk = s => s.trim().split(/\s+/).map(q => { const [b, t] = q.split('/'); return { b: +b, t: t.split(',').map(Number) }; });
// miks: styrken på flate, arpeggio, bass, trommer, hi-hat og melodi
// form: én bokstav per åtte takter. a = akkorder A uten melodi, A = med melodi, B = akkorder B med melodi, p = pause uten trommer
export const LAATER = {
  'Nattkjøring': {
    bpm: 100, miks: [2, 1.4, .5, 1, 2.8, 2.9], form: 'aAaBAp', ekko: 3, A: akk('33/57,60,64,67 33/57,60,64,69 29/53,60,65,69 29/53,57,60,67 36/55,60,64,67 28/55,60,64,72 31/55,59,62,67 28/52,59,62,67'), B: akk('29/53,60,65,69 31/55,59,62,67 33/57,60,64,69 36/55,60,64,67 29/53,60,65,69 31/55,59,62,67 28/52,59,62,67 33/57,60,64,69'),
    mA: mel('0:6:76 6:2:74 8:4:72 12:4:71|0:6:69 6:2:72 8:8:76|0:6:77 6:2:76 8:4:72 12:4:74|0:11:72 12:4:69|0:6:79 6:2:76 8:4:74 12:4:76|0:8:76 8:4:72 12:4:74|0:6:74 6:2:71 8:4:67 12:4:71|0:10:71 12:4:74'),
    mB: mel('0:4:69 4:4:72 8:8:77|0:11:74 12:4:76|0:6:76 6:2:74 8:8:72|0:8:76 8:8:79|0:8:81 8:4:79 12:4:77|0:8:79 8:8:74|0:6:76 6:2:79 8:8:71|0:14:69')
  },
  'Stille snø': {
    bpm: 66, miks: [2, 2, .5, .9, 3, 2.6], form: 'aAaBp', ekko: 3, A: akk('38/57,64,66,69 38/57,62,66,69 35/54,62,64,69 35/54,62,66,69 31/55,59,62,66 31/55,59,62,69 33/57,59,64,69 33/57,61,64,69'), B: akk('40/55,59,62,64 40/55,59,64,67 42/57,61,64,69 42/57,61,64,66 31/55,59,62,66 31/55,59,62,69 33/57,62,64,69 33/57,61,64,69'),
    mA: mel('0:8:78 8:8:81|0:14:76|0:8:74 8:8:78|0:12:76 12:4:74|0:8:71 8:8:74|0:14:78|0:8:76 8:8:71|0:14:73'), mB: mel('0:8:79 8:8:78|0:14:76|0:8:73 8:8:76|0:14:81|0:8:83 8:8:81|0:8:78 8:8:74|0:14:76|0:8:73 8:8:69')
  },
  'Byliv': {
    bpm: 82, miks: [1.9, 2.4, .5, 1.1, 3, 1.75], form: 'aAaBAp', ekko: 3, sving: .17, A: akk('38/60,64,65,69 31/59,64,65,69 36/59,62,64,67 33/58,61,64,67 38/60,64,65,69 31/59,64,65,69 36/59,62,64,67 33/58,61,64,67'), B: akk('29/57,60,64,67 28/55,59,62,67 38/60,62,65,69 31/59,64,65,69 29/57,60,64,67 28/55,59,62,67 38/60,64,65,69 36/59,62,64,67'),
    mA: mel('2:2:69 4:2:72 6:5:76 12:3:74|0:5:71 8:3:74 12:3:76|0:3:76 4:2:74 6:2:71 8:7:67|4:3:73 8:3:76 12:3:79|2:2:77 4:2:76 6:5:72 12:3:69|0:5:71 8:3:69 12:3:65|0:10:67 12:3:71|4:3:70 8:3:73 12:3:76'), mB: mel('0:5:81 6:2:79 8:7:76|0:5:74 6:2:76 8:7:71|0:3:77 4:3:76 8:3:74 12:3:72|0:11:71|0:5:72 6:2:76 8:7:79|0:5:74 6:2:71 8:7:67|0:3:69 4:3:72 8:3:74 12:3:76|0:12:74')
  }
};
export const STYRKE = { Lav: .24, Middels: .45, 'Høy': .8 };
export class Musikk {
  /** ut er noden musikken skal spilles inn i, stoy en buffer med støy. */
  constructor(c, ut, stoy, liten) {
    this.c = c; this.stoy = stoy; this.kilder = []; this.navn = null; this.neste = 0; this.blank = 0; this.I = 0; this.vol = .8; const G = (v, til) => { const g = c.createGain(); g.gain.value = v; if (til) g.connect(til); return g; }, F = (type, f, q = .7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
    this.hoved = G(0, ut); this.demper = F('lowpass', 16000, .4); this.bunn = F('highpass', 35, .5); this.sum = G(1, this.demper); this.demper.connect(this.bunn).connect(this.hoved);
    const n = Math.floor(c.sampleRate * (liten ? 1.7 : 2.6)), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let p = 0; for (let i = 0; i < n; i++) { const x = i / n, a = .75 - .62 * x; p += (Math.random() * 2 - 1 - p) * a; d[i] = p * Math.exp(-5.2 * x) * Math.min(1, i / (c.sampleRate * .012)); } }
    const rom = c.createConvolver(); rom.buffer = b; rom.connect(G(.9, this.sum)); this.rom = G(1, rom);
    // ekko som hopper mellom høyre og venstre
    this.dL = c.createDelay(2); this.dR = c.createDelay(2); const inn = this.ekko = G(1), mork = F('lowpass', 2600), pL = this.pan(-.7), pR = this.pan(.7), til = G(.42); inn.connect(mork).connect(this.dL); this.dL.connect(this.dR); this.dR.connect(til).connect(mork); this.dL.connect(pL).connect(this.sum); this.dR.connect(pR).connect(this.sum);
    this.pump = G(1, this.sum); this.L = {}; for (const [k, rm, ek, mot] of [['flate', .55, 0, this.pump], ['arp', .22, .34, this.pump], ['bass', 0, 0, this.sum], ['trom', .10, 0, this.sum], ['hihat', .05, 0, this.sum], ['mel', .42, .30, this.sum]]) { const g = this.L[k] = G(0, mot); if (rm) g.connect(G(rm, this.rom)); if (ek) g.connect(G(ek, inn)); }
  }
  pan(x) { const p = this.c.createStereoPanner?.(); if (!p) return this.c.createGain(); p.pan.value = x; return p; }
  /** Bytter låt. null slår musikken av. */
  velg(navn) { const c = this.c, t = c.currentTime; if (navn === this.navn) return; this.navn = navn; this.laat = LAATER[navn] || null; this.n = 0; this.neste = t + .35; this.hoved.gain.cancelScheduledValues(t); this.hoved.gain.setTargetAtTime(0, t, .08); this.blank = t + .3; for (const o of this.kilder) try { o.stop(t + .28); } catch { } this.kilder = []; if (this.laat) for (const d of [this.dL, this.dR]) d.delayTime.setValueAtTime(60 / this.laat.bpm / 4 * this.laat.ekko, t + .3); }
  /** Kalles hvert bilde. fart i m/s, naer 1 i bilen og mindre jo lenger unna den, inne på Pizzabakeren, meny åpen, stille slår av helt. */
  oppdater(dt, { fart = 0, skrens = 0, naer = 1, inne = false, meny = false, stille = false } = {}) {
    const c = this.c, t = c.currentTime, s = (p, x, k) => p.setTargetAtTime(x, t, k), la = this.laat; if (t < this.blank) return; const mal = Math.min(1, Math.abs(fart) / 17 + (skrens ? .35 : 0)); this.I += (mal - this.I) * Math.min(1, dt * (mal > this.I ? .9 : .35)); const I = this.I;
    s(this.hoved.gain, !la || stille ? 0 : this.vol * (meny ? .75 : inne ? .5 : .45 + .55 * naer), .12); s(this.demper.frequency, meny ? 16000 : inne ? 2600 : 1500 + 14500 * naer * naer, .15);
    if (!la || stille) { this.neste = Math.max(this.neste, t + .1); return; }
    const p = this.del === 'p', V = this.L, [mf, ma, mb, mt, mh, mm] = la.miks; s(V.flate.gain, mf * (1 - .3 * I), .6); s(V.arp.gain, ma * (.45 + .55 * I), .6); s(V.bass.gain, mb * (.35 + .65 * ss(.05, .35, I)), .5); s(V.trom.gain, mt * (p ? 0 : ss(.10, .38, I)), .35); s(V.hihat.gain, mh * (p ? .4 : 1) * ss(.22, .6, I), .4); s(V.mel.gain, mm * (.75 + .25 * I), .5);
    const d = 60 / la.bpm / 4; if (this.neste < t) { const k = Math.ceil((t + .03 - this.neste) / d); this.n += k; this.neste += k * d; }
    while (this.neste < t + 1) {   // ett sekund på forhånd, så musikken går jevnt selv om bildet hakker
      this.steg(la, this.n++, this.neste, d); this.neste += d; }
  }
  steg(la, n, t0, d) {
    if (n % 8 === 0) { const t = this.c.currentTime; this.kilder = this.kilder.filter(o => o.slutt > t); }
    const st = n % 16, takt = Math.floor(n / 16), blokk = Math.floor(takt / 8), i = takt % 8, del = this.del = la.form[blokk % la.form.length], b = del === 'B', A = (b ? la.B : la.A)[i], neste = (b ? la.B : la.A)[(i + 1) % 8], t = t0 + (st % 2 ? (la.sving || 0) * d : 0), m = del === 'A' ? la.mA : b ? la.mB : null, v = Math.random;
    this[this.navn === 'Byliv' ? 'byliv' : this.navn === 'Stille snø' ? 'sno' : 'natt'](st, i, A, neste, t, d, blokk, del);
    if (m) for (const [s, l, tone] of m[i]) if (s === st) this.melodi(t, l * d, tone);
  }
  natt(st, i, A, N, t, d, blokk, del) {
    if (!st) this.flate(t, d * 16, A.t, 900 + 700 * this.I, .5);
    const T = [...A.t.map(x => x + 12), A.t[0] + 24], M = blokk % 2 ? [0, 2, 3, 1, 4, 3, 2, 3, 0, 2, 3, 1, 4, 2, 3, 2] : [0, 1, 2, 3, 4, 3, 2, 1, 0, 2, 1, 3, 2, 4, 3, 1]; this.klimp(t, T[M[st]], [1, .5, .6, .9, .5, .6, .9, .5][st % 8], 1400 + 2600 * this.I, st % 2 ? .45 : -.45);
    const B = [0, , 0, , 12, , 0, , 0, , 0, , 12, , 7, ,][st]; if (B !== undefined) this.bass(t, d * 1.7, A.b + (B === 7 ? (N.b === A.b ? 7 : 0) : B), st % 4 ? .8 : 1);
    if (st === 0 || st === 8 || st === 6 && i % 2 || st === 14 && i === 3) this.stor(t, 1); if (st === 4 || st === 12) this.skarp(t, 1); if (i === 7 && st > 12) this.skarp(t, .3 + (st - 13) * .18);
    if (st % 2 === 0) this.hatt(t, st % 4 ? 1 : .55, i % 4 === 3 && st === 14); else if (this.I > .6) this.hatt(t, .3);
  }
  sno(st, i, A, N, t, d, blokk, del) {
    if (!st) { this.flate(t, d * 16, A.t, 620 + 500 * this.I, 1.6); this.bass(t, d * 14, A.b + 12, .8, 1); }
    // klokker: et lite motiv som gjentas og varieres
    if (!st && i % 4 === 0) this.motiv = Array.from({ length: 16 }, (_, k) => Math.random() < (k % 4 ? .20 : .42) ? Math.random() * 4 | 0 : -1);
    const k = this.motiv?.[st]; if (k >= 0 && st % 2 === 0) this.klokke(t, A.t[k] + (Math.random() < .3 ? 24 : 12), .5 + Math.random() * .4, Math.random() * 1.4 - .7);
    if (st % 2 === 0 && this.I > .12) this.klimp(t, A.t[[0, 2, 1, 3, 2, 1, 3, 2][st / 2]] + 12, .7 * ss(.12, .4, this.I), 1500, st % 4 ? .4 : -.4);
    if (st === 0 || st === 10) this.stor(t, .55); if (st === 8) this.hatt(t, .6, true); else if (st % 4 === 2) this.hatt(t, .5);
  }
  byliv(st, i, A, N, t, d, blokk, del) {
    const h = () => t + Math.random() * .012; if (st === 0) this.piano(h(), d * 5.5, A.t, .9); if (st === 7) this.piano(h(), d * 2, A.t, .5); if (st === 10) this.piano(h(), d * 5, A.t, .7);
    const fram = N.b + (N.b > A.b ? -1 : 1) , B = { 0: [A.b, 5], 6: [A.b + 7, 1.6], 8: [A.b + (i % 2 ? 12 : 0), 4], 14: [fram, 1.7] }[st]; if (B) this.bass(h(), d * B[1], B[0], .95, 1);
    if (st === 0 || st === 7 || st === 10 && i % 2 === 0) this.stor(h(), .8); if (st === 4 || st === 12) this.skarp(h(), .6, 1); if (st === 15 && i % 4 === 3) this.skarp(h(), .22, 1); if (st % 2 === 0) this.hatt(h(), st % 4 ? .8 : .5, st === 14 && i % 4 === 1); else if (Math.random() < .3) this.hatt(h(), .25);
    if (st % 4 === 1) this.klimp(t, A.t[(st + i) % 4] + 12, .35, 1200, .5);
  }
  // --- stemmer ---
  osc(type, f, t, slutt, til, stem = 0) { const o = this.c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = stem; o.connect(til); o.start(t); o.stop(slutt); o.slutt = slutt; this.kilder.push(o); return o; }
  g(v, til) { const g = this.c.createGain(); g.gain.value = v; if (til) g.connect(til); return g; }
  fil(type, f, q, til) { const x = this.c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.connect(til); return x; }
  stoyT(t, l, til) { const b = this.c.createBufferSource(); b.buffer = this.stoy; b.connect(til); b.start(t, Math.random()); b.stop(t + l); b.slutt = t + l; this.kilder.push(b); }
  flate(t, l, T, lys, inn) { const e = this.g(0, this.L.flate), slutt = t + l + 1.4; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.05, t + inn); e.gain.setValueAtTime(.05, t + l); e.gain.setTargetAtTime(0, t + l, .35); for (const s of [-1, 1]) { const p = this.pan(s * .6); p.connect(e); const f = this.fil('lowpass', lys * .7, .8, p); f.frequency.setValueAtTime(lys * .7, t); f.frequency.linearRampToValueAtTime(lys * 1.25, t + l * .5); f.frequency.linearRampToValueAtTime(lys * .7, t + l + .5); for (const m of T) this.osc('sawtooth', hz(m), t, slutt, f, s * 7 + (m % 3) - 1); } }
  klimp(t, m, v, lys, side) { const p = this.pan(side), e = this.g(0, p), f = this.fil('lowpass', lys, 2.5, e); p.connect(this.L.arp); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.095 * v, t + .004); e.gain.exponentialRampToValueAtTime(.0008, t + .34); f.frequency.setValueAtTime(lys * (.6 + .6 * v), t); f.frequency.exponentialRampToValueAtTime(420, t + .22); this.osc('sawtooth', hz(m), t, t + .36, f, -4); this.osc('square', hz(m), t, t + .36, f, 5); }
  bass(t, l, m, v, rund) { const e = this.g(0, this.L.bass), f = this.fil('lowpass', 300, rund ? .8 : 3, e), top = rund ? 520 : 1100; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.20 * v, t + .008); e.gain.setTargetAtTime(.13 * v, t + .02, .12); e.gain.setTargetAtTime(0, t + l, .035); f.frequency.setValueAtTime(top, t); f.frequency.setTargetAtTime(rund ? 340 : 330, t, .09); const s = t + l + .25; this.osc(rund ? 'triangle' : 'sawtooth', hz(m), t, s, f); this.osc('triangle', hz(m + 12), t, s, this.g(.45, f)); this.osc('sine', hz(m), t, s, this.g(.8, e)); }
  melodi(t, l, m) {
    const e = this.g(0, this.L.mel), n = this.navn; if (n === 'Stille snø') { for (const [k, a, d] of [[1, 1, 2.6], [2, .32, 1.5], [3, .10, .8], [4.02, .05, .4]]) { const q = this.g(0, e); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.11 * a, t + .012); q.gain.exponentialRampToValueAtTime(.0004, t + d); this.osc('sine', hz(m) * k, t, t + d + .05, q); } e.gain.value = 1; return; }
    const s = t + l + .5, by = n === 'Byliv', f = this.fil('lowpass', by ? 1700 : 1500, .9, e), vib = this.c.createOscillator(), dy = this.g(0); vib.frequency.value = 5.1; vib.connect(dy); dy.gain.setValueAtTime(0, t + .18); dy.gain.linearRampToValueAtTime(by ? 9 : 11, t + .5); vib.start(t); vib.stop(s); vib.slutt = s; this.kilder.push(vib);
    const v = by ? .085 : .062; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .025); e.gain.setTargetAtTime(v * .7, t + .03, .25); e.gain.setTargetAtTime(0, t + l * .94, .07); f.frequency.setValueAtTime(by ? 900 : 1100, t); f.frequency.linearRampToValueAtTime(by ? 1900 : 2700, t + .09); for (const [ty, st, k] of by ? [['triangle', 0, 1], ['square', 3, .22]] : [['sawtooth', -8, .6], ['sawtooth', 8, .6], ['square', 0, .3]]) dy.connect(this.osc(ty, hz(m), t, s, this.g(k, f), st).detune);
  }
  klokke(t, m, v, side) { const p = this.pan(side); p.connect(this.L.arp); for (const [k, a, d] of [[1, 1, 1.8], [2.76, .30, .7], [5.4, .10, .25]]) { const q = this.g(0, p); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(.055 * a * v, t + .006); q.gain.exponentialRampToValueAtTime(.0003, t + d); this.osc('sine', hz(m) * k, t, t + d + .05, q); } }
  /** Elektrisk piano: to sinustoner der den ene farger den andre. */
  piano(t, l, T, v) { const e = this.g(0, this.L.flate); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.105 * v, t + .006); e.gain.setTargetAtTime(.045 * v, t + .01, .45); e.gain.setTargetAtTime(0, t + l, .09); const s = t + l + .6; T.forEach((m, i) => { const p = this.pan((i - 1.5) * .35); p.connect(e); const o = this.osc('sine', hz(m), t, s, p, i * 2 - 3), k = this.g(0, o.frequency); k.gain.setValueAtTime(hz(m) * 1.5 * v, t); k.gain.exponentialRampToValueAtTime(hz(m) * .22, t + .5); this.osc('sine', hz(m), t, s, k); const h = this.g(0, p); h.gain.setValueAtTime(.09 * v, t); h.gain.exponentialRampToValueAtTime(.0005, t + .22); this.osc('sine', hz(m) * 7, t, t + .25, h); }); }
  stor(t, v) { const e = this.g(0, this.L.trom), o = this.osc('sine', 120, t, t + .4, e); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(48, t + .09); e.gain.setValueAtTime(.62 * v, t); e.gain.exponentialRampToValueAtTime(.001, t + .34); const k = this.g(0, this.L.trom); k.gain.setValueAtTime(.16 * v, t); k.gain.exponentialRampToValueAtTime(.001, t + .02); this.stoyT(t, .03, this.fil('bandpass', 2600, .8, k)); const p = this.pump.gain, y = 1 - .38 * v * Math.min(1, this.L.trom.gain.value / this.laat.miks[3]); p.setTargetAtTime(y, t, .008); p.setTargetAtTime(1, t + .07, .11); }
  skarp(t, v, myk) { const e = this.g(0, this.L.trom); e.gain.setValueAtTime((myk ? .30 : .36) * v, t); e.gain.exponentialRampToValueAtTime(.001, t + (myk ? .15 : .24)); this.stoyT(t, .26, this.fil('bandpass', myk ? 1500 : 1900, .55, e)); if (!myk) e.connect(this.g(.7, this.rom)); const k = this.g(0, this.L.trom), o = this.osc('triangle', 210, t, t + .14, k); o.frequency.exponentialRampToValueAtTime(150, t + .08); k.gain.setValueAtTime(.24 * v, t); k.gain.exponentialRampToValueAtTime(.001, t + .12); }
  hatt(t, v, aapen) { const l = aapen ? .26 : .055, e = this.g(0, this.L.hihat); e.gain.setValueAtTime(.16 * v, t); e.gain.exponentialRampToValueAtTime(.0008, t + l); this.stoyT(t, l + .02, this.fil('highpass', 7200, .8, e)); }
}
