// Syntetisk lyd: motor, dekkstøy avhengig av føre, vind og støt.
export class Lyd {
  constructor() {
    const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), M = this.m = c.createGain(); M.gain.value = .5; const kp = c.createDynamicsCompressor(); M.connect(kp).connect(c.destination);
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let p = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; p = .97 * p + .03 * w; d[i] = w * .5 + p * 3; } this.b = b;
    const st = (type, f, q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(M); s.start(0, Math.random()); return { F, g }; };
    this.vaat = st('bandpass', 2400, .5); this.sno = st('bandpass', 420, .7); this.vind = st('lowpass', 500, .3); this.skrens = st('bandpass', 1100, 1.6); this.rom = st('lowpass', 160, .3); this.rom.g.gain.value = .05;
    this.mg = c.createGain(); this.mg.gain.value = 0; this.mf = c.createBiquadFilter(); this.mf.type = 'lowpass'; this.mf.frequency.value = 400; this.mf.connect(this.mg).connect(M); this.o = [[.5, 'sawtooth', .5], [1, 'sawtooth', .35], [1.5, 'triangle', .4], [2.01, 'sawtooth', .16]].map(([k, t, g]) => { const o = c.createOscillator(); o.type = t; const G = c.createGain(); G.gain.value = g; o.connect(G).connect(this.mf); o.start(); return { o, k }; }); this.gir = 1; this.t = 900;
  }
  oppdater(f, dt) {
    const c = this.c, t = c.currentTime, v = Math.abs(f.fart), s = (p, x, k = .08) => p.setTargetAtTime(x, t, k); const G = [0, 13, 9, 6.6, 5, 4, 3.3]; let r = v / .345 * G[this.gir] * 9.55 * 1.0; if (r > 5200 - 1500 * (1 - f.gass) && this.gir < 6) this.gir++; else if (r < 1700 && this.gir > 1) this.gir--; r = Math.max(850, v / .345 * G[this.gir] * 9.55); this.t += (r - this.t) * Math.min(1, dt * 8); this.rpm = this.t;
    for (const { o, k } of this.o) s(o.frequency, this.t / 60 * 2 * k, .03); s(this.mf.frequency, 220 + this.t * .16 + f.gass * 900); s(this.mg.gain, .07 + f.gass * .13 + this.t / 60000);
    const l = f.sno > .14, w = f.fore === 'Våt asfalt' || f.fore[1] === 'l'; s(this.vaat.g.gain, w ? Math.min(.16, v * .006) : 0); s(this.vaat.F.frequency, 1500 + v * 60); s(this.sno.g.gain, w ? v * .001 : Math.min(l ? .34 : .16, v * (l ? .03 : .011))); s(this.sno.F.frequency, 260 + v * 16); s(this.vind.g.gain, Math.min(.2, v * v * .00022)); s(this.skrens.g.gain, f.slipp > .25 ? (f.slipp - .25) * (w ? .16 : .07) : 0, .04);
    if (f.stot > .06) { const g = c.createGain(), b = c.createBufferSource(), F = c.createBiquadFilter(); b.buffer = this.b; F.type = 'lowpass'; F.frequency.value = 260 + f.stot * 500; g.gain.setValueAtTime(Math.min(1, f.stot * 1.6), t); g.gain.exponentialRampToValueAtTime(.001, t + .28); b.connect(F).connect(g).connect(this.m); b.start(t, Math.random()); b.stop(t + .3); }
  }
  demp(x) { this.m.gain.setTargetAtTime(x ? 0 : .5, this.c.currentTime, .05); }
}
