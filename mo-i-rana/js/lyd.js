// Syntetisk lyd: motor, dekkstøy avhengig av føre, vind og støt. Motoren har nok mellomtone til å høres i en telefonhøyttaler.
export class Lyd {
  /** ctx kan gis inn for å måle lyden uten høyttaler. */
  constructor(ctx, styrke = .7) {
    // På iPhone dempes nettlyd av lydløs-bryteren med mindre siden ber om «avspilling»
    if (!ctx) try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    const c = this.c = ctx || new (window.AudioContext || window.webkitAudioContext)(), M = this.m = c.createGain(); this.styrke = styrke; M.gain.value = styrke; const kp = c.createDynamicsCompressor(); kp.threshold.value = -16; kp.ratio.value = 5; M.connect(kp).connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = .97 * p + .03 * w; d[i] = w * .5 + p * 3; } this.b = b;
    const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, F = (type, f, q, v = 0) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; x.gain.value = v; return x; };
    const st = (type, f, q, ut = M) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const x = F(type, f, q), g = G(0); s.connect(x).connect(g).connect(ut); s.start(0, Math.random()); return { F: x, g }; };
    this.vaat = st('bandpass', 2400, .5); this.sno = st('bandpass', 620, .6); this.knas = st('bandpass', 1900, .8); this.vind = st('lowpass', 700, .3); this.skrens = st('bandpass', 1100, 1.6);
    // motor: grunntone = halve tenningsfrekvensen, med mange overtoner; annenhver er svakere, som gir den ujevne rumlingen
    const N = 96, re = new Float32Array(N), im = new Float32Array(N); for (let n = 1; n < N; n++) { const a = (n % 2 ? .34 : 1) / Math.pow(n, .62), f = n * n * 2.399; re[n] = a * Math.cos(f); im[n] = a * Math.sin(f); } const w = c.createPeriodicWave(re, im);
    const inn = G(.9), vri = c.createWaveShaper(), k = new Float32Array(513); for (let i = 0; i < 513; i++) k[i] = Math.tanh((i / 256 - 1) * 2.2); vri.curve = k; this.mf = F('lowpass', 900, .5); this.mg = G(0);
    inn.connect(vri).connect(F('highpass', 55, .6)).connect(F('peaking', 430, .9, 7)).connect(F('peaking', 1050, 1.1, 5)).connect(this.mf).connect(this.mg).connect(M);
    this.o = [[1, .8], [1.004, .35]].map(([kk, g]) => { const o = c.createOscillator(); o.setPeriodicWave(w); o.connect(G(g)).connect(inn); o.start(); return { o, k: kk }; });
    // innsug: støy som pulserer i takt med tenningen
    const puls = G(.5), lfo = this.lfo = c.createOscillator(), dyb = G(.5); lfo.connect(dyb).connect(puls.gain); lfo.start(); puls.connect(M); this.sug = st('bandpass', 900, .9, puls); this.gir = 1; this.t = 900;
  }
  oppdater(f, dt) {
    const c = this.c, t = c.currentTime, v = Math.abs(f.fart), s = (p, x, k = .08) => p.setTargetAtTime(x, t, k); const G = [0, 13, 9, 6.6, 5, 4, 3.3]; let r = v / .345 * G[this.gir] * 9.55; if (r > 5200 - 1500 * (1 - f.gass) && this.gir < 6) this.gir++; else if (r < 1700 && this.gir > 1) this.gir--; r = Math.max(850 + f.gass * 700, v / .345 * G[this.gir] * 9.55); this.t += (r - this.t) * Math.min(1, dt * 8); this.rpm = this.t;
    const tenn = this.t / 60 * 2; for (const { o, k } of this.o) s(o.frequency, tenn * .5 * k, .03); s(this.lfo.frequency, tenn, .03); s(this.mf.frequency, 620 + this.t * .30 + f.gass * 2100); s(this.mg.gain, .085 + f.gass * .15 + this.t / 52000); s(this.sug.g.gain, .02 + f.gass * .16 + this.t / 90000); s(this.sug.F.frequency, 650 + this.t * .22);
    const l = f.sno > .14, w = f.fore === 'Våt asfalt' || f.fore[1] === 'l'; s(this.vaat.g.gain, w ? Math.min(.20, v * .008) : 0); s(this.vaat.F.frequency, 1500 + v * 60); s(this.sno.g.gain, w ? v * .001 : Math.min(l ? .36 : .20, v * (l ? .032 : .014))); s(this.sno.F.frequency, 420 + v * 18); s(this.knas.g.gain, w ? 0 : Math.min(l ? .16 : .09, v * (l ? .014 : .007))); s(this.vind.g.gain, Math.min(.24, v * v * .00026)); s(this.skrens.g.gain, f.slipp > .25 ? (f.slipp - .25) * (w ? .16 : .07) : 0, .04);
    if (f.stot > .06) { const g = c.createGain(), b = c.createBufferSource(), F = c.createBiquadFilter(); b.buffer = this.b; F.type = 'lowpass'; F.frequency.value = 500 + f.stot * 900; g.gain.setValueAtTime(Math.min(1, f.stot * 1.6), t); g.gain.exponentialRampToValueAtTime(.001, t + .28); b.connect(F).connect(g).connect(this.m); b.start(t, Math.random()); b.stop(t + .3); }
  }
  /** Nettleseren kan sette lyden på vent, for eksempel etter en telefonsamtale eller et appbytte. */
  vekk() { if (this.c.state !== 'running') this.c.resume?.().catch?.(() => { }); }
  demp(x) { this.m.gain.setTargetAtTime(x ? 0 : this.styrke, this.c.currentTime, .05); }
}
