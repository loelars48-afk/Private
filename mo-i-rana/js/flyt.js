// Holder spillet jevnt: finner det beste grafikktrinnet maskinen klarer, og viser hva som bruker tiden.
// Hvert trinn er [kvalitet, oppløsning]. PC starter midt på, telefon nesten nederst, og begge kan gå opp og ned.
export const TRINN = { pc: [['Lav', .5], ['Lav', .62], ['Middels', .62], ['Middels', .75], ['Høy', .75], ['Høy', .87], ['Høy', 1]], mobil: [['Lav', .4], ['Lav', .5], ['Lav', .6], ['Lav', .7], ['Middels', .75], ['Middels', .9]] };
export class Flyt {
  /** bytt(kvalitet, oppløsning) tar trinnet i bruk. T er egne trinn når spilleren har valgt kvalitet selv. */
  constructor(mobil, start, bytt, T) { this.T = T || TRINN[mobil ? 'mobil' : 'pc']; this.lavt = mobil ? 29 : 42; this.hoyt = mobil ? 50 : 56; this.i = Math.min(this.T.length - 1, Math.max(0, start ?? (mobil ? 3 : 2))); this.bytt = bytt; this.sperre = {}; this.ganger = {}; this.nullstill(); }
  nullstill() { this.hvile = 2; this.ro = 0; this.for = 0; this.nytte0 = 0; this.fast = 0; this.opp = 0; this.lav = 0; }
  sett(i) { this.i = i; this.hvile = 1; this.ro = this.lav = 0; this.bytt(...this.T[i]); }
  steng(t) { const g = this.ganger[this.i] = (this.ganger[this.i] || 0) + 1; this.sperre[this.i] = t + 20 * 3 ** Math.min(g - 1, 4); }   // vent stadig lenger før trinnet prøves igjen
  /** Kalles omtrent hvert sekund med målt bildefrekvens. t er tiden i sekunder. */
  maalt(fps, t) {
    if (this.hvile > 0) { this.hvile--; return; }
    if (this.for) {                                                             // ble det bedre av å gå ned?
      const bedre = fps > this.for * 1.07; this.for = 0; this.nytte0 = bedre ? 0 : this.nytte0 + 1;
      if (this.nytte0 >= 2) { this.fast = fps; this.nytte0 = 0; this.sett(Math.min(this.T.length - 1, this.i + 2)); return; }   // nei, to ganger: noe annet enn grafikken setter grensen, så behold det fine bildet
    }
    if (this.fast && fps < this.fast * .8) this.fast = 0;
    if (this.opp) { this.opp = 0; if (fps < this.hoyt * .85) { this.steng(t); this.sett(this.i - 1); return; } }                // finere bilde er ikke verdt et merkbart fall
    if (fps < this.lavt) { this.ro = 0; if (this.i > 0 && !this.fast && ++this.lav > 1) { this.steng(t); this.for = fps; this.sett(Math.max(0, this.i - (fps < this.lavt * .6 ? 2 : 1))); } }
    else if ((this.lav = 0, fps > this.hoyt) && this.i < this.T.length - 1 && t > (this.sperre[this.i + 1] || 0)) { this.fast = 0; if (++this.ro > 4) { this.sett(this.i + 1); this.opp = 1; } } else this.ro = 0;
  }
}
/** Måler hvor lang tid prosessoren og skjermkortet bruker per bilde. Skjermkorttid finnes i Chrome og Edge, ikke i Safari. */
export class Klokke {
  constructor(gl) {
    this.gl = gl; this.x = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = []; this.cpu = 0; this.gpu = 0; const d = gl.getExtension('WEBGL_debug_renderer_info'), r = String((d && gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
    this.uten = /swiftshader|llvmpipe|basic render|software/i.test(r); const m = r.match(/^ANGLE \([^,]*, (.*), [^,]*\)$/); this.navn = (m ? m[1] : r).replace(/^ANGLE Metal Renderer: /, '').replace(/ \(0x[0-9a-f]+\)/gi, '').replace(/\(R\)|\(TM\)/gi, '').replace(/ Direct3D.*$/, '').replace(/\s+/g, ' ').trim().slice(0, 44);
  }
  start(gpu) { this.t = performance.now(); if (gpu && this.x && !this.aktiv && this.q.length < 4) { this.aktiv = this.gl.createQuery(); this.gl.beginQuery(this.x.TIME_ELAPSED_EXT, this.aktiv); } }
  stopp() {
    this.cpu += (performance.now() - this.t - this.cpu) * .06; const g = this.gl; if (this.aktiv) { g.endQuery(this.x.TIME_ELAPSED_EXT); this.q.push(this.aktiv); this.aktiv = null; }
    if (this.q.length && g.getQueryParameter(this.q[0], g.QUERY_RESULT_AVAILABLE)) { const q = this.q.shift(); if (!g.getParameter(this.x.GPU_DISJOINT_EXT)) { const ms = g.getQueryParameter(q, g.QUERY_RESULT) / 1e6; this.gpu += (ms - this.gpu) * (this.gpu ? .15 : 1); } g.deleteQuery(q); }
  }
  tekst() { return (this.gpu ? 'Skjermkort ' + this.gpu.toFixed(0) + ' ms, prosessor ' : 'Prosessor ') + this.cpu.toFixed(0) + ' ms\n' + (this.uten ? 'Skjermkortet er ikke i bruk' : this.navn); }
}
