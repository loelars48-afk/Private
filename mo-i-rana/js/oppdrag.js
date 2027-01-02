// Oppdrag: hente og levere mellom ekte steder i byen, rute langs veinettet, målpunkt i terrenget og lasten i bilen.
import * as THREE from 'three';
import { U, KART, STOY } from './delt.js';
import { HOYDE } from './terreng.js';
import { PLASS } from './broyt.js';
import { enVare } from './varer.js';
import { HOYTID, baandT } from './hoytid.js';
import { lagKrans, ringForm } from './blomst.js';
import { STEDER, TRULS_UTE } from './savnet.js';
const kl = (v, a, b) => Math.min(b, Math.max(a, v)), v = a => a[Math.floor(Math.random() * a.length)];
/** Korteste vei i veinettet fra data/trafikk.json. Mot enveiskjøring er lov, men regnes som fire ganger så langt. */
export class Rute {
  constructor(d, unngaa = []) { this.k = d.k; const x = i => unngaa.includes(i) ? 30 : 1; this.ut = d.n.map(() => []); this.L = d.k.map(e => { const s = [0]; for (let i = 1; i < e[7].length; i++) s.push(s[i - 1] + Math.hypot(e[7][i][0] - e[7][i - 1][0], e[7][i][1] - e[7][i - 1][1])); return s; }); d.k.forEach((e, i) => { const L = this.lengde(i); this.ut[e[0]].push([e[1], i, L / e[3] * x(i), 1]); this.ut[e[1]].push([e[0], i, L / e[3] * (e[5] ? 4 : 1) * x(i), -1]); }); }
  lengde(i) { return this.L[i][this.L[i].length - 1]; }
  naermest(x, z) { let b = null; this.k.forEach((e, i) => { const p = e[7]; for (let j = 0; j < p.length - 1; j++) { const dx = p[j + 1][0] - p[j][0], dz = p[j + 1][1] - p[j][1], t = kl(((x - p[j][0]) * dx + (z - p[j][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - p[j][0] - dx * t, z - p[j][1] - dz * t); if (!b || d < b.d) b = { d, i, s: this.L[i][j] + Math.hypot(dx, dz) * t }; } }); return b; }
  /** Punktene på strekning i fra s0 til s1 (i den rekkefølgen). */
  bit(i, s0, s1) { const p = this.k[i][7], L = this.L[i], pkt = s => { let j = 0; while (j < L.length - 2 && L[j + 1] < s) j++; const t = (s - L[j]) / (L[j + 1] - L[j] || 1); return [p[j][0] + (p[j + 1][0] - p[j][0]) * t, p[j][1] + (p[j + 1][1] - p[j][1]) * t]; }, a = Math.min(s0, s1), b = Math.max(s0, s1), r = [pkt(a)]; for (let j = 0; j < L.length; j++) if (L[j] > a && L[j] < b) r.push(p[j]); r.push(pkt(b)); return s0 <= s1 ? r : r.reverse(); }
  /** {p: punkter, L: meter} eller null når det ikke finnes noen vei. */
  finn(a, b) {
    const ea = this.k[a.i], eb = this.k[b.i], La = this.lengde(a.i), Lb = this.lengde(b.i), D = new Float64Array(this.ut.length).fill(Infinity), F = [], ferdig = new Uint8Array(this.ut.length); D[ea[0]] = a.s / ea[3] * (ea[5] ? 4 : 1); D[ea[1]] = Math.min(D[ea[1]], (La - a.s) / ea[3]);
    for (; ;) { let u = -1; for (let n = 0; n < D.length; n++) if (!ferdig[n] && D[n] < Infinity && (u < 0 || D[n] < D[u])) u = n; if (u < 0) break; ferdig[u] = 1; for (const [n, i, c, r] of this.ut[u]) if (D[u] + c < D[n]) { D[n] = D[u] + c; F[n] = [u, i, r]; } }
    const c0 = D[eb[0]] + b.s / eb[3], c1 = D[eb[1]] + (Lb - b.s) / eb[3] * (eb[5] ? 4 : 1), rett = a.i === b.i ? Math.abs(a.s - b.s) / ea[3] * (ea[5] && b.s < a.s ? 4 : 1) : Infinity; if (Math.min(c0, c1, rett) === Infinity) return null; let p;
    if (rett <= Math.min(c0, c1)) p = this.bit(a.i, a.s, b.s); else { const slutt = c0 <= c1 ? 0 : 1, ledd = []; let n = eb[slutt]; while (F[n]) { const [u, i, r] = F[n]; ledd.unshift(r > 0 ? this.bit(i, 0, this.lengde(i)) : this.bit(i, this.lengde(i), 0)); n = u; } p = [this.bit(a.i, a.s, n === ea[0] && !(ea[0] === ea[1]) ? 0 : La), ...ledd, this.bit(b.i, slutt ? Lb : 0, b.s)].flat(); }
    let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return { p, L };
  }
}
/** Ærend i «Æ ska bare på butikken»: [tittel, telefonbeskjed]. Sitatene er forslag på rana-dialekt og ligger samlet her og under. */
const AEREND = {
  prix: ['Kjøp melk på Coop Prix', '«Æ ska bare på butikken!» Kjøp melk på Coop Prix.'], museum: ['Hent lua på Rana museum', '«Du, mens du e ute: æ glømte lua mi på museet!»'], bakeri: ['Kjøp kake hos Helgeland Bakeri', '«Vi treng kake te kaffen også!»'],
  stasjon: ['Hent pakken på Mo stasjon', '«Kan du ta med en pakke fra stasjonen?»'], kino: ['Hent billetter på Rana Kino', '«Hent kinobilletter te i kveld, da!»'], bibliotek: ['Lever bøker på Rana bibliotek', '«Æ glømte bibliotekbøkern i bilen din. Lever dem!»'],
  circlek: ['Kjøp spylervæske på Circle K', '«Bilen treng spylervæske!»'], hallen: ['Hent gymtøyet ved Ranahallen', '«Ongen glømte gymtøyet i Ranahallen!»'], bytte: ['Bytt melka på Coop Prix', '«Det va lettmelk æ sa, ikkje helmelk! Tebake te Prix.»']
};
/** Omveier i «Siste taxi hjem»: [tittel, det kunden sier, det kunden sier etterpå]. */
const OMVEI = {
  circlek: ['Innom Circle K', '«Vent! Æ ska bare ha ei pølse på Circle K.»', '«Nydelig pølse. No kjør vi hjem!»'], stasjon: ['Innom Mo stasjon', '«Stopp! Æ glømte veska på stasjonen.»', '«Der va ho! No kjør vi hjem.»'], meyer: ['Innom Meyergården', '«Æ ska bare si god natt te ei på Meyergården.»', '«Ho hadde allerede lagt seg. Hjem!»'],
  havmann: ['Innom Havmannen', '«Æ må bare si god natt te Havmannen!»', '«Han svarte ikkje. Kjør hjem!»'], obs: ['Innom Obs', '«Æ ska bare kjøpe melk på Obs.»', '«Stengt! Da kjør vi hjem.»'], hallen: ['Innom Ranahallen', '«Æ trur æ la igjen lua i Ranahallen.»', '«Ho satt på hodet mitt hele tida. Hjem!»'],
  museum: ['Innom Rana museum', '«Bare en liten tur te museet!»', '«Det va stengt, gitt. Kjør hjem!»'], kirke: ['Innom Mo kirke', '«Kjør innom kirka, æ mista hansken der.»', '«Fant han! No kjør vi hjem.»'], bakeri: ['Innom Helgeland Bakeri', '«Lukta det bolla? Kjør innom bakeriet!»', '«Utsolgt. Typisk. Hjem!»']
};
/** Det Havmannen har mistet: [ledetråd, når du finner den]. */
const MISTET = {
  votten: ['Finn votten: ved de gamle trehusene ved fjorden', 'Du fant votten!'], skjerfet: ['Finn skjerfet: der brudepar sier ja', 'Du fant skjerfet!'], termosen: ['Finn termosen: der folk venter på toget', 'Du fant termosen!'], badebuksa: ['Finn badebuksa: ved den store idrettshallen', 'Du fant badebuksa!'], fiskestanga: ['Finn fiskestanga: nederst i Søndre gate, nær sjøen', 'Du fant fiskestanga!']
};
/** Brøytevakta: sekunder til trafikken kommer, og hvor stor del av rutene som må være brøytet. */
const BROYTID = 330, BROYTKRAV = .92;
export const NYE = ['butikk', 'bryllup', 'taxi', 'havmann', 'begravelse', 'stal', 'skjor', 'rygg', 'broyt', 'natt', 'malm', 'fest', 'savnet'];
/** Malmtoget: huset til lokføreren på Selfors, ringen ved plattformen, og stedet på linja der loket stopper. vent: så langt kan toget rulle før lokføreren er i bilen. */
const MALMKLAER = { J: [.95, .27, .02], B: [.72, .70, .64], L: [.95, .27, .02], S: .6 }, LOKF = ['Selfors', 1341, -983, 1.89, 1346.3, -987.4], HUSDOR = [1346.6, -992.4], PERR = ['Mo stasjon', -431, 318, 0, -440, 320], MALM = { fra: 560, vent: 735, stopp: 4150, fart: 14.5 };
/** «Truls er borte»: det som skjer når trinnet er gjort, og tittelen på neste trinn. Replikkene i bilen kommer underveis. */
const LEDETRAAD = [
  { sted: 'fest', t: 'Kjør til Rana FK-huset', hjelp: 1 },
  { sted: 'bru', t: 'Ledetråd 1: Brua i Svenskveien', fikk: '«Truls e borte! Han sku bare sjå på elva fra brua i Svenskveien.»' },
  { sted: 'unox', t: 'Ledetråd 2: Pølse på Uno-X i Ranenget', fikk: 'Skjerfet til Truls! På det henger en kvittering: pølse, Uno-X i Ranenget.', poeng: 500 },
  { sted: 'rodt', t: 'Ledetråd 3: Rødt hus med snømann', fikk: '«Truls? Han sku te et rødt hus med snømann i Knut Hamsuns vei.»', poeng: 500 },
  { sted: 'pizza', t: 'Kjør Truls til Pizzabakeren', fikk: '«Kan vi kjøre innom Pizzabakeren? Æ e så svolten!»', hjelp: 1, poeng: 500 }
], IBILEN = ['«Æ sku bare lukke øyan i to minutta.»', '«Trivelig dame. Æ må sende ho et kort.»'];
/** Stoppet ved porten på vestsiden av kirkegården, der hoveddøra er. */
const PORT = ['Mo kirke', 22.5, 321.9, 1.571, 26, 319.5];
/** Det spilleren må ut av bilen og inn for å gjøre. gir: det som skal med tilbake til bilen. med: det som tas med fra bilen. vil: varen butikken skal finne fram. */
const INNE = {
  pizza: { dor: 'pizza', gir: 'pizza', park: 'Gå ut og hent pizzaen', parkU: 'Inn døra under skiltet', inn: 'Gå inn på Pizzabakeren', rom: 'Hent pizzaen ved disken', ut: 'Gå ut med pizzaen', bil: 'Ta med pizzaen til bilen' },
  prix: { dor: 'butikk', gir: 'pose', vil: 'helmelk', park: 'Gå ut og kjøp melk', parkU: 'Inn glassdørene under skiltet', inn: 'Gå inn på Coop Prix', rom: 'Finn melka innerst i butikken', betal: 'Betal for melka i kasse 1', ut: 'Gå ut med melka', bil: 'Ta med melka til bilen' },
  fest: { dor: 'fest', vil: 'dans', park: 'Gå ut og inn på festen', parkU: 'Opp trappa på siden av huset', inn: 'Gå inn på festen', rom: 'Gå bort til dansegulvet' },
  savnet: { dor: 'stue', vil: 'truls', gir: 'truls', park: 'Gå inn i det røde huset', parkU: 'Inn døra ved snømannen', inn: 'Gå inn i det røde huset', rom: 'Vekk Truls på sofaen', ut: 'Gå ut med Truls', bil: 'Ta med Truls til bilen' },
  nb: { dor: 'nb', gir: 'film', vil: 'film', park: 'Gå ut og inn i fjellet', parkU: 'Den lyse døra til høyre for porten', inn: 'Gå inn døra i fjellet', rom: 'Gå til pulten med skjermene', ut: 'Gå ut med filmen', bil: 'Ta med filmen til bilen' },
  bytte: { dor: 'butikk', gir: 'pose', med: 'helmelk', vil: 'lettmelk', park: 'Gå ut og bytt melka', parkU: 'Inn glassdørene under skiltet', inn: 'Gå inn på Coop Prix', rom: 'Bytt til lettmelk innerst i butikken', betal: 'Vis melka i kasse 1', ut: 'Gå ut med lettmelka', bil: 'Ta med lettmelka til bilen' }
};
const stokk = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** om: forklaringen i menyen. hent/til: nøkkel eller liste med nøkler fra data/oppdrag.json. Uten «til» leveres det i en tilfeldig gate. */
export const OPPDRAG = {
  pizza: { navn: 'Pizza', om: 'Hent pizza, og lever den mens den er varm', hent: 'pizza', h: 'Hent pizza hos Pizzabakeren', fikk: 'Pizzaen er med. Lever den før den blir kald!', l: 'Lever pizzaen i ', frist: 'Varm i', sent: 'Pizzaen er blitt kald', ok: 'Kunden fikk varm pizza!', nei: 'Kunden fikk kald pizza', last: 'pizza', inne: 'pizza' },
  butikk: { navn: 'Æ ska bare på butikken', om: 'Kjøp melk. Det er visst bare ett ærend', slag: 'aerend', frist: 'Middag om', sent: 'Middagen er kald', ok: '«Endelig! Middagen e klar.»', nei: '«Kor ble du av? Maten e kald!»' },
  taxi: { navn: 'Siste taxi hjem', om: 'Kjør en kunde hjem. Kunden har flere ønsker', slag: 'taxi', hent: ['kino', 'svartisen', 'helma', 'meyer'], h: 'Hent kunden ved ', folk: 1, ok: 'Endelig hjemme! «Takk for turen!»' },
  havmann: { navn: 'Havmannen har mistet noe', om: 'Finn fem ting som ligger rundt i byen', slag: 'leit', ok: '«Takk! No frys æ ikkje lenger.»' },
  stal: { navn: 'Stål til kaia', om: 'Kjør lastebil: last stål i industriparken, og rekk båten', slag: 'tung', gods: 'stal', til: 'kai', l: 'Kjør stålet til kaia', intro: ['Båten på Toraneskaia venter på stål. Lastebilen står klar i industriparken.', 'Båten på Toraneskaia venter på stål. Kjør til stållageret i industriparken.'], laster: 'Krana laster stålet på bilen', losser: 'Skipskrana løfter stålet om bord', fikk: '12 tonn stål er lastet. Bilen er tung nå, så brems i god tid!', frist: 'Båten går om', sent: 'Båten venter på deg', ok: 'Stålet er om bord, og båten går i tide!', nei: 'Stålet er om bord, men båten ble forsinket' },
  skjor: { navn: 'Skjør last', om: 'Kjør en isskulptur til Nytorget uten å knuse den', slag: 'tung', gods: 'is', til: 'torg', l: 'Kjør isskulpturen til Nytorget', intro: ['Isskulpturen til vinterfesten er ferdig. Hent den i industriparken.', 'Isskulpturen til vinterfesten er ferdig. Kjør til stållageret.'], laster: 'Krana løfter isskulpturen på bilen', losser: 'Trucken setter skulpturen på torget', fikk: 'Isen knuser lett. Brems mykt, og ta svingene rolig!', frist: 'Fest om', sent: 'Festen har startet', skjor: 1 },
  rygg: { navn: 'Rygg inn til porten', om: 'Lever kasser, og rygg lastebilen rett inn til rampa', slag: 'tung', gods: 'kasser', til: 'rampe', klar: 1, l: 'Kjør kassene til rampa', intro: ['Lastebilen er lastet med maskindeler. De skal til Skrue & Mutter.', 'Skrue & Mutter venter på maskindeler. Kjør til stållageret.'], laster: 'Krana løfter kassene på bilen', losser: 'Trucken henter kassene', fikk: 'Kjør til rampa hos Skrue & Mutter. Der må du rygge inn.' },
  broyt: { navn: 'Brøytevakta', om: 'Brøyt sentrum før morgentrafikken kommer', slag: 'tung', plog: 1, intro: ['Det har snødd i hele natt! Brøytebilen står ved Kirkegata.', 'Det har snødd i hele natt! Kjør brøytebilen til sentrum.'], fikk: 'Kjør i gatene med nysnø. Skjæret går ned av seg selv.', frist: 'Trafikk om', sent: 'Trafikken er i gang' },
  natt: { navn: 'Nattskift i fjellet', om: 'Styr en robotkran, finn filmen, og rekk kinoen', hent: 'nb', til: 'kino', h: 'Kjør til Nasjonalbiblioteket', fikk: 'Filmen er med. Publikum sitter klare, så skynd deg!', l: 'Kjør filmen til ', frist: 'Filmen starter om', sent: 'Publikum venter', ok: '«Der kom filmen! No kan vi begynne.»', nei: '«Endelig! Folk har spist opp all popcornen.»', last: 'film', inne: 'nb', poeng: 5000, start: 45, intro: 'Rana Kino mangler kveldens film! Den ligger i fjellhallen hos Nasjonalbiblioteket.', film: 1 },
  malm: { navn: 'Malmtoget', om: 'Hent lokføreren, og kjør om kapp med toget', slag: 'malm', intro: 'Lokføreren har forsovet seg! Han skal ta over malmtoget på Mo stasjon.', ok: '«Takk! Æ rakk det, så vidt.»', nei: '«Toget venta på mæ. Det gjør nok ikkje sjefen.»', poeng: 5000 },
  fest: { navn: 'Fest på Rana FK-huset', om: 'Dans twist i takt, og vinn dansekonkurransen', slag: 'fest', inne: 'fest', poeng: 5000, intro: 'Det er fest på Rana FK-huset i Elvegata 3! Der er det dansekonkurranse i kveld.', ok: 'Dere vant dansekonkurransen!', nei: 'Andreplass! Dans gjerne en runde til.' },
  savnet: { navn: 'Truls er borte', om: 'Finn festdeltakeren med tre ledetråder. Han trenger nattmat', slag: 'savnet', poeng: 5000, intro: 'En festdeltaker er forsvunnet! Kjør til Rana FK-huset i Elvegata 3.', ok: '«Nattmat! Takk for skyssen, no redda du kvelden.»' },
  // oppdrag i flere trinn, der det siste som skjer i kirken styres av hoytid.js
  bryllup: { navn: 'Ringene til bryllupet', om: 'Hent ringene, og rekk vielsen i Mo kirke', slag: 'trinn', hoytid: 'vielse', intro: 'Krise! Brudgommen har glemt ringene på Meyergården.', frist: 'Vielsen starter om', sent: 'Alle venter på deg', ok: 'Du reddet bryllupet!', nei: 'De ble gift likevel. Så vidt!', poeng: 3000, trinn: [
    { sted: 'meyer', t: 'Hent ringene på Meyergården', folk: 1, fikk: '«Her e ringan. Kjør te kirka, fort!»', last: 'ring' },
    { sted: 'port', t: 'Kjør ringene til Mo kirke', lever: 1, frist: 1, inne: { dor: 'kirke', med: 'ring', park: 'Gå inn med ringene', parkU: 'Inn hoveddøra under tårnet', inn: 'Gå inn i Mo kirke' } }] },
  begravelse: { navn: 'Et siste farvel', om: 'Hjelp til i en begravelse. Ingen tidsfrist', slag: 'trinn', hoytid: 'avskjed', egen: 1, rolig: 1, intro: 'I dag hjelper du til i en begravelse. Ta det med ro, det er ingen tidsfrist.', ok: 'Takk for at du fulgte helt til det siste.', poeng: 0, trinn: [
    { sted: 'floriss', t: 'Hent kransen hos Floriss', fikk: 'Kransen er med. Kjør rolig til Mo kirke.', last: 'krans' },
    { sted: 'port', t: 'Kjør kransen til Mo kirke', lever: 1, inne: { dor: 'kirke', med: 'krans', park: 'Gå inn med kransen', parkU: 'Inn hoveddøra under tårnet', inn: 'Gå inn i Mo kirke' } },
    { sted: 'meyer', t: 'Kjør til minnesamværet på Meyergården', lever: 1 }] },
  drosje: { navn: 'Drosje', om: 'Kjør en passasjer fra Mo stasjon', hent: 'stasjon', til: ['meyer', 'museum', 'kino', 'helma', 'hallen'], h: 'Hent passasjeren ved Mo stasjon', fikk: 'Passasjeren er med', l: 'Kjør passasjeren til ', frist: 'Framme om', sent: 'Dere er forsinket', ok: 'Passasjeren er fornøyd!', nei: 'Framme, men for sent', folk: 1 },
  tog: { navn: 'Rekk toget', om: 'Få passasjeren fram før toget går', hent: ['museum', 'hallen', 'helma'], til: 'stasjon', h: 'Hent passasjeren ved ', fikk: 'Passasjeren er med. Skynd deg til toget!', l: 'Kjør til ', frist: 'Toget går om', sent: 'Toget har gått', ok: 'Passasjeren rakk toget!', nei: 'Toget gikk uten passasjeren', folk: 1 },
  teater: { navn: 'Teater', om: 'Få skuespilleren fram før teppet går opp', hent: ['svartisen', 'meyer', 'hallen'], til: 'teater', h: 'Hent skuespilleren ved ', fikk: 'Skuespilleren er med. Forestillingen starter snart!', l: 'Kjør til ', frist: 'Teppet går opp om', sent: 'Forestillingen er i gang', ok: 'Skuespilleren rakk forestillingen!', nei: 'Skuespilleren kom for sent', folk: 1 },
  blomster: { navn: 'Blomster', om: 'Lever buketten før bryllupet starter', hent: 'floriss', til: 'kirke', h: 'Hent brudebuketten hos Floriss', fikk: 'Buketten er med. Brudeparet venter!', l: 'Kjør blomstene til ', frist: 'Bryllupet starter om', sent: 'Bryllupet har startet', ok: 'Bruden fikk buketten i tide!', nei: 'Buketten kom for sent', last: 'pose' },
  bakst: { navn: 'Kake', om: 'Lever kaka hel og i tide', hent: 'bakeri', til: ['meyer', 'museum', 'hallen'], h: 'Hent kaka hos Helgeland Bakeri', fikk: 'Kaka er med. Kjør pent!', l: 'Lever kaka ved ', frist: 'Festen starter om', sent: 'Festen har startet', ok: 'Kaka kom i tide!', nei: 'Kaka kom for sent', last: 'pose', skjor: 1 },
  handle: { navn: 'Handletur', om: 'Kjør varer fra Obs til bestemor', hent: 'obs', h: 'Hent varene til bestemor på Obs', fikk: 'Varene er med. Kjør til bestemor!', l: 'Lever varene i ', frist: 'Middag om', sent: 'Bestemor er sulten', ok: 'Bestemor fikk varene i tide!', nei: 'Bestemor fikk varene, men sent', last: 'pose' },
  skrens: { navn: 'Skrens', om: 'Få 1\u00a0500 poeng i én skrens', maal: 1500 }, pent: { navn: 'Kjør pent', om: 'Kjør 1 km uten å krasje', maal: 1000 }
};
const tall = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, '\u00a0'), tid = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const meter = m => m < 1000 ? Math.max(0, Math.round(m / 10) * 10) + '\u00a0m' : (m / 1000).toFixed(1).replace('.', ',') + '\u00a0km';
export class Oppdrag {
  constructor(d, graf, fys, folk) { Object.assign(d.s, { port: PORT, lokf: LOKF, perr: PERR, ...STEDER }); Object.assign(this, { s: d.s, g: d.g, fys, folk, r: new Rute(graf, d.x), id: null, vent: 0, ko: [], gamle: [], T: 0, nye: [], ting: d.t, tatt: new Set(), levert: false, holdIntro: false }); for (const L of [d.s, d.t]) for (const k in L) { const s = L[k]; s.pkt = this.r.naermest(s[1], s[2]); } d.s.perr.via = { x: -466.8, z: -100.5, pkt: this.r.naermest(-466.8, -100.5) }; this.stier = []; for (const k in d.sti) { const s = d.s[k], q = s.sti = d.sti[k]; s.pkt = this.stier.find(e => e.sti[0].join() === q[0].join())?.pkt || this.r.naermest(...q[0]); this.stier.push(s); } }
  /** Starter et bestemt oppdrag, eller det neste i en blandet rekke. Nye oppdrag kommer først, så pizza. */
  start(id) {
    if (!id && this.nye.length) id = this.nye.shift(); this.nye = this.nye.filter(k => k !== id);
    if (!id) { if (!this.ko.length) { { const T = this.tungt?.her, naer = T && Math.hypot(T.x - this.fys.x, T.z - this.fys.z) < 900; this.ko = Object.keys(OPPDRAG).filter(k => k !== this.id && !OPPDRAG[k].egen && (OPPDRAG[k].plog ? Math.hypot(PLASS[0] - this.fys.x, PLASS[1] - this.fys.z) < 800 : k === 'malm' ? Math.hypot(LOKF[1] - this.fys.x, LOKF[2] - this.fys.z) < 1500 : naer || OPPDRAG[k].slag !== 'tung') && (this.id || k !== 'pizza')); } for (let i = this.ko.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.ko[i], this.ko[j]] = [this.ko[j], this.ko[i]]; } if (!this.id) this.ko.unshift('pizza'); } id = this.ko.shift(); if (id === 'skrens' && !this.fys.K.drift) id = this.ko.shift() || 'pizza'; } else this.ko = this.ko.filter(k => k !== id);
    this.stopp(); this.id = id; const o = this.o = OPPDRAG[id]; this.steg = 0; this.sek = 0; this.smell = 0; this.stot = 0; this.beste = 0; this.kjort = 0; this.px = null; this.vent = 0; this.naer = 0; this.intro = null; this.nr = 0; this.venter = 0; this.innom = null; this.igang = false; this.gjest = null; if (!this.fast) this.nyStart?.(id);
    if (o.slag) { this[o.slag](); return; }
    if (o.maal) { this.tittel = id === 'skrens' ? 'Få ' + tall(o.maal) + ' poeng i én skrens' : 'Kjør 1 km uten å krasje'; return; }
    const h = this.fast?.fra || this.s[Array.isArray(o.hent) ? v(o.hent.filter(k => Math.hypot(this.s[k][1] - this.fys.x, this.s[k][2] - this.fys.z) > 60)) : o.hent]; this.fra = h; if (this.fast?.til) this.til = this.fast.til; else if (o.til) { const L = (Array.isArray(o.til) ? o.til : [o.til]).filter(k => this.s[k] !== h); this.til = this.s[v(L)]; } else { const L = this.g.filter(q => { const d = Math.hypot(q[1] - h[1], q[2] - h[2]); return d > 280 && d < 900; }); this.til = v(L); this.til.pkt ||= this.r.naermest(this.til[1], this.til[2]); }
    this.intro = o.intro || null; this.settMaal(h, o.h.endsWith(' ') ? o.h + h[0] : o.h); if (o.folk) this.hentGjest(h);
  }
  /** Tar opp et oppdrag igjen etter at spillet har stoppet: fram til samme trinn, med ny tidsfrist. */
  gjenoppta(id, nr, steg, x) { if (!OPPDRAG[id]) return; const S = k => k?.[0] === 's' ? this.s[k.slice(1)] : k?.[0] === 'g' ? this.g[+k.slice(1)] : null, til = S(x?.til), fra = S(x?.fra); if (til) til.pkt ||= this.r.naermest(til[1], til[2]); this.fast = { til, fra, plan: x?.plan?.every?.(k => INNE[k] || AEREND[k]) ? x.plan : null }; try { this.start(id); } finally { this.fast = null; } if (!this.o.maal && this.o.slag !== 'leit') for (let i = 0; i < 8 && this.o && (this.nr < nr || this.steg < steg); i++) this.framme(); this.intro = null; this.holdIntro = false; if (this.o?.slag === 'malm' && x?.tog > 0) Object.assign(this.tog, { s: Math.min(x.tog, MALM.stopp - .2), v: x.tog > MALM.stopp - 60 ? 0 : MALM.fart }); if (x?.sek > 0 && this.sek > 0) this.sek = x.sek; if (this.o?.plog && typeof x?.sno === 'string') { const s = x.sno; this.iGata = s.includes('1'); this.broyt.klargjor().then(() => { if (this.o?.plog) this.startSno(s); }); } if (this.o?.slag === 'tung' && Number.isFinite(x?.hel)) { this.hel = kl(x.hel, 0, 100); this.brudd = [88, 66, 43, 20].filter(v => this.hel < v).length; } }
  /** Det som trengs for å fortsette samme oppdrag etter at siden er lastet på nytt: hvor langt det er kommet, og stedene som ble trukket. */
  lagret() { if (!this.o) return null; const K = q => { if (!q) return null; const k = Object.keys(this.s).find(k => this.s[k] === q), i = this.g.indexOf(q); return k ? 's' + k : i >= 0 ? 'g' + i : null; }; return [this.id, this.nr, this.steg, { til: K(this.til), fra: K(this.fra), plan: this.o.slag === 'aerend' ? this.plan : null, sek: Math.round(this.sek), tog: this.o.slag === 'malm' && this.nr ? Math.round(this.tog.s) : undefined, hel: this.o.skjor && this.nr === 2 ? Math.round(this.hel) : undefined, sno: this.o.plog && this.broyt.paa ? this.broyt.lagret() : undefined }]; }
  avst(s) { return Math.hypot(s[1] - this.fys.x, s[2] - this.fys.z); }
  /** Oppdrag i flere trinn: kjør til et sted, gå inn, gjør noe der, kjør videre. */
  trinn() { this.H = new HOYTID[this.o.hoytid](this); this.nr = -1; this.intro = this.o.intro; if (this.o.rolig) this.gp?.skjul(); this.nesteTrinn(); }
  nesteTrinn() { const q = this.tr = this.o.trinn[++this.nr]; this.settMaal(this.s[q.sted], q.t, q.lever || 0); if (q.folk) this.person = this.nyPerson(this.s[q.sted]); if (q.frist) this.sek = 45 + (this.vei?.L ?? 900) / 8; }
  get fristTekst() { return this.sek > 0 ? this.o.frist + '\u00a0' + tid(this.sek) : this.o.sent; }
  /** Høytiden bestemmer teksten når spilleren er i kirken eller ved graven. */
  get iHoytid() { const H = this.H, f = this.fot; return H && f?.ute && (f.inne ? !!H.rom && !H.ute : H.ute && H.fase < 11) ? H : null; }
  /** Festen: kjør til klubbhuset, gå inn og dans. Resultatet (dans) settes av rommet når dansen er over. */
  fest() { this.intro = this.o.intro; this.dans = null; this.settMaal(this.s.fest, 'Kjør til festen i Elvegata 3', 0); }
  /** Malmtoget: 0 vekk lokføreren med hornet og vent til han sitter i bilen, 1 kjør om kapp til plattformen. */
  malm() { this.intro = this.o.intro; this.tutet = this.kanTute = this.sen = 0; this.tog.regi = 'malm'; this.settMaal(this.s.lokf, 'Hent lokføreren på Selfors', 0); }
  /** Spilleren tuter utenfor huset. Andre gang våkner han, og toget er på vei. */
  tut() {
    this.kanTute = 0; this.tutet++; if (this.tutet === 1) { this.tutT = 2.6; if (!this.tog.paa || this.tog.dir < 0 || this.tog.s > MALM.vent) this.tog.start(MALM.fra, MALM.fart, { maal: MALM.fart }); this.tog.stopp = MALM.vent; return { type: 'beskjed', tekst: '«Fem minutta te …»' }; } this.tutT = 3.2; return { type: 'beskjed', tekst: '«Æ kjem! Æ finn ikkje buksa!»' };
  }
  malmSteg(dt) {
    const f = this.fys, T = this.tog, m = this.maal, d = Math.hypot(m.x - f.x, m.z - f.z), P = this.person, F = this.folk.folk; if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); }
    if (!this.nr) {
      if (T.paa && !this.tutet && T.avstander(f.x, f.z).vogn > 380 && T.avstander(f.x, f.z).lok > 380) T.bort(); const her = d < 11 && Math.abs(f.fart) < 1 && !this.fot?.ute; this.vekker = her && this.tutet > 0; if (this.tutT > 0) { this.tutT -= dt; if (this.tutT > 0) return null; } this.kanTute = her && this.tutet < 2; if (this.tutet < 2) return null;
      if (!P) { const q = this.person = this.nyPerson(this.s.lokf); Object.assign(q, { x: HUSDOR[0], z: HUSDOR[1], y: this.folk.ter.topp(...HUSDOR), yaw: 0, lop: 3.3, J: [.95, .27, .02], B: [.72, .70, .64], L: [.95, .27, .02] }); F.unshift(q); return null; }
      const s = Math.sin(f.yaw), c = Math.cos(f.yaw), b = this.tungt?.aktiv ? 1.75 : 1.35, k = (P.x - f.x) * c - (P.z - f.z) * s >= 0 ? 1 : -1; P.fast = her ? [f.x + c * b * k, f.z - s * b * k] : [LOKF[4], LOKF[5]]; if (F.indexOf(P) < 0) F.unshift(P); if (!her || Math.hypot(P.x - P.fast[0], P.z - P.fast[1]) > .62) return null; return this.framme();
    }
    if (!this.sen && T.staar > .3 && T.igjen(MALM.stopp) < 2) { this.sen = 1; return { type: 'beskjed', tekst: 'Toget var først framme. Nå står det og venter på dere!' }; }
    this.naer = d < 8.5 && Math.abs(f.fart) < 2.6 ? this.naer + dt : 0; if (this.naer < .3) return null; this.naer = 0; return this.framme();
  }
  malmFramme() {
    const o = this.o, f = this.fys, T = this.tog, F = this.folk.folk, P = this.person; if (!this.nr) { const i = F.indexOf(P); if (i >= 0) F.splice(i, 1); this.person = null; this.kanTute = this.vekker = 0; this.nr = 1; if (!T.paa) T.start(MALM.vent - 40, MALM.fart); T.maal = MALM.fart; T.stopp = MALM.stopp; T.hendelser.push('horn'); this.settMaal(this.s.perr, 'Kjør til plattformen på Mo stasjon', 1); this.lopL = [3360, MALM.stopp - 690]; return { type: 'hentet', tekst: '«Der går toget! Kom dæ te stasjonen før det!»', dor: 1 }; }
    const ok = !this.sen, q = this.nyPerson(this.s.perr), s = Math.sin(f.yaw), c = Math.cos(f.yaw), D = T.plattform(MALM.stopp - 3, 2.95), k = (D.x - f.x) * c - (D.z - f.z) * s >= 0 ? 1 : -1; Object.assign(q, { x: f.x + c * 1.6 * k, z: f.z - s * 1.6 * k, fast: [D.x, D.z], lop: 3.1, J: [.95, .27, .02], B: [.72, .70, .64], L: [.95, .27, .02] }); q.y = this.folk.ter.topp(q.x, q.z); F.unshift(q); T.mannskap = q; this.person = q; return { ...this.ferdig(ok ? o.ok : o.nei, ok ? o.poeng : o.poeng / 2, 0, ok), dor: 1 };
  }
  get malmTekst() { const d = this.avstand, t = this.tog.igjen(MALM.stopp); if (!this.nr) return d > 26 ? meter(d) : this.fot?.ute ? 'Du må komme med bilen' : this.tutet > 1 ? 'Vent, han er på vei' : this.tutT > 0 ? 'Han sover ennå' : this.kanTute ? 'Tut på han!' : 'Stopp i ringen'; return d < 20 && !this.fot?.ute ? 'Stopp i ringen' : 'Du\u00a0' + meter(d) + ' · ' + (this.sen ? 'Toget venter' : 'Toget\u00a0' + meter(Math.max(0, t))); }
  /** Kappløpet: hvor langt spilleren og toget er kommet, fra 0 til 1. */
  get lop() { if (this.o?.slag !== 'malm' || !this.nr) return null; return [kl(1 - this.avstand / this.lopL[0], 0, 1), kl(1 - this.tog.igjen(MALM.stopp) / this.lopL[1], 0, 1)]; }
  /** Truls er borte: 0 hent første ledetråd på festen, 1 finn skjerfet på brua, 2 spør på bensinstasjonen, 3 finn huset og vekk ham, 4 kjør ham til Pizzabakeren. */
  savnet() { this.intro = this.o.intro; this.nesteLed(); }
  nesteLed() { const q = LEDETRAAD[this.nr], s = this.s[q.sted]; this.leitT = 0; this.dF = null; this.dV = 0; this.prat = 0; this.pratM = 0; this.naer = 0; if (this.nr === 0 || this.nr === 2) this.person = this.nyPerson(s); if (q.hjelp) this.settMaal(s, q.t, this.nr === 4 ? 1 : 0); else { this.maal = this.vei = null; this.tittel = q.t; } }
  bort(P) { const F = this.folk.folk, i = F.indexOf(P); if (i >= 0) F.splice(i, 1); }
  savnetSteg(dt) {
    const f = this.fys, F = this.folk, fot = this.fot, P = this.P, q = LEDETRAAD[this.nr], s = this.s[q.sted], d = Math.hypot(s[1] - P.x, s[2] - P.z), p = this.person; if (fot?.inne) return null;
    if (p && !p.borte) { const i = F.folk.indexOf(p), n = Math.hypot(p.fast[0] - f.x, p.fast[1] - f.z); if (i < 0 && n < 100) F.folk.unshift(p); else if (i >= 0 && n > 120) F.folk.splice(i, 1); } else if (p) this.person = this.nyPerson(this.pSted);
    if (!this.maal) { if (this.igang) this.leitT += dt; if (this.dF === null || (this.T += dt) > 1) { this.T = 0; const a = this.r.naermest(P.x, P.z), L = (this.r.finn(a, s.pkt)?.L ?? d) + a.d; this.dV = this.dF === null ? 0 : L - this.dF; this.dF = L; } if (this.dF < 160 || d < 120 && this.dF < 320) this.settMaal(s, q.t, 0); else if (this.leitT > 30) { this.settMaal(s, q.t, 0); return { type: 'beskjed', tekst: 'Litt hjelp: følg den blå streken på kartet.' }; } return null; }
    if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); }
    if (this.nr === 1) return d < 9 ? this.framme() : null;
    if (this.nr === 3) { this.parkert = d < 16 && Math.abs(f.fart) < .8 && !fot?.ute; this.folgTruls(); return null; }   // her må spilleren inn og vekke ham
    if (this.nr === 4) { this.pratM += Math.abs(f.fart) * dt; if (this.stot === 1.2 && !this.sagtAu) { this.sagtAu = 1; return { type: 'beskjed', tekst: '«Au! Det va tryggere på sofaen!»' }; } const k = [70, 260][this.prat]; if (this.pratM > k && d > 90) return { type: 'beskjed', tekst: IBILEN[this.prat++] }; }
    const e = Math.hypot(s[1] - f.x, s[2] - f.z); this.naer = e < 9 && Math.abs(f.fart) < 2.6 ? this.naer + dt : 0; return this.naer < .3 ? null : this.framme();
  }
  /** Truls går bak spilleren fra huset til bilen. */
  folgTruls() {
    const fot = this.fot, T = this.truls, med = fot?.ute && fot.har === 'truls'; if (!med) { if (T) { this.bort(T); this.truls = null; } return; }
    const q = fot.q; if (!T) { const D = this.dor; this.truls = Object.assign(this.nyPerson([0, 0, 0, D.yaw, D.x + D.nx * .2, D.z + D.nz * .2]), TRULS_UTE, { lop: 3.5, taus: 1, h: .97 }); this.folk.folk.unshift(this.truls); return; }
    if (this.folk.folk.indexOf(T) < 0) this.folk.folk.unshift(T); T.borte = 0; if (Math.hypot(T.x - q.x, T.z - q.z) > 18) { T.x = q.x - Math.sin(q.yaw) * 1.4; T.z = q.z - Math.cos(q.yaw) * 1.4; } const a = Math.atan2(T.x - q.x, T.z - q.z); T.fast = [q.x + Math.sin(a) * .95, q.z + Math.cos(a) * .95];
  }
  savnetFramme() {
    const o = this.o, n = this.nr, f = this.fys; if (n === 4) { const q = this.nyPerson(this.s.pizza), s = Math.sin(f.yaw), c = Math.cos(f.yaw), D = this.fot.dorer.find(d => d.id === 'pizza'), k = (D.x - f.x) * c - (D.z - f.z) * s >= 0 ? 1 : -1; Object.assign(q, TRULS_UTE, { x: f.x + c * 1.6 * k, z: f.z - s * 1.6 * k, fast: [D.x, D.z], lop: 1.9, taus: 1, inn: 1, h: .97 }); q.y = this.folk.ter.topp(q.x, q.z); this.folk.folk.unshift(q); this.person = q; return { ...this.ferdig(o.ok, o.poeng), dor: 1 }; }
    if (this.person) { if (n) this.bort(this.person); else this.gamle.push(this.person); this.person = null; } if (this.truls) { this.bort(this.truls); this.truls = null; } this.sagtAu = 0; this.nr++; this.nesteLed(); const q = LEDETRAAD[this.nr]; return { type: n ? 'del' : 'beskjed', tekst: q.fikk, poeng: q.poeng };
  }
  /** Hvor langt det er igjen langs veien til neste ledetråd, og om det går riktig vei. */
  get spor() { const d = this.dF ?? 999; return (d < 250 ? 'Varmt!' : d < 500 ? 'Lunkent' : d < 900 ? 'Kaldt' : 'Iskaldt') + (this.dV < -2 ? ' · Du nærmer deg' : this.dV > 2 ? ' · Feil vei' : ''); }
  /** Den som sitter på i bilen nå: fargene til figuren, eller null. */
  get passasjer() { const o = this.o; if (!o) return null; if (o.slag === 'savnet') return this.nr === 4 ? TRULS_UTE : null; if (o.slag === 'malm') return this.nr ? MALMKLAER : null; return o.folk && this.steg && !this.venter ? this.gjest : null; }
  /** En tilfeldig gate å levere i, 280–900 m fra stedet. */
  hjem(h) { const L = this.g.filter(q => { const d = Math.hypot(q[1] - h[1], q[2] - h[2]); return d > 280 && d < 900; }), t = v(L); t.pkt ||= this.r.naermest(t[1], t[2]); return t; }
  /** Fire ærend, men spilleren får bare vite om ett om gangen. De to i midten er tilfeldige, høyst ett av dem langt unna. Den korteste av tre trukne turer velges. */
  aerend() {
    const L = (a, b) => this.r.finn(a.pkt, b.pkt)?.L ?? 1e9, S = k => this.s[k], tur = () => { const N = stokk(['museum', 'stasjon', 'kino', 'bibliotek']), [F] = stokk(['bakeri', 'circlek', 'hallen']), [a, b] = stokk([N[0], N[1], F]), en = L(S('prix'), S(a)) + L(S(a), S(b)) + L(S(b), S('prix')), to = L(S('prix'), S(b)) + L(S(b), S(a)) + L(S(a), S('prix')); return en < to ? [en, a, b] : [to, b, a]; };
    const [, a, b] = [tur(), tur(), tur()].sort((p, q) => p[0] - q[0])[0]; this.plan = this.fast?.plan || ['prix', a, b, 'bytte']; this.til = this.fast?.til || this.hjem(S('prix')); this.sek = 40; this.intro = AEREND.prix[1]; this.nesteAerend();
  }
  nesteAerend() { const k = this.plan[this.nr]; this.settMaal(k ? this.s[k === 'bytte' ? 'prix' : k] : this.til, k ? AEREND[k][0] : 'Kjør hjem til ' + this.til[0]); this.sek = Math.max(0, this.sek) + 25 + (this.vei?.L ?? 600) / 7 + (INNE[k] ? 75 : 0); }
  taxi() { const o = this.o, h = this.fast?.fra || this.s[v(o.hent.filter(k => this.avst(this.s[k]) > 60))]; this.fra = h; this.til = this.fast?.til || this.hjem(h); this.omveier = 2; this.brukt = new Set(Object.keys(OMVEI).filter(k => this.s[k] === h)); this.settMaal(h, o.h + h[0]); this.hentGjest(h); }
  /** Lastebilen: 0 hent den, 1 last under krana, 2 kjør lasten fram og loss. «tungt» er js/tungt.js. klar: bilen er lastet på forhånd hvis den står i lageret. */
  tung() { const o = this.o, T = this.tungt, i = this.iTung; this.nr = 0; this.borte = null; this.hel = 100; this.fare = 0; this.brudd = 0; T.avbryt(); if (o.plog) { T.tilBroyting(); this.intro = o.intro[i ? 1 : 0]; this.varsel = 0; this.iGata = false; this.broyt?.klargjor?.().then(() => { if (this.o === o && !this.broyt.paa) this.startSno(); }); this.nesteTung(); return; } T.til = o.til; T.velg(o.gods); if (o.klar && !T.aktiv && !this.fast) { T.hjem(); T.settLast(true); } this.intro = o.intro[i ? 1 : 0]; this.nesteTung(); }
  get iTung() { return this.tungt.aktiv && !this.fot?.ute; }
  nesteTung() { const o = this.o; if (!this.nr && this.iTung) this.nr = o.plog ? 2 : 1; if (o.plog) { if (!(this.sek > 0) && this.nr === 2 && !this.iGata) this.sek = BROYTID; this.tungMaal(); return; } this.tungMaal(); if (this.nr === 2 && o.frist) this.sek = o.skjor ? 170 + (this.vei?.L ?? 3300) / 7 : 75 + (this.vei?.L ?? 4200) / 9; }
  /** Er spilleren ute av lastebilen, er målet lastebilen selv. */
  tungMaal() {
    this.borte = !this.iTung; const n = this.nr, o = this.o; if (n && !this.borte && o.plog) { this.broytMaal(); return; } if (n && !this.borte) { this.settMaal(this.s[n === 1 ? 'lager' : o.til], n === 1 ? 'Kjør inn under krana' : o.l, n === 1 ? 0 : 1); return; }
    const p = this.tungt.her, s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = p.x - c * 4.8 + s * 2.4, z = p.z + s * 4.8 + c * 2.4, k = this.nabosti(x, z), a = this.r.naermest(x, z); this.settMaal(k && k.d < a.d ? { 1: x, 2: z, pkt: k.s.pkt, sti: [...k.s.sti.slice(0, k.i + 1), k.p, [x, z]] } : { 1: x, 2: z, pkt: a }, o.plog ? n ? 'Gå tilbake til brøytebilen' : 'Hent brøytebilen ved Kirkegata' : n ? 'Gå tilbake til lastebilen' : 'Hent lastebilen i industriparken', 0);
  }
  /** Nærmeste punkt på stiene utenfor veinettet. */
  nabosti(x, z) { let b = null; for (const s of this.stier) for (let i = 0, q = s.sti; i < q.length - 1; i++) { const dx = q[i + 1][0] - q[i][0], dz = q[i + 1][1] - q[i][1], t = kl(((x - q[i][0]) * dx + (z - q[i][1]) * dz) / (dx * dx + dz * dz), 0, 1), p = [q[i][0] + dx * t, q[i][1] + dz * t], d = Math.hypot(x - p[0], z - p[1]); if (!b || d < b.d) b = { s, d, i, p }; } return b; }
  tungSteg(dt, ur) {
    const f = this.fys, T = this.tungt, o = this.o; if (T.laast) return null; if (this.nr === 2 && o.frist && (!o.plog || this.iGata)) this.sek -= ur; if (!this.nr && this.iTung) return this.framme(); if (this.borte === this.iTung) this.tungMaal(); if (o.plog && this.nr === 2 && this.iTung) return this.plogSteg(dt); if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); } this.skjev = false; if (!this.iTung) return null;
    if (this.nr === 2 && o.skjor) { const q = this.skjorSteg(dt); if (q) return q; } if (this.nr === 2 && o.til === 'rampe') return this.ryggSteg(dt);
    const s = this.s[this.nr === 1 ? 'lager' : o.til], d = Math.hypot(s[1] - f.x, s[2] - f.z), torg = this.nr === 2 && o.til === 'torg'; if (d > (torg ? 3.4 : 5) || Math.abs(f.fart) > .5) { this.naer = 0; return null; } if (this.nr === 1 && Math.abs(Math.sin(f.yaw - s[3])) > .5 || torg && Math.abs(Math.sin(f.yaw - s[3])) > .42) { this.skjev = true; return null; } if ((this.naer += dt) > .35) { this.naer = 0; T.start(this.nr === 1 ? 'lager' : o.til); return { type: 'lofter', tekst: this.nr === 1 ? o.laster : o.losser }; } return null;
  }
  /** Nysnøen legges når vakta begynner, og trafikken holdes unna til den er over. lagret: rutene som alt var brøytet. */
  startSno(lagret) { const B = this.broyt; B.start(lagret); this.stengt?.((x, z) => B.naer(x, z)); this.varsel = Math.floor(B.andel * 4); if (this.nr === 2 && !this.borte) this.broytMaal(); }
  /** Målet er neste rute som gjenstår. Er den nær, viser pila rett dit. */
  broytMaal() { const B = this.broyt, c = B.paa && B.neste(this.fys), f = this.fys; if (!c) { const p = B.inngang; this.settMaal({ 1: p[0], 2: p[1], pkt: this.r.naermest(...p) }, 'Kjør til sentrum', 1); return; } const d = Math.hypot(c.x - f.x, c.z - f.z), m = { x: c.x, z: c.z, lever: 1, liten: d < 90 ? 1 : 0, rute: 1 }; this.tittel = 'Brøyt gatene i sentrum'; if (m.liten) { this.maal = m; this.vei = null; } else if (!this.vei || (this.Tv = (this.Tv || 0) + 1) > 3) { this.Tv = 0; this.settMaal({ 1: c.x, 2: c.z, pkt: this.r.naermest(c.x, c.z) }, this.tittel, 1); } }
  plogSteg(dt) {
    const B = this.broyt, f = this.fys; if (!B.paa) return null; this.fare = Math.max(0, (this.fare || 0) - dt); if (B.hopp > .3 && B.mengde > .1) this.fare = 1.2; if (B.sjekk(f)) { this.iGata = true; this.T = 1; }
    if ((this.T += dt) > .5) { this.T = 0; this.broytMaal(); if (!this.iGata && B.celler.some(c => Math.hypot(c.x - f.x, c.z - f.z) < 9)) this.iGata = true; }
    if (B.andel >= BROYTKRAV) return this.tungFerdig(); const v = Math.floor(B.andel * 4); if (v > this.varsel) { this.varsel = v; return { type: 'beskjed', tekst: ['', 'En firedel er brøytet.', 'Halve sentrum er brøytet!', 'Snart ferdig. Følg pila til det som gjenstår.'][v] }; } return null;
  }
  /** Isen tåler rolig kjøring. Harde oppbremsinger, krappe svinger og støt tar av «hel», og skulpturen mister deler underveis. */
  skjorSteg(dt) {
    const f = this.fys, T = this.tungt, g = Math.hypot(T.al || 0, (T.as || 0)) + (f.sno > .14 ? Math.abs(f.fart) * .12 : 0); this.press = Math.max(g, (this.press || 0) * Math.exp(-dt * 2.5)); this.fare = Math.max(0, (this.fare || 0) - dt); this.isT = (this.isT || 0) - dt; let tap = this.isT > 0 ? 0 : Math.max(0, Math.min(g, 7) - 2.6) ** 1.4 * 1.5 * dt;
    if (f.stot > .02 && this.isT <= 0) { tap += Math.min(28, 2 + f.stot * 62); this.isT = .8; } if (tap > 0 || g > 2.35) this.fare = .9; this.hel = Math.max(0, this.hel - tap); const n = [88, 66, 43, 20].filter(v => this.hel < v).length;
    if (n > this.brudd) { this.brudd = n; T.is?.knekk(n, 1, (x, z) => this.folk.ter.topp(x, z)); return { type: 'beskjed', is: n, tekst: ['Der røk ei hånd!', 'Der røk en hel arm!', 'Der røk den andre armen!', 'Der røk hodet! Kjør videre, så setter vi på et nytt.'][n - 1] }; } if (tap > 3) return { type: 'stille', is: .5 }; return null;
  }
  /** Rampa: bakenden skal helt inn til støtputene, rett og midt på. */
  ryggSteg(dt) {
    const f = this.fys, T = this.tungt, m = T.sone; this.skjev = false; if (!m) { this.naer = 0; return null; } const inne = m.gap < .5 && Math.abs(m.side) < 1.15 && Math.abs(m.vink) < .2; if (m.gap < .5 && !inne) this.skjev = true; if (!inne || Math.abs(f.fart) > .25) { this.naer = 0; return null; } if ((this.naer += dt) < .45) return null; this.naer = 0; this.maalt = [Math.round(Math.abs(m.side) * 100), Math.round(Math.abs(m.vink) * 57.3)]; T.start('rampe'); return { type: 'lofter', tekst: this.o.losser };
  }
  get tungTekst() {
    const T = this.tungt, o = this.o, ur = this.nr === 2 && o.frist ? ' · ' + (this.sek > 0 ? o.frist + '\u00a0' + tid(this.sek) : o.sent) : '', hel = this.nr === 2 && o.skjor ? ' · ' + Math.round(this.hel) + '\u00a0% hel' : ''; if (T.laast) return this.nr === 1 ? 'Vent mens krana laster' : o.til === 'kai' ? 'Vent mens skipskrana losser' : 'Vent mens trucken losser'; const d = this.avstand;
    if (this.borte) { const e = Math.hypot(T.her.x - this.P.x, T.her.z - this.P.z); return e < 17 ? this.fot?.ute ? 'Gå bort til førerhuset' : Math.abs(this.fys.fart) < 1 ? 'Gå ut av bilen' : 'Stopp i ringen' : meter(d) + ur; }
    if (o.plog) return !this.broyt.paa ? meter(d) : this.fare > 0 ? 'For fort! Skjæret hopper over snøen' : (this.iGata ? '' : meter(d) + ' · ') + Math.floor(Math.min(1, this.broyt.andel / BROYTKRAV) * 100) + '\u00a0% brøytet' + ur;
    if (T.sone && !T.sone.etter) { const m = T.sone, c = Math.round(Math.abs(m.side) * 10) * 10; return this.skjev ? 'For skjevt. Kjør fram og prøv igjen' : (m.gap < 1 ? 'Snart inne' : Math.round(m.gap) + '\u00a0m igjen') + ' · ' + (c < 20 ? 'midt på' : c + '\u00a0cm for langt til ' + (m.side > 0 ? 'venstre' : 'høyre')); }
    return (d < 26 ? this.skjev ? this.nr === 1 ? 'Rett opp bilen, så den peker mot ringen fra porten' : 'Rett opp bilen, så den står langs gata' : 'Stopp i ringen' : meter(d)) + hel + ur;
  }
  /** Overskriften når lastebilen er ved rampa. */
  get tungTittel() { return this.tungt.sone && !this.tungt.sone.etter ? 'Rygg inn til porten' : this.tittel; }
  /** Midt på veien hjem finner kunden på noe nytt, blant de nærmeste stedene som ikke er brukt. */
  nyOmvei() { const L = Object.keys(OMVEI).filter(k => !this.brukt.has(k) && this.avst(this.s[k]) > 150).sort((a, b) => this.avst(this.s[a]) - this.avst(this.s[b])).slice(0, 5), her = this.r.naermest(this.fys.x, this.fys.z), vei = Object.fromEntries(L.map(k => [k, this.r.finn(her, this.s[k].pkt)?.L ?? 1e9])); L.sort((a, b) => vei[a] - vei[b]).splice(2); const k = this.innom = v(L); this.brukt.add(k); this.omveier--; this.settMaal(this.s[k], OMVEI[k][0], 0); return { type: 'beskjed', tekst: OMVEI[k][1] }; }
  motHjem() { this.settMaal(this.til, 'Kjør kunden hjem til ' + this.til[0]); this.siden = 0; this.trigg = Math.min(170, (this.vei?.L ?? 400) * .35); }
  get tips() { return Math.max(0, Math.round((2000 - 3 * this.sek - 100 * this.smell) / 10) * 10); }
  leit() { if (this.tatt.size >= Object.keys(this.ting).length) { this.steg = 1; this.settMaal(this.s.havmann, 'Kjør tingene til Havmannen'); return; } this.levert = false; this.intro = this.tatt.size ? 'Fortsett letingen. ' + this.tatt.size + ' av 5 er funnet.' : 'Havmannen har mistet fem ting i byen. Finn dem!'; this.nesteTing(); }
  nesteTing() { const f = this.P, L = Object.keys(this.ting).filter(k => !this.tatt.has(k)), d = k => Math.hypot(this.ting[k][4] - f.x, this.ting[k][5] - f.z); this.leter = L.sort((a, b) => d(a) - d(b))[0]; this.maal = this.vei = null; this.leitT = 0; this.tittel = MISTET[this.leter][0]; }
  visTing() { const q = this.ting[this.leter]; this.maal = { x: q[4], z: q[5], pkt: q.pkt, lever: 0 }; this.T = 0; this.finnVei(); }
  leitSteg(dt) {
    const f = this.P, T = this.ting; for (const k in T) if (!this.tatt.has(k) && Math.hypot(T[k][4] - f.x, T[k][5] - f.z) < 8.5) { this.tatt.add(k); const n = this.tatt.size, N = Object.keys(T).length; if (n < N) { if (k === this.leter) this.nesteTing(); } else { this.steg = 1; this.settMaal(this.s.havmann, 'Kjør tingene til Havmannen'); } return { type: 'del', tekst: MISTET[k][1] + ' ' + n + ' av ' + N + '.', poeng: 500 }; }
    this.leitT += dt; const q = T[this.leter], d = Math.hypot(q[4] - f.x, q[5] - f.z); if (this.maal) { if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); } return null; }
    if (d < 110) { this.visTing(); return null; } if (this.leitT > 40) { this.visTing(); return { type: 'beskjed', tekst: 'Litt hjelp: følg den blå streken på kartet.' }; } return null;
  }
  get varme() { const q = this.ting[this.leter], f = this.P, d = Math.hypot(q[4] - f.x, q[5] - f.z); return d < 200 ? 'Varmt!' : d < 420 ? 'Lunkent' : d < 750 ? 'Kaldt' : 'Iskaldt'; }
  /** Stedet spilleren ser fra: bilen, eller spilleren selv til fots. */
  get P() { const f = this.fot; return f?.ute ? { x: f.q.x, z: f.q.z, yaw: f.kYaw } : this.fys; }
  /** Holder spilleren på med steget til fots? Bare i riktig hus, med noe i hendene, eller i nærheten av døra. Ellers gjelder kjøringen. */
  get tilFots() { const f = this.fot; if (!f?.ute || !this.dorId) return false; if (f.inne) return this.hus === this.dorId; if (f.har) return true; const d = this.dor; return Math.hypot(f.q.x - d.x, f.q.z - d.z) < 80; }
  /** Døra spilleren må inn for å hente noe til oppdraget, ellers null. */
  get dorId() { return this.inne?.dor || null; }
  /** Beskrivelsen fra INNE av det som skal gjøres til fots i dette steget, ellers null. */
  get inne() { const o = this.o; if (!o || this.steg) return null; if (o.slag === 'trinn') { const i = this.tr.inne; return i && !this.H.ute ? { ...i, med: this.H.fase ? null : i.med } : null; } if (o.slag === 'savnet') return this.nr === 3 && this.maal ? INNE.savnet : null; return INNE[o.slag === 'aerend' ? this.plan[this.nr] : o.inne] || null; }
  get dor() { return this.fot.dorer.find(d => d.id === this.dorId); }
  /** Spilleren har det som skulle hentes, og kan ta det med til bilen. */
  get harMed() { return this.tilFots && !!this.inne.gir && this.fot.har === this.inne.gir; }
  /** Det pila peker mot nå. Til fots er det døra, og deretter bilen. */
  get mal() { const m = this.maal, f = this.fot; if (this.iHoytid) { const h = this.H.mal; return h?.skjult ? null : h; } if (!m || !this.tilFots) return m; if (f.inne) return null; return this.harMed ? { x: this.fys.x, z: this.fys.z, lever: 1, liten: 1, bil: 1 } : { x: this.dor.x, z: this.dor.z, lever: 0, liten: 1 }; }
  get overskrift() { const f = this.fot, i = this.inne, h = this.iHoytid; if (h) return h.hud?.[0] ?? this.tittel; if (this.H?.ute && this.H.fase < 11) return 'Gå tilbake til graven'; if (this.o?.slag === 'tung') return this.tungTittel; if (!this.tilFots) return this.parkert ? i.park : this.tittel; return f.inne ? this.harMed ? i.ut : f.har && f.har === i.vil ? i.betal : i.rom : this.harMed ? i.bil : i.inn; }
  settMaal(s, t, lever = this.steg) { this.maal = { x: s[1], z: s[2], pkt: s.pkt, sti: s.sti, via: s.via, lever }; this.tittel = t; this.T = 0; this.finnVei(); }
  stopp() { if (this.o?.slag === 'malm') { this.kanTute = this.vekker = 0; this.tog.fri(); } if (this.o?.slag === 'tung') this.tungt.avbryt(); if (this.o?.plog) this.stengt?.(null); if (this.H) { this.H.slutt(); this.H = null; if (this.o?.rolig) this.gp?.skjul(); } this.tr = null; this.parkert = false; if (this.truls) { this.bort(this.truls); this.truls = null; } if (this.fot) this.fot.har = null; if (this.person) this.gamle.push(this.person); this.person = null; this.id = this.o = this.maal = this.vei = null; this.last = this.intro = this.innom = null; this.venter = 0; this.tittel = ''; }
  /** En som står og venter ved veikanten. Hopper unna bilen som alle andre. */
  nyPerson(s) { this.pSted = s; const F = this.folk, J = [[.62, .05, .04], [.10, .24, .55], [.62, .42, .05], [.10, .38, .22], [.55, .12, .35]]; return { fast: [s[4], s[5]], x: s[4], z: s[5], y: F.ter.topp(s[4], s[5]), yaw: s[3], v: 0, v0: 1.4, vx: 0, vz: 0, fase: 0, A: 0, vink: 0, pause: 0, vent: 0, flukt: 0, sint: 0, h: .95 + Math.random() * .1, br: 1, J: v(J), B: [.03, .035, .05], L: v(J), S: .5 + Math.random() * .5, re: 0, ...(this.o?.folk && this.gjest) }; }
  /** Passasjeren har samme klær ved veikanten, i bilen og når turen er over. */
  hentGjest(s) { const q = this.person = this.nyPerson(s); this.gjest = { J: q.J, B: q.B, L: q.L, S: q.S, h: q.h }; }
  finnVei() {
    const f = this.P, m = this.maal; if (!m) return; const a = this.r.naermest(f.x, f.z), n = this.nabosti(f.x, f.z), L = p => p.reduce((s, b, i) => i ? s + Math.hypot(b[0] - p[i - 1][0], b[1] - p[i - 1][1]) : 0, 0), paa = n && n.d < a.d ? n : null; this.avvei = paa ? n.d : a.d;
    const post = m.sti || []; if (paa && m.sti && m.pkt === paa.s.pkt) {   // start og mål på stier med felles begynnelse: følg stien, og snu der de skiller lag
      const q = paa.s.sti; let c = 0; while (c + 1 < q.length && c + 1 < post.length && q[c + 1][0] === post[c + 1][0] && q[c + 1][1] === post[c + 1][1]) c++;
      let p; if (paa.i < c) { const a = post.length > c + 1 || post.length - 1 > paa.i; p = a ? [paa.p, ...post.slice(paa.i + 1)] : [paa.p]; } else { let b = null; for (let i = c; i < post.length - 1; i++) { const dx = post[i + 1][0] - post[i][0], dz = post[i + 1][1] - post[i][1], t = kl(((f.x - post[i][0]) * dx + (f.z - post[i][1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = [post[i][0] + dx * t, post[i][1] + dz * t], d = Math.hypot(f.x - e[0], f.z - e[1]); if (!b || d < b.d) b = { d, i, e }; }
        p = b && b.d <= paa.d + .5 ? [b.e, ...post.slice(b.i + 1)] : [paa.p, ...q.slice(c, paa.i + 1).reverse(), ...post.slice(c + 1)]; }
      this.vei = { p, L: L(p) }; this.avvei = paa.d; return; }
    const q = m.via; if (q && (Math.hypot(q.x - f.x, q.z - f.z) < 60 || Math.hypot(m.x - f.x, m.z - f.z) < Math.hypot(m.x - q.x, m.z - q.z))) m.via = null;   // ruta går helst langs sporet, til det punktet er passert
    const fra = paa ? paa.s.pkt : a, dele = m.via && [this.r.finn(fra, m.via.pkt), this.r.finn(m.via.pkt, m.pkt)], pre = paa ? [paa.p, ...paa.s.sti.slice(0, paa.i + 1).reverse()] : [], v = dele?.[0] && dele[1] ? { p: [...dele[0].p, ...dele[1].p], L: dele[0].L + dele[1].L } : this.r.finn(fra, m.pkt); this.vei = v && { p: [...pre, ...v.p, ...post], L: L(pre) + v.L + L(post) };
  }
  /** Luftlinje når ruta mangler eller målet er like ved. */
  get avstand() { const f = this.P, m = this.mal, d = Math.hypot(m.x - f.x, m.z - f.z); return this.vei && !m.liten && d > 40 ? Math.max(d, this.vei.L + this.avvei) : d; }
  /** Vinkel fra bilens nese til neste punkt på ruta, positiv mot høyre. */
  get pil() { const f = this.P, m = this.mal; if (!m) return 0; let t = [m.x, m.z]; if (this.vei && !m.liten && Math.hypot(m.x - f.x, m.z - f.z) > 45) { let r = 38; const p = this.vei.p; for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (L >= r) { const k = r / L; t = [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k]; break; } r -= L; } } const a = f.yaw - Math.atan2(t[0] - f.x, t[1] - f.z); return Math.atan2(Math.sin(a), Math.cos(a)); }
  get under() {
    const o = this.o, h = this.iHoytid; if (!o) return ''; if (o.slag === 'tung') return this.tungTekst; if (o.slag === 'malm') return this.malmTekst; if (o.slag === 'savnet' && !this.maal) return this.spor; if (h) return h.hud?.[1] ?? ''; if (this.id === 'skrens' && !this.fys.K.drift) return 'Dette må du gjøre med bilen din'; if (this.id === 'skrens') return this.beste ? 'Beste forsøk: ' + tall(this.beste) : 'Trykk håndbrekket i svingen, så gass'; if (this.id === 'pent') return tall(this.kjort) + ' av 1\u00a0000 m';
    const F2 = this.tilFots && this.tr?.frist ? ' · ' + this.fristTekst : this.tilFots && o.slag === 'aerend' ? ' · ' + (this.sek > 0 ? o.frist + '\u00a0' + tid(this.sek) : o.sent) : ''; if (this.tilFots) return (this.fot.inne ? this.harMed ? 'Ut samme dør' : 'Gå til ringen på gulvet' : meter(this.avstand).replace(/^0/, '5')) + F2; if (this.parkert) return this.inne.parkU;
    if (o.slag === 'leit' && !this.steg) return (this.maal ? meter(this.avstand) : this.varme) + ' · ' + this.tatt.size + ' av 5 funnet';
    const d = this.avstand; if (o.slag === 'savnet' && this.nr === 1) return d < 30 ? 'Se på rekkverket' : meter(d); if (this.innom && this.venter) return d < 14 ? 'Kunden er straks tilbake' : 'Vent på kunden!'; if (d < 26) return this.fot?.ute ? 'Du må komme med bilen' : 'Stopp i ringen'; if (o.slag === 'aerend') return meter(d) + (this.steg ? '' : this.nr ? ' · Ærend ' + (this.nr + 1) : ' · Bare ett ærend') + ' · ' + (this.sek > 0 ? o.frist + '\u00a0' + tid(this.sek) : o.sent); if (this.tr?.frist) return meter(d) + ' · ' + this.fristTekst; if (o.slag) return meter(d) + (o.slag === 'taxi' && this.steg ? ' · Tips\u00a0' + tall(this.tips) : ''); return meter(d) + (this.steg ? ' · ' + (this.sek > 0 ? o.frist + '\u00a0' + tid(this.sek) : o.sent) : '');
  }
  /** r er siste skrensresultat. Gir {type: 'nytt'|'hentet'|'ferdig', tekst, poeng} når noe skjer. */
  oppdater(dt, r) {
    const f = this.fys, F = this.folk; for (let i = this.gamle.length - 1; i >= 0; i--) { const q = this.gamle[i]; if (q.inn && Math.hypot(q.x - q.fast[0], q.z - q.fast[1]) < .7) q.borte = 1; if (Math.hypot(q.x - f.x, q.z - f.z) > 55 || q.borte) { const n = F.folk.indexOf(q); if (n >= 0) F.folk.splice(n, 1); this.gamle.splice(i, 1); } }
    if (this.intro && !this.holdIntro) { const t = this.intro; this.intro = null; return { type: 'beskjed', tekst: t }; }
    if (this.vent > 0) { if (this.fot?.inne) { this.vent = Math.max(this.vent, 3); return null; } if (this.tungt?.aktiv) { this.vent = Math.max(this.vent, 2); return null; } if ((this.vent -= dt) > 0) return null; this.start(); return { type: 'nytt' }; } if (!this.o) return null;
    this.stot -= dt; if (f.stot > .3 && this.stot <= 0 && !(this.tungt?.sone?.gap < 1)) { this.stot = 1.2; this.smell++; if (this.id === 'pent') this.kjort = 0; }
    if (this.id === 'skrens') { if (r && r.type !== 'pagar') { this.beste = Math.max(this.beste, r.type === 'ferdig' ? r.poeng : 0); if (r.type === 'ferdig' && r.poeng >= this.o.maal) return this.ferdig('Skrensen satt!', 2000); } return null; }
    if (this.id === 'pent') { const d = this.px === null ? 0 : Math.hypot(f.x - this.px, f.z - this.pz); this.px = f.x; this.pz = f.z; if (d < 3 + Math.abs(f.fart) * dt * 2 && f.fart > 1) this.kjort += d; return this.kjort >= this.o.maal ? this.ferdig('1 km uten en eneste bulk!', 2000) : null; }
    if (this.o.slag === 'leit' && !this.steg) return this.leitSteg(dt); const g = this.o.slag;
    this.igang ||= !this.holdIntro && (Math.abs(f.fart) > 1.2 || !!this.fot?.ute); const ur = this.igang ? dt : 0;   // klokka går først når du har begynt å kjøre eller gå
    if (g === 'tung') return this.tungSteg(dt, ur); if (g === 'malm') return this.malmSteg(dt); if (g === 'savnet') return this.savnetSteg(dt); const m = this.maal, d = Math.hypot(m.x - f.x, m.z - f.z), P = this.person; if ((this.T += dt) > 1) { this.T = 0; this.finnVei(); } if (g === 'aerend' || (this.tr?.frist && !this.H.fase)) this.sek -= ur; else if (g === 'trinn') { if (this.gp && this.H.fase === 11 && Math.hypot(f.x - this.gp.x, f.z - this.gp.z) > 60) this.gp.lukk(); } else if (g === 'taxi') { if (this.steg && !this.venter) this.sek += dt; } else if (this.steg) this.sek -= ur;
    if (P && !P.borte) { const i = F.folk.indexOf(P), n = Math.hypot(P.fast[0] - f.x, P.fast[1] - f.z); if (i < 0 && n < 100) F.folk.unshift(P); else if (i >= 0 && n > 120) F.folk.splice(i, 1); } else if (P) this.person = this.nyPerson(this.pSted);
    const o = this.o; this.parkert = !!this.dorId && d < 16 && Math.abs(f.fart) < .8; if (g === 'taxi' && this.steg) {
      if (!this.innom) { this.siden += Math.abs(f.fart) * dt; if (this.omveier && this.siden > this.trigg && d > 60) return this.nyOmvei(); }
      else if (this.venter) { if (d < 14 && Math.abs(f.fart) < 1.5) this.venter -= dt; if (this.venter > 0) return null; const k = this.innom, i = F.folk.indexOf(this.person); if (i >= 0) F.folk.splice(i, 1); this.person = this.innom = null; this.venter = 0; this.motHjem(); return { type: 'beskjed', tekst: OMVEI[k][2] }; }
    }
    if (this.dorId || this.tr?.inne) return null;   // her må spilleren gå inn og hente selv
    this.naer = d < 9 && Math.abs(f.fart) < 2.6 ? this.naer + dt : 0; if (this.naer < .3) return null; this.naer = 0; return this.framme(); }
  /** Lasten eller passasjeren er i bilen (steg 0), eller framme (steg 1). */
  framme() { const o = this.o, F = this.folk; this.parkert = false; if (o.slag === 'malm') return this.malmFramme(); if (o.slag === 'savnet') return this.savnetFramme(); if (o.slag === 'fest') { const ok = !this.dans || this.dans.ok; return this.ferdig(ok ? o.ok : o.nei, ok ? o.poeng : o.poeng / 2, 0, ok); }
    if (o.slag === 'tung') {
      if (this.nr === 2) return this.tungFerdig(); this.nr = !this.nr && (o.plog || this.tungt.lastet) ? 2 : this.nr + 1; this.intro = null; this.nesteTung(); return this.nr === 1 ? { type: 'del', tekst: 'Kjør rett fram til ringen under krana.' } : { type: 'hentet', tekst: o.fikk };
    }
    if (o.slag === 'trinn') { const q = this.tr; if (this.person) { const i = F.folk.indexOf(this.person); if (i >= 0) F.folk.splice(i, 1); this.person = null; } this.last = q.last || null; if (this.nr + 1 >= o.trinn.length) { const ok = !this.H.sen; this.H = null; return this.ferdig(ok ? o.ok : o.nei, ok ? o.poeng : o.poeng / 2, 0, ok); } this.nesteTrinn(); return { type: o.rolig ? 'beskjed' : 'hentet', tekst: q.fikk || '', rolig: o.rolig }; }
    if (o.slag === 'aerend' && !this.steg) { this.last = 'pose'; this.nr++; const k = this.plan[this.nr]; if (!k) { this.steg = 1; this.person = this.nyPerson(this.til); } this.nesteAerend(); return { type: 'del', tekst: k ? AEREND[k][1] : '«Har du alt? Da kan du komme hjem!»', poeng: 300 }; }
    if (o.slag === 'aerend') return this.ferdig(this.sek > 0 ? o.ok : o.nei, this.sek > 0 ? 3000 : 1500, 0, this.sek > 0);
    if (o.slag === 'leit') { this.tatt.clear(); this.levert = true; return this.ferdig(o.ok, 5000); }
    if (o.slag === 'taxi') {
      if (this.innom) { this.venter = 3.5; this.person = this.nyPerson(this.s[this.innom]); F.folk.unshift(this.person); return { type: 'stille' }; }
      if (!this.steg) { const i = F.folk.indexOf(this.person); if (i >= 0) F.folk.splice(i, 1); this.person = null; this.steg = 1; this.sek = 0; this.smell = 0; this.motHjem(); return { type: 'beskjed', tekst: '«Rett hjem te ' + this.til[0] + ', takk!»' }; }
      const t = this.tips; this.person = this.nyPerson(this.til); F.folk.unshift(this.person); return this.ferdig(o.ok + ' Tips: ' + tall(t) + '.', 1500 + t);
    }
    if (!this.steg) { if (this.person) { const i = F.folk.indexOf(this.person); if (i >= 0) F.folk.splice(i, 1); this.person = null; } this.steg = 1; this.smell = 0; this.last = o.last || null; this.settMaal(this.til, o.l + this.til[0]); this.sek = this.frist = (o.start || 25) + (this.vei?.L ?? 600) / 9.5; if (!o.folk) this.person = this.nyPerson(this.til); return { type: 'hentet', tekst: o.fikk }; }
    const ok = this.sek > 0, trekk = Math.min(1000, this.smell * (o.skjor ? 400 : 200)), t = ok ? o.ok : o.nei; if (o.folk) { this.person = this.nyPerson(this.til); F.folk.unshift(this.person); } return this.ferdig(t, (o.poeng || 3000) * (ok ? 1 : .5) - trekk, trekk, ok);
  }
  tungFerdig() {
    const o = this.o, tide = !o.frist || this.sek > 0;
    if (o.plog) { this.stengt?.(null); const p = tide ? 3500 + Math.min(1500, this.sek * 15) - this.smell * 250 : 2000 - this.smell * 250; return this.ferdig(tide ? 'Sentrum er brøytet før trafikken!' : 'Sentrum er brøytet, men bussen ble forsinket.', Math.max(1000, Math.round(p / 100) * 100), 0, tide); }
    if (o.skjor) { const h = Math.round(this.hel), sent = tide ? '' : ' Men festen var i gang.', p = (h >= 88 ? 5000 : h >= 66 ? 3500 : h >= 43 ? 2500 : 1000) - (tide ? 0 : 800); const [X, Z, v0] = this.tungt.skulptur || [0, 0, 0]; if (X) for (const [w, r] of [[1.15, 3.1], [1.55, 3.5], [1.98, 3.0], [-1.25, 3.2], [-1.7, 3.5]]) { const a = v0 + w, x = X + Math.sin(a) * r, z = Z + Math.cos(a) * r, q = this.nyPerson([0, 0, 0, a + Math.PI, x, z]); this.folk.folk.unshift(q); this.gamle.push(q); } return this.ferdig((h >= 88 ? 'Ikke en skramme! Havmannen i is står på torget.' : h >= 66 ? '«Kor e handa?» Ellers ser han fin ut.' : h >= 43 ? '«Han mangle jo en arm!»' : h >= 20 ? '«To arma borte. Han ser kald ut.»' : '«Ka e det her? En ispinne?»') + sent, p, 0, h >= 43 && tide); }
    if (o.til === 'rampe') { const [cm, gr] = this.maalt || [0, 0], p = Math.max(1500, Math.round((5000 - cm * 18 - gr * 120 - this.smell * 300) / 100) * 100); return this.ferdig((cm < 20 && gr < 2 ? 'Perfekt rygget!' : p >= 3500 ? 'Bra rygget!' : 'Inne til slutt!') + ' ' + cm + '\u00a0cm fra midten.', p, 0, true); }
    return this.ferdig(tide ? o.ok : o.nei, tide ? 5000 : 3000, 0, tide);
  }
  /** ok: i tide. Alt som ikke har frist, er i tide. */
  ferdig(t, poeng, trekk = 0, ok = true) { const rolig = this.o.rolig; this.tr = null; if (this.person) this.gamle.push(this.person); this.person = null; this.maal = this.vei = this.last = this.o = null; this.tittel = ''; this.vent = rolig ? 14 : 5; return { type: 'ferdig', id: this.id, ok, tekst: t, poeng, trekk, rolig }; }
}
/** Lysende ring på bakken og en lyssøyle som synes over hustakene. */
export function lagMaal() {
  const g = new THREE.Group(), uni = { ...U, uM: { value: new THREE.Vector4() }, uR: { value: 1 }, uC: { value: new THREE.Color() } }, M = (vs, fs, side) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: uni, vertexShader: vs, fragmentShader: fs }), A = 48, B = 10, p = [], ix = [];
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) p.push(i / A, j / B, 0); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; ix.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } const G = () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); return q; };
  const ring = new THREE.Mesh(G(), M('uniform vec4 uM; uniform float uR; uniform vec3 uKam; varying float r;' + STOY + KART + HOYDE + 'void main(){ r=position.y*7.5; float a=position.x*6.28318; vec2 q=uM.xy+vec2(cos(a),sin(a))*r*uR; vec3 w=vec3(q.x,topp(q)+.05,q.y), t=uKam-w; float e=length(t); w+=t/e*min(e*.5,.12+e*.006); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', 'uniform vec3 uC; uniform vec4 uM; varying float r; void main(){ float k=smoothstep(6.0,6.6,r)*(1.-smoothstep(6.9,7.5,r)), b=fract(uM.w*.55)*7.; k+=.35*smoothstep(b-1.6,b,r)*step(r,b)*(1.-b/7.); gl_FragColor=vec4(uC*(k*1.5+.05*(1.-smoothstep(5.,7.,r))),0.); }', THREE.DoubleSide));
  const soyle = new THREE.Mesh(G(), M('uniform vec4 uM; uniform float uR; uniform vec3 uKam; varying vec2 q; varying float d,k;' + 'void main(){ q=position.xy; vec3 c=vec3(uM.x,uM.z,uM.y); d=distance(c.xz,uKam.xz); float a=position.x*6.28318, R=1.1*mix(.36,1.,step(.9,uR))+d*.0035; k=abs(dot(vec2(cos(a),sin(a)),normalize(uKam.xz-c.xz+1e-3))); vec3 w=c+vec3(cos(a)*R,position.y*(46.+d*.05)*mix(.09,1.,step(.9,uR)),sin(a)*R); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', 'uniform vec3 uC; varying vec2 q; varying float d,k; void main(){ float f=k*k*1.25*pow(1.-q.y,1.4)*smoothstep(4.,16.,d)*mix(.55,.26,smoothstep(30.,200.,d)); gl_FragColor=vec4(uC*f*.5,0.); }', THREE.DoubleSide));
  for (const m of [ring, soyle]) { m.frustumCulled = false; m.renderOrder = 4; g.add(m); } g.visible = false;
  return { g, ring, sett(m, ter, t) { if (m?.bil) m = null; g.visible = !!m; if (!m) return; uni.uM.value.set(m.x, m.z, ter.bakke(m.x, m.z) + (m.liten ? .3 : 0), t); uni.uR.value = m.liten ? .12 : 1; uni.uC.value.setRGB(...(m.lever ? [.10, .95, .45] : [1, .50, .12])); }, vis(kam) { ring.visible = g.visible && Math.hypot(uni.uM.value.x - kam.x, uni.uM.value.y - kam.z) < 260; } };
}
const lerret = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, ST = map => new THREE.MeshStandardMaterial({ map, roughness: .8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .05 }), kasse = (a, b, c, side, topp) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), [side, side, topp, side, side, side]); m.castShadow = true; return m; };
/** To pizzaesker oppå hverandre, med bunnen i y=0. kob kan koble materialene til gatelysene. */
export function lagEsker(kob = m => m) {
  const hvit = kob(ST(lerret(8, 8, q => { q.fillStyle = '#e9e4d8'; q.fillRect(0, 0, 8, 8); }))), lokk = kob(ST(lerret(256, 256, q => { q.fillStyle = '#efeadf'; q.fillRect(0, 0, 256, 256); q.fillStyle = '#c4231c'; q.fillRect(0, 0, 256, 34); q.fillRect(0, 222, 256, 34); q.font = '800 62px Overpass, Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.translate(128, 130); q.rotate(Math.PI); q.fillText('PIZZA', 0, 0); }))), g = new THREE.Group(); for (let i = 0; i < 2; i++) { const k = kasse(.40, .045, .40, hvit, lokk); k.position.set(i * .012, .0225 + i * .047, 0); k.rotation.y = [.05, -.07][i]; g.add(k); } return g;
}
/** Runde filmbokser i blikk, n stykker oppå hverandre, med bunnen i y=0. */
export function filmbokser(n, kob = m => m) {
  const g = new THREE.Group(), blikk = kob(new THREE.MeshStandardMaterial({ color: new THREE.Color(.46, .47, .48), roughness: .34, metalness: .55, emissive: new THREE.Color(.012, .012, .013) })), merke = ST(lerret(256, 256, q => { q.fillStyle = '#9ba0a4'; q.fillRect(0, 0, 256, 256); q.strokeStyle = 'rgba(40,44,48,.55)'; for (const r of [118, 96, 30]) { q.lineWidth = 3; q.beginPath(); q.arc(128, 128, r, 0, 7); q.stroke(); } q.fillStyle = '#efe9d8'; q.fillRect(58, 148, 140, 50); q.fillStyle = '#1c1c20'; q.font = '800 24px Overpass, Arial, sans-serif'; q.textAlign = 'center'; q.fillText('KVELDENS FILM', 128, 180, 130); })), C = new THREE.CylinderGeometry(.19, .19, .036, 36), K = new THREE.CylinderGeometry(.196, .196, .016, 36), L = new THREE.CircleGeometry(.186, 36); merke.metalness = .3; merke.roughness = .4; kob(merke);
  for (let i = 0; i < n; i++) { const y = i * .045, dx = i * .006; for (const [q, h, m] of [[C, y + .018, blikk], [K, y + .035, blikk], [L, y + .0436, merke]]) { const e = new THREE.Mesh(q, m); e.position.set(dx, h, 0); if (q === L) e.rotation.x = -Math.PI / 2; else e.castShadow = true; g.add(e); } } return g;
}
/** Alt spilleren kan bære i hendene. sett(navn) viser det riktige. */
export function lagBaerer(kob = m => m) {
  const g = new THREE.Group(), brun = kob(ST(lerret(8, 8, q => { q.fillStyle = '#b08a5a'; q.fillRect(0, 0, 8, 8); }))), pose = new THREE.Group(), kr = kasse(.24, .30, .15, brun, brun); kr.position.y = .10; pose.add(kr); const topp = enVare('lettmelk', kob); topp.position.set(-.03, .06, .045); pose.add(topp); const D = { pizza: lagEsker(kob), pose }; for (const k of ['helmelk', 'lettmelk']) { const q = new THREE.Group(), m = enVare(k, kob); m.position.set(0, -.02, .05); q.add(m); D[k] = q; }
  const fm = kob(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, envMapIntensity: 1.5 })), ring = new THREE.Mesh(ringForm(), fm); D.ring = ring; const krans = new THREE.Group(), kq = lagKrans(fm, kob(new THREE.MeshStandardMaterial({ map: baandT(), roughness: .6, side: THREE.DoubleSide }))); kq.position.y = .06; krans.add(kq); D.krans = krans; D.film = filmbokser(3, kob);
  for (const k in D) { D[k].visible = false; g.add(D[k]); } return { g, D, sett(t) { g.visible = !!D[t]; for (const k in D) D[k].visible = k === t; } };
}
/** Pizzaesker eller papirpose på passasjersetet. */
export function lagLast(FREM) {
  const g = new THREE.Group(), brun = ST(lerret(8, 8, q => { q.fillStyle = '#b08a5a'; q.fillRect(0, 0, 8, 8); })), pizza = lagEsker(), pose = kasse(.30, .36, .20, brun, brun); pose.position.y = .16; const fm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), ring = new THREE.Mesh(ringForm(), fm), krans = lagKrans(fm, new THREE.MeshStandardMaterial({ map: baandT(), roughness: .6, side: THREE.DoubleSide })); krans.rotation.set(-1.15, 0, 0); krans.position.set(0, .12, 0); krans.scale.setScalar(.85); const film = filmbokser(3); film.position.y = .0; g.add(pizza, pose, ring, krans, film); g.position.set(-.37, .56, .02 + FREM); g.rotation.x = -.06;
  return { g, sett(t) { g.visible = !!t; pizza.visible = t === 'pizza'; pose.visible = t === 'pose'; ring.visible = t === 'ring'; krans.visible = t === 'krans'; film.visible = t === 'film'; } };
}
