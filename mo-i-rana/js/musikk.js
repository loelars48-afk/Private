// Bakgrunnsmusikk fra lydfiler. Én avspiller strømmer fila, så hele låta aldri ligger utpakket i minnet på telefonen.
// Låtene lastes først når de skal spilles. Kilder og lisenser står i menyen og i LES-MEG.md.
export const LAATER = {
  'Chillwave Nightdrive': { fil: 'musikk/chillwave-nightdrive.mp3', av: 'Bogart VGM', lis: 'CC BY 3.0' },
  'Newer Wave': { fil: 'musikk/newer-wave.mp3', av: 'Kevin MacLeod', lis: 'CC BY 4.0' },
  'Midnight Cruiser': { fil: 'musikk/midnight-cruiser.mp3', av: 'Zane Little Music', lis: 'CC0' },
  'Into the Night': { fil: 'musikk/into-the-night.mp3', av: 'Bogart VGM', lis: 'CC BY 4.0' },
  'Chill Lofi': { fil: 'musikk/chill-lofi.mp3', av: 'omfgdude', lis: 'CC0' },
  'Backbay Lounge': { fil: 'musikk/backbay-lounge.mp3', av: 'Kevin MacLeod', lis: 'CC BY 4.0' },
};
export const BLAND = 'Bland alle';
/** Filene er jevnet ut til −16 LUFS. 1 er like sterkt som motoren i 60 km/t. */
export const STYRKE = { Lav: .5, Middels: 1, 'Høy': 1.5 };
export class Musikk {
  /** ut: der musikken skal inn i miksen. stille(): en uhørbar lydfil, spilt i samme trykk som startet spillet, så iPhone lar avspilleren bytte låt senere. */
  constructor(c, ut, primer) {
    this.c = c; this.vol = 1; this.navn = null; this.naa = null; this.feil = ''; this.ko = []; this.urler = {}; this.gir = 0; this.paa = false;
    this.hoved = c.createGain(); this.hoved.gain.value = 0; this.dor = c.createBiquadFilter(); this.dor.type = 'lowpass'; this.dor.frequency.value = 20000; this.dor.Q.value = .4; this.dor.connect(this.hoved).connect(ut);
    if (!primer) return; const a = this.a = primer; a.loop = false; a.volume = 1; c.createMediaElementSource(a).connect(this.dor); a.play().catch(() => { });
    a.addEventListener('ended', () => { if (this.naa && a.src.startsWith('blob:')) this.neste(); }); a.addEventListener('error', () => { if (this.naa && a.src.startsWith('blob:')) this.feil = 'avspilling'; });
  }
  /** navn fra LAATER, BLAND for alle etter hverandre, ellers stille. */
  velg(navn) {
    if (navn === this.navn) return; const N = Object.keys(LAATER); this.navn = navn; this.ko = []; this.lagret = null; if (navn !== BLAND && !LAATER[navn]) { this.naa = null; this.a?.pause(); return; }
    if (navn === BLAND) { this.ko = N.slice(); for (let i = N.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.ko[i], this.ko[j]] = [this.ko[j], this.ko[i]]; } } else this.ko = [navn]; this.neste();
  }
  async neste() {
    const navn = this.ko.shift(); this.ko.push(navn); const nr = ++this.gir; this.naa = navn; this.klar = false; this.a?.pause();
    try { const u = this.urler[navn] ||= URL.createObjectURL(await fetch(LAATER[navn].fil).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); })); if (nr !== this.gir || !this.a) return; if (this.rom) { this.lagret = { u, t: 0, navn }; return; } this.a.src = u; this.klar = true; this.feil = ''; if (this.paa) this.spill(); this.nytt = navn; const n = this.ko[0]; if (n !== navn) setTimeout(() => this.forhaand(n), 20000); }
    catch (e) { this.feil = 'lasting'; if (nr === this.gir) setTimeout(() => nr === this.gir && this.naa && this.neste(), 8000); }
  }
  /** Henter neste låt mens denne spiller, så det ikke blir et langt opphold. */
  async forhaand(n) { if (this.urler[n] || !LAATER[n]) return; try { const r = await fetch(LAATER[n].fil); if (r.ok) this.urler[n] ||= URL.createObjectURL(await r.blob()); } catch { } }
  /** Eget stykke mens spilleren er i et rom, for eksempel orgel i kirken. Uten fil fortsetter låta der den var. */
  async settRom(fil) {
    fil ||= null; if (fil === (this.rom || null) || !this.a) return; const nr = this.romNr = (this.romNr || 0) + 1, a = this.a; if (fil && !this.rom) this.lagret = this.klar ? { u: a.src, t: a.currentTime } : null; this.rom = fil; this.skjult = true;
    const vent = new Promise(r => setTimeout(r, 380)); try { const u = fil ? this.urler[fil] ||= URL.createObjectURL(await fetch(fil).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); })) : this.lagret?.u; await vent; if (nr !== this.romNr) return; a.pause(); a.loop = !!fil; if (u) { a.src = u; if (!fil && this.lagret.t) a.currentTime = this.lagret.t; this.klar = true; if (this.paa) this.spill(); } } catch { if (nr === this.romNr) this.feil = 'lasting'; } if (nr === this.romNr) this.skjult = false;
  }
  spill() { if (this.a?.paused && this.klar) this.a.play().then(() => this.feil = '', e => { if (e.name !== 'AbortError') this.feil = e.name; }); }
  /** Kalles ved hvert trykk: starter igjen hvis telefonen har stanset avspillingen. */
  vekk() { if (this.paa) this.spill(); }
  oppdater(dt, { naer = 1, inne = false, meny = false, stille = false } = {}) {
    const t = this.c.currentTime, paa = !stille && !!this.naa; if (paa !== this.paa) { this.paa = paa; if (paa) this.spill(); else this.av = t; } if (!paa && this.a && !this.a.paused && t - this.av > .4) this.a.pause();
    this.hoved.gain.setTargetAtTime(paa && !this.skjult ? this.vol * (this.rom ? .85 : inne ? .35 : meny ? .8 : .30 + .70 * naer) : 0, t, .12); this.dor.frequency.setTargetAtTime(inne && !this.rom ? 750 : 20000, t, .15);
  }
}
