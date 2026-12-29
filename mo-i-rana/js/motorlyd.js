// Motorlyd fra et ekte opptak av en Ferrari 458 Italia (lyd/motor.mp3, laget av verktoy/bygg_motor.py; kilden står i LES-MEG.md).
// Sløyfene er korte biter av opptaket ved faste turtall: med gass (P), uten gass (S) og tomgang (T). Her blandes nabosløyfene, og farten justeres så turtallet treffer.
const kl = (v, a, b) => Math.min(b, Math.max(a, v));
let raa = null; /** Henter fila mens spillet laster, så motoren er klar når spilleren trykker start. */
export const hentMotor = () => raa ||= Promise.all([fetch('lyd/motor.mp3').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), fetch('data/motor.json').then(r => r.json())]);
export class Motorlyd {
  /** ut: der motoren skal inn i miksen, andre: der lyden av andre biler skal inn. */
  constructor(c, ut, andre) {
    this.c = c; this.klar = false; this.feil = ''; this.last = 0; this.smellT = 0; this.inn = 0; this.G = c.createGain(); this.G.gain.value = 0; this.F = c.createBiquadFilter(); this.F.type = 'lowpass'; this.F.Q.value = .4; this.F.frequency.value = 3000; this.B = c.createBiquadFilter(); this.B.type = 'highpass'; this.B.frequency.value = 40;
    this.F.connect(this.B).connect(this.G).connect(ut); this.ut = ut; this.skudd = c.createGain(); this.skudd.connect(ut);
    // gata rundt bilen: svake, korte ekko fra veggene i stereo
    const n = Math.round(c.sampleRate * .34), ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let p = 0; for (let i = 0; i < n; i++) { const t = i / c.sampleRate, a = t < .009 ? 0 : Math.exp(-t * 17); p += .35 * ((Math.random() * 2 - 1) - p); d[i] = p * a; } for (const [t, a] of k ? [[.013, .5], [.031, -.32], [.052, .2]] : [[.017, .5], [.027, .3], [.061, -.2]]) d[Math.round(t * c.sampleRate)] += a; }
    const rom = this.rom = c.createConvolver(); rom.buffer = ir; this.ekko = c.createGain(); this.ekko.gain.value = .30; this.G.connect(this.ekko); this.skudd.connect(this.ekko); this.ekko.connect(rom).connect(ut); this.andre = andre;
    this.lover = hentMotor().then(([b, j]) => c.decodeAudioData(b.slice(0)).then(d => this.bygg(d, j.L))).catch(e => { this.feil = String(e.message || e); console.warn('Uten motorlyd:', this.feil); });
  }
  bygg(buf, L) {
    const c = this.c, t0 = c.currentTime + .03; this.buf = buf; this.S = L.filter(l => l[1]).map(([type, rpm, fra, l]) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; s.loopStart = fra; s.loopEnd = fra + l; g.gain.value = 0; s.connect(g).connect(this.F); s.start(t0, fra); return { type, rpm, s, g }; });
    const f = t => this.S.filter(s => t.includes(s.type)); this.P = f('TP'); this.R = [...f('T'), this.P[1], ...f('S'), this.P.at(-1)]; this.smell = L.filter(l => l[0] === 'smell'); this.oppstart = L.find(l => l[0] === 'start');
    // andre biler: samme opptak på lavt turtall, dempet og lenger unna
    if (this.andre) { const s = this.fjern = c.createBufferSource(), [, , fra, l] = L.find(l => l[1] === 2000) || L[1]; s.buffer = buf; s.loop = true; s.loopStart = fra; s.loopEnd = fra + l; s.connect(this.andre); s.start(t0, fra + .4); } this.klar = true;
  }
  /** Starteren går rundt og motoren fenger. */
  start() { if (!this.klar) { this.vent = true; return; } const [, , fra, l] = this.oppstart; this.spill(fra, l, .95); this.inn = -1.05; }
  spill(fra, l, v, naar = 0, fart = 1) { const c = this.c, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; s.playbackRate.value = fart; g.gain.value = v; s.connect(g).connect(this.skudd); s.start(c.currentTime + naar, fra, l); this.sist = g; return g; }
  static vekt(N, rpm) { const w = N.map(() => 0); if (rpm <= N[0].rpm) w[0] = 1; else if (rpm >= N.at(-1).rpm) w[w.length - 1] = 1; else { let i = 0; while (N[i + 1].rpm < rpm) i++; const q = kl((Math.log(rpm / N[i].rpm) / Math.log(N[i + 1].rpm / N[i].rpm) - .2) / .6, 0, 1), s = q * q * (3 - 2 * q); w[i] = Math.pow(1 - s, .7); w[i + 1] = Math.pow(s, .7); } return w; }
  /** Går etter lydklokka, så en treg maskin ikke får forsinket motor. rpm: turtall, gass: 0 til 1, skift: gir skiftes akkurat nå, ute: 1 i bilen og lavere lenger unna. */
  oppdater(rpm, gass, skift, ute, hum = 0) { let dt;
    if (!this.klar) return; if (this.vent) { this.vent = false; this.start(); } const c = this.c, t = c.currentTime, s = (p, x, k = .03) => p.setTargetAtTime(x, t, k); dt = kl(t - (this.forr ?? t), 0, .5); this.forr = t; this.inn = Math.min(1, this.inn + dt * (this.inn < 0 ? gass > .15 ? 5 : 1 : 1.6)); const inn = Math.max(0, this.inn); if (inn > 0 && this.oppst !== 1 && this.sist) { s(this.sist.gain, 0, .35); this.oppst = 1; }
    const for_ = this.last, vil = skift ? .12 : gass; this.last += (vil - this.last) * Math.min(1, dt * (vil > this.last ? 14 : skift ? 40 : 9)); const L = kl(this.last, 0, 1), u = kl(rpm / 9000, 0, 1.05), a = Motorlyd.vekt(this.P, rpm), b = Motorlyd.vekt(this.R, rpm), pl = Math.pow(L, .6), rl = Math.pow(1 - L, .6), M = new Map(); this.P.forEach((q, i) => M.set(q, a[i] * pl)); this.R.forEach((q, i) => M.set(q, (M.get(q) || 0) + b[i] * rl));
    for (const [q, v] of M) { s(q.g.gain, Math.min(1.15, v), .025); s(q.s.playbackRate, kl(rpm / q.rpm, .3, 4), .018); }
    s(this.F.frequency, 1500 + u * 2600 + L * (3500 + 7500 * u), .04); s(this.G.gain, (.46 + .30 * u + L * (.42 + .72 * u)) * inn * ute, .04); s(this.skudd.gain, Math.max(.15, ute), .1); s(this.ekko.gain, .20 + .16 * u, .2);
    // smell i eksosen når gassen slippes på høyt turtall
    this.smellT -= dt; if (rpm > 4300 && for_ > .55 && vil < .2 && this.smellT <= 0 && this.smell.length) { this.smellT = skift ? .5 : 1.4; const n = skift ? 1 : 2 + (Math.random() * 3 | 0); let d = .03; for (let i = 0; i < n; i++) { const [, , fra, l] = this.smell[Math.random() * this.smell.length | 0]; this.spill(fra, l, (.16 + .30 * u * Math.random()) * (skift ? .7 : 1), d, .8 + Math.random() * .5); d += .05 + Math.random() * .22; } }
    if (this.fjern) s(this.fjern.playbackRate, .62 + kl(hum, 0, 1.2) * .5, .4);
  }
}
