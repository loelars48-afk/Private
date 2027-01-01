# Kjør i Mo i Ræva

Bilspill i nettleseren: fri kjøring i Mo i Rana sentrum en vinterkveld. Laget med [three.js](https://threejs.org), uten byggesteg.

## Kjøre lokalt

Siden henter datafiler og må åpnes gjennom en nettjener, ikke direkte fra disk:

```
cd mo-i-rana
python3 -m http.server 8000
```

Åpne `http://localhost:8000` i Chrome, Edge eller Firefox med maskinvareakselerasjon slått på.

| Tast | Gjør |
|---|---|
| W A S D / piltaster | gass, brems/rygg, styring |
| Mellomrom | håndbrekk |
| E | ut av og inn i bilen |
| C | bytt kamera (bak, panser, førersete, lavt) |
| Dra med musa | se rundt |
| R | tilbake på veien |
| M / N / F / Esc | lyd / bytt musikk / bildefrekvens / meny |

**Mobil og nettbrett:** trykk på pilene nede til venstre for å svinge (eller dra i feltet), og hold inne Gass nede til høyre. Brems i ro gir rygging. Knappen «Gå ut» vises når bilen står stille, og til fots styrer du med sirkelen nede til venstre. Knappene kommer fram av seg selv på berøringsskjerm, og «Auto» starter på «Lav». Liggende format gir best oversikt.

## Driftpoeng, nordlys og steder

Alt er frivillig og kan slås av i menyen. Rekord og funne steder lagres i nettleseren.

- **Driftpoeng** (`js/moro.js`): vinkel × fart × tid, ganget med 1–5 etter hvor lenge skrensen varer. Poengene teller når bilen er rett igjen, og ryker ved krasj. Med «Kjørehjelp: På» holder `hold()` i `js/bil.js` skrensen: håndbrekk i sving starter den, gassen holder den, styringen velger vinkelen. Uten håndbrekk er kjøringen uendret, og med «Driftpoeng: Av» er også håndbrekket som før.
- **Nordlys** (`NORD` i `js/delt.js`): bånd i et tenkt plan over byen, med svakt gjenskinn på snø og fjord. En syklus varer 200 sekunder.
- **Havmannen** (`js/havmann.js`): plassering fra OpenStreetMap, bekreftet av et 6,4 m høyt laserpunkt under én meter unna. Samlet høyde 10,15 m (Store norske leksikon), ni steinblokker (Lokalhistoriewiki), ryggen mot byen. Kroppsformen, den nøyaktige retningen og flomlysene er tolket. Skulpturen er et opphavsrettslig vernet kunstverk av Antony Gormley; avklar bruken før spillet deles offentlig.
- **Steder**: ni kjente steder med plassering fra OpenStreetMap, listet i `STEDER` i `js/moro.js`.

## Jevn bildefrekvens

- **Auto** (`js/flyt.js`) måler bildefrekvensen hvert sekund og går opp eller ned mellom trinn med kvalitet og oppløsning. Målet er minst 42 bilder i sekundet på PC og 29 på mobil. Hjelper det ikke å gå ned to ganger, er det noe annet som setter grensen (for eksempel strømsparing som låser til 30), og det fine bildet beholdes. Trinnet huskes til neste gang.
- **Bildefrekvens: Vis** i menyen viser også tid på skjermkort (bare Chrome og Edge) og prosessor, og navnet på skjermkortet.
- **Bakken** er delt i ruter, og de som er utenfor bildet hoppes over. Den tegnes etter husene, og himmel og fjord til slutt, så skjult flate ikke regnes ut. Støyen i snøen slås opp i lag 2 av `uNF` (`#define STOYT`) i stedet for å regnes ut. `vn` gjentar seg derfor hver 1024. rute, både i GLSL og JavaScript.
- **Stolpene** til gatelysene tegnes bare foran kameraet og innen 600 meter. Lyset er med hele veien.

## Minne på telefon

iPhone laster siden på nytt når den bruker for mye minne. Slik holdes forbruket nede:

- **Mindre kart og bilder** på telefon: `vei.webp` leses som 3072 piksler og `flate.webp` som 2048, og bildene i rommene er høyst 420 000 piksler (`settMaks` i `js/rom.js`).
- **Kopier slippes** når dataene ligger på skjermkortet: bilder og lerreter (`tekstur`, `frigi`), utregnede piksler (`slippData`) og faste modeller (`lett`, i `js/delt.js`). Geometri som har vært gjennom `lett()`, kan ikke endres, og kan ikke brukes igjen etter `dispose()`.
- **Rommene slippes** på telefon når du kjører mer enn 70 meter fra døra, og før neste rom lastes.
- **Lagring underveis:** sted, poeng og oppdrag lagres hvert 2,5. sekund i `mir.liv`. Åpnes spillet igjen innen 30 minutter, fortsetter du samme sted. Stoppet det brått på en telefon, økes `mir.spar` (0–2), og kartene lastes enda mindre. Velger du grafikk i menyen, nullstilles den.

## Gå inn i husene

- Mo kirke, Pizzabakeren og Coop Prix kan åpnes. Står figuren nær nok (`naer` i `kirkebygg.js`, `pizzabygg.js` og `butikkbygg.js`), kommer knappen «Gå inn», og E gjør det samme. Man kan også gå rett inn i døra. Sidedøra i kirka virker som hoveddøra (`flere`).
- Rommet lastes første gang man går inn, og bare det siste rommet beholdes. Byen tegnes ikke mens skjermen er svart (`dekket`).
- **Åpnes i små steg** (`gaInn` og `varm` i `js/hoved.js`): hent, bygg, legg bildene på skjermkortet noen få om gangen, bygg grafikkprogrammene ett om gangen, tegn tingene i små puljer på et hjørne av bildet, og vis rommet. Mellom stegene venter spillet til skjermkortet er ferdig (`hvil`). Én lang, ubrutt jobb kan få skjermkortet til å gi opp eller telefonen til å stenge siden.
- **Gjenskinnet er regnet ut på forhånd** (`data/<rom>_speil.bin`). Kjør `node verktoy/bak_speil.js` på nytt når et rom får nye materialer eller nytt lys. Mangler fila, regnes det ut i spillet, men da bygges nesten dobbelt så mange grafikkprogrammer.
- **Hvis spillet stopper i et hus:** `mir.romsteg` husker hus, steg (1 rydd, 2 hent og bygg, 3 bilder, 4 programmer, 5 første tegning, 6 vis, 7 inne), programmet som ble bygget og tidspunktet. Det står på startskjermen sammen med navnet på skjermkortet, så et skjermbilde er nok til å finne feilen.
- **Alene:** har et hus, eller grafikken ellers, stoppet på maskinen før, lastes siden på nytt med bare det huset på skjermkortet (`tilAlene`, `startInne`, `mir.alene`). Skjermen er svart med framdrift hele veien (`mir.rett` og klassen `rett`). Bybildene legges til side (`leggTilSide` i `js/delt.js`), og `apneByen` henter dem når man går ut. Oppdrag, ting i hendene og bilens plass følger med (`lagret` og `gjenoppta` i `js/oppdrag.js`). Målt i kirka: 58 MB bilder på skjermkortet mot 480 på PC, og 38 mot 219 i telefonformat.
- **Lettere for hvert stopp:** `mir.lett_<hus>` 1–3 (`forenkle` i `js/rom.js` og `romBilde` i `js/hoved.js`). Et program som stoppet spillet, står i `mir.unnga` og byttes med det enkleste som finnes. Velger spilleren grafikk i menyen, nullstilles nivåene.
- Stopper skjermkortet, kan koden feile før nettleseren melder fra om det. `gaInn` venter derfor på beskjeden før sporet slettes.
- Et oppdrag viser bare «Gå inn på …» når man er i nærheten av den døra (`tilFots` i `oppdrag.js`).

## Når spillet ikke starter

- **Uten 3D-grafikk:** nettleseren kan slå av WebGL når skjermkortet har stoppet flere ganger, eller når grafikkakselerasjon er avslått. Da viser startskjermen hva spilleren kan gjøre, og meldingen fra nettleseren (`utenGrafikk` i `js/hoved.js`). Den er av til nettleseren startes på nytt. Å lukke vinduene er ikke alltid nok, for den kan ligge i bakgrunnen, så spillet viser `chrome://restart` eller `edge://restart`. Nederst står siste stopp og skjermkortet som ble brukt sist (`mir.tekn`, `mir.gpu`).
- **Forsiktig start på PC:** stoppet grafikken eller lastingen sist (`mir.trygg` 1–2), starter spillet med mindre bilder og lavere trinn. Grafikkprogrammene bygges da tre om gangen i stedet for alle samtidig. Velger spilleren kvalitet selv i menyen, nullstilles det.
- **Alt annet som stopper lastingen** fanges av skriptet nederst i `index.html` og vises under tittelen.
- **Én fil:** `python verktoy/bygg_enkeltfil.py . ut.html <esbuild>` pakker spillet til én HTML som kan åpnes uten nett og konto. Koden er ett vanlig skript, fordi forhåndsvisninger ofte sperrer moduler og blob-skript.

## Mo industripark

`js/industri.js` tegner det som ikke er hus: piper med røyk, siloer, rørgater, transportbånd, kraner, stabler, containere, master og porter. Husene kommer fra samme data som resten av byen, med egne oppskrifter i `js/kjente.js` (`INDU`).

- **Kart og høyder** er utvidet 480 meter østover: `utvid_ost.py`, og deretter `bygg_industri.py`, som finner piper, rør og siloer i laserdataene og OpenStreetMap og legger stabler på åpne tomter.
- **Ekte:** hallenes plassering, omriss og høyde, veiene, jernbanen og pipene i kart og laserdata.
- **Tolket:** farger, vinduer, porter, røyk, lys, stabler og containere. Utformingen er tegnet etter arkivfoto av Norsk Jernverk på Wikimedia Commons, så dagens park kan se annerledes ut.
- **Diktet:** portalkranene og firmanavnene Havmannstål, Polarsmelt, Nordlys Legering og Svartisen Valseverk.
- **To avstander:** store former tegnes alltid, små bare nær deg.

## Lastebilen, stållageret og kaia

Spilleren kan kjøre to biler: sin egen og en lastebil som står i stållageret i industriparken.

- **`js/tungt.js`** holder styr på dem. `fys` er alltid bilen spilleren sitter i, og den andre står parkert i `fys.stille`, der fysikk, trafikk, folk og figuren til fots tar hensyn til den. Lastebilen hentes først når spilleren er nærmere enn 620 meter eller har oppdraget.
- **`js/lastebil.js`** lager modellen i kode, uten modellfil. Mål, motor og gir ligger i `LASTEBIL` øverst i `js/bil.js`. Tallene er satt etter en vanlig treakslet lastebil, ikke en bestemt modell. Stålet veier 12 tonn og gjør bilen tregere og bremselengden lengre.
- **`js/kai.js`** lager kaikanten, skipet, skipskrana og løftene. `verktoy/bygg_kai.py` jevner ut og rydder kaia i høydekartet. `KAI` og `LOFT` der må stemme med `lager` og `kai` i `verktoy/bygg_oppdrag.py`.
- **Oppdraget «Stål til kaia»** (`tung` i `js/oppdrag.js`) har tre trinn: hent lastebilen, last under krana, lever på kaia. Går spilleren ut underveis, peker ruta tilbake til lastebilen. Spillerens egen bil blir flyttet ned til kaia imens.
- **`js/gods.js`** lager lasten til de to andre lastebiloppdragene (isskulpturen og kassene), rampa «Skrue & Mutter» (oppdiktet navn) og gaffeltrucken som losser. `RAMPE` og `TORG` der må stemme med `rampe` og `torg` i `verktoy/bygg_oppdrag.py`. `verktoy/bygg_torg.py` ryddet snø på Nytorget, så skulpturen har et sted å stå.
- **«Skjør last»:** isen tåler rolig kjøring. Over 2,6 m/s² i brems eller sving, og ved støt, synker «hel». Under 88, 66, 43 og 20 prosent mister skulpturen en del. Grensene står i `skjorSteg` i `js/oppdrag.js` og er satt ved prøving, ikke etter målinger på is.
- **«Rygg inn til porten»:** nær rampa går kameraet rett ovenfra, og to gule linjer viser hvor bakenden havner med rattet slik det står. Kameraknappen slår det av og på. Poengene trekkes etter avstand fra midten og skjevhet, og et lett dunk mot støtputene teller ikke som krasj.
- **«Brøytevakta»** (`js/broyt.js`): nysnøen er et kart på 1024 × 1024 punkter over Kirkegata, Elias Blix' gate og Per Hellerviks gate (`GATER`). Både bakken på skjermen (`NYSNO` i `js/terreng.js`) og fysikken (`Terreng.topp`) leser det. Skjæret (`SKJAER`, `lagPlog` i `js/lastebil.js`) tømmer punktene det går over og legger snøen i en voll til høyre. Bare den endrede firkanten sendes til skjermkortet.
  - Snølaget har sitt eget bakkemateriale, som bygges på forhånd (`klargjor`) og bytter ut fjellbildet med snøkartet, så iPhone-grensen på 16 bilder holder.
  - Gatene er delt i ruter på seks meter i hvert kjørefelt. 92 % må være brøytet (`BROYTKRAV`), innen 330 sekunder fra første rute (`BROYTID`). Autopiloten brukte 183–281 sekunder.
  - Trafikken holdes unna med `Trafikk.steng` til oppdraget er over. Snøen blir liggende til spilleren er 420 meter unna.
- **Andre oppdrag** gjøres med spillerens egen bil. Velges et av dem i lastebilen, bytter spillet bil.
- **Ekte:** kaias plassering og form fra kartet. **Diktet:** skipet, krana, stållageret og firmaet Havmannstål.

## Motorlyd

Motoren er et ekte opptak av en Ferrari 458 Italia, ikke syntese. `verktoy/bygg_motor.py` finner turtallet i opptaket, retter ut tonehøyden og lager sømløse sløyfer ved faste turtall: tomgang, 2 000–6 900 o/min med gass og 2 700–5 300 uten. I tillegg klippes selve oppstarten og fire smell fra eksosen ut. `js/motorlyd.js` blander sløyfene etter turtall og gass mens du kjører.

- Kilde: «Ferrari 458 Italia with Fi Exhaust - engine and exhaust sound», FiExhaust (YouTube), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ferrari_458_Italia_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_bGvBhSWv1dw).opus), CC BY 3.0. Bearbeidet.
- Bygges på nytt slik: `python verktoy/bygg_motor.py opptak.wav ffmpeg ut` (44,1 kHz mono). `motor.mp3` legges i `lyd/` og `motor.json` i `data/`.
- Over 6 900 o/min strekkes den høyeste sløyfa, fordi opptaket stopper der.
- **Lastebilen** har egne opptak av dieselmotorer, satt sammen av `verktoy/bygg_lastebil.py` til `lyd/lastebil.mp3` og `data/lastebil.json`. Kildene står under «Kilder og lisenser». Ryggealarmen er en ren tone, slik den er i virkeligheten, og trykkluften er formet sus.

## Musikk

`js/musikk.js` spiller seks innspilte låter fra `musikk/`, én om gangen. Lydstyrken er jevnet ut til omtrent −16 LUFS, motoren dempes litt når musikken er på, og en begrenser hindrer at summen klipper. Til fots dempes musikken med avstanden til bilen, og inne på Pizzabakeren er den svak. `LAATER` er lista, og `STYRKE` er valgene i menyen.

| Fil | Låt | Av | Lisens |
|---|---|---|---|
| `chillwave-nightdrive.mp3` | Chillwave Nightdrive | Bogart VGM ([OpenGameArt](https://opengameart.org)) | CC BY 3.0 |
| `into-the-night.mp3` | Into the Night | Bogart VGM (OpenGameArt) | CC BY 4.0 |
| `newer-wave.mp3` | Newer Wave | Kevin MacLeod ([incompetech.com](https://incompetech.com)) | CC BY 4.0 |
| `backbay-lounge.mp3` | Backbay Lounge | Kevin MacLeod (incompetech.com) | CC BY 4.0 |
| `midnight-cruiser.mp3` | Midnight Cruiser | Zane Little Music (OpenGameArt) | CC0 |
| `chill-lofi.mp3` | Chill Lofi Inspired | omfgdude (OpenGameArt) | CC0 |

Låtene med CC BY må krediteres. Det gjøres nederst under Innstillinger i menyen, som også viser hva som spilles.

## Poeng og oppdrag

- **Poeng** (`Tur` i `js/moro.js`): vises hele tiden og øker med ett poeng per meter, 1 000 per nytt sted, og mer for skrens og oppdrag.
- **Oppdrag** (`js/oppdrag.js`): 20 oppdrag med blå rute på kartet. Klokka går først når spilleren har begynt å kjøre eller gå (`igang`). Steder kommer fra OpenStreetMap, Floriss og Helgeland Bakeri fra Overture. Leveringsadressene er gater, ikke hus. Oppdragene er oppdiktet og ikke avtalt med virksomhetene. `data/oppdrag.json` lages av `verktoy/bygg_oppdrag.py`.

- **Menyen** har tre faner: Oppdrag, Steder og Innstillinger, og åpner alltid på Oppdrag. Hvert oppdrag får hake når det er gjort, lagret i `mir.klart` som `id:1` (klart, men for sent) eller `id:2` (i tide). Forklaringen på hvert oppdrag er `om` i `OPPDRAG`.
- **Meldinger på telefon på tvers** legger seg under oppdraget (`--oB`), så det alltid kan leses. På svært små skjermer vises én av dem om gangen.
- **Startplassene** ved Mo kirke og Havmannen (`STED` i `js/hoved.js`) har fri bane på 30 og om lag 40 meter.
- **«Æ ska bare på butikken»:** fire ærend på vei til og fra Coop Prix, men spilleren får bare vite om ett om gangen. Den korteste av tre trukne turer velges. Klokka får mer tid for hvert ærend.
- **«Siste taxi hjem»:** kunden finner på to omveier. Tipset synker med tid og krasj.
- **«Havmannen har mistet noe»:** fem ting på ekte steder, funnet ved å lete etter hint og «varmt/kaldt». Funnene lagres. Siste stykke til Havmannen ligger utenfor veinettet og følger `sti` i `data/oppdrag.json`.
- **Replikkene** på rana-dialekt ligger samlet øverst i `js/oppdrag.js` (`AEREND`, `OMVEI`, `MISTET`). De er forslag og bør leses gjennom av noen fra Rana.

## Kjente bygg

`js/kjente.js` har oppskrifter for rundt 25 bygg i sentrum: farger, materialer, vindusrytme, etasjer og pynt som klokka og bokstavene på Tinghuset, glasspyramiden på stasjonen, glassveggen på kinoen og mastene på Amfi. De er formet etter foto på Wikimedia Commons. Ingen piksler er kopiert. Omriss og høyder kommer fortsatt fra kart- og laserdata.

- `B` kobler et bygg (midtpunktet i `data/bygg.json`) til oppskrifter per himmelretning. `O` er oppskriftene. `uKj` sender dem til `fasade()` i `js/bygg.js`, og `kjApninger()` gir de samme vinduene til `js/detalj.js`. De to må være like.
- Bildene er fra 2004–2024, så noen bygg kan ha endret seg. Sider som ikke er på bildene, er tolket.
- Koblingen fra bilde til bygg er gjort etter posisjon og form. Rådhuset fant vi ikke bilde av, så fasaden der er tolket. Minst sikker er stasjonen, som er valgt fordi den er åttekantet og ligger ved sporet.
- Lyktestolpene med tre kuler finnes på bildene fra gågata og parken. Den nøyaktige plasseringen er tolket.

## Til fots og inne på Pizzabakeren

- **Til fots** (`js/fots.js`): spilleren går ut der det er plass, stoppes av vegger, stolper, biler og vann, og kan ikke bli skadet. Er bilen mer enn 28 meter unna, setter «Hent bilen» den på nærmeste vei. Bare Pizzabakeren kan besøkes innvendig; de andre oppdragene hentes fra bilen.
- **Bygget** (`js/pizzabygg.js`): modellert for hånd etter et skjermbilde fra Google Street View som ble brukt som forelegg. Ingen piksler fra bildet er med. Omriss og høyder kommer fra kart- og laserdata, som bekrefter én etasje over inngangen, to ellers, og pipa. Lasterampe, dører, vinduer og farger følger bildet. Vest- og sørsiden er tolket. `verktoy/bygg_pizzabakeren.py` deler bygget i riktige høyder, rydder plassen foran og flytter stoppestedet.
- **Lokalet** (`js/pizzarom.js`, `js/pizzeria.js`): oppdiktet innredning. Lyset er beregnet på forhånd av `verktoy/bak_pizza.js` (`node --experimental-default-type=module verktoy/bak_pizza.js 150`). Bildet av rommet bak glasset ute lages av `verktoy/bilde_pizza_inne.js`. Kjør begge på nytt hvis rommet endres.
- **Før deling:** navnet og merket tilhører Pizzabakeren, og Googles vilkår begrenser bruk av Street View som grunnlag for modeller. Bytt gjerne forelegget med et eget bilde, og avklar navnebruken.

## Klesskap

Åpnes fra startskjermen, øverst i pausemenyen eller med **K**. Valgene lagres i nettleseren (`mir.klaer`), og egne antrekk i `mir.mine` (høyst seks, med et lite bilde av figuren).

- **Figuren** (`js/klaer.js`): spilleren tegnes for seg, ikke sammen med folk i gatene (`js/folk.js`). Telefoner får et grovere nett og mindre bilder.
  - *Hode og hender* er en ferdig modell med åtte ansikter: `modell/menneske.bin` og `tex/hud.webp`, laget av `verktoy/bygg_menneske.py` fra MakeHuman. Figuren blunker, puster og flytter blikket av seg selv (`vis` og `GANG`).
  - *Klær, hår og hodeplagg* beskrives som avstand til en flate og gjøres om til nett når de velges. Skulderreimene på sekken legges utenpå klærne av `reim`.
  - *Stoffene* er fotografier: `tex/stoff.webp`, laget av `verktoy/bygg_stoff.py`. Sømmer, lommer, glidelåser og folder regnes ut i fargekoden (`KART`) som høyder, og gir skygger gjennom `NORMAL`.
  - *Strikkemønstrene* står i `STRIKK`: 32 masker rundt og 64 omganger opp.
- **Nye valg** legges til i `UTVALG` og, hvis formen er ny, i `HAAR`, `HATT`, `torso`, `arm` eller `bein`. Rekkefølgen i `UTVALG` er nummeret fargekoden bruker, så nye valg skal stå sist i gruppen. `rens` gjør gamle lagrede valg trygge.
- **Bildene på knappene** ligger i `tex/skap.webp`. Kjør `node verktoy/bygg_skapbilder.js` når noe er lagt til eller endret, og gjør resultatet om til webp. Rekkefølgen er `BILDER` i `js/skap.js`.
- **Rommet** (`js/skap.js`) er en egen scene. På telefon frigis den når skapet lukkes.
- **Pentøy:** `Fots.kle('fest' | 'sorg')` bytter klær i bryllupet og begravelsen, men beholder hår, ansikt og kropp. Skjerf, votter og sekk tas av. En dress, en kåpe eller et skjørt spilleren har valgt selv, beholdes så langt det passer.

## Mo kirke, ute og inne
Man kan gå inn hoveddøra i vest, tenne lys i lysgloben, sette seg i en benk og se opp i hvelvingen. Antall tente lys huskes.

- **Forlegg:** fire bilder utenfra og to innenfra, tatt av Jiri Havran for Kirkebyggdatabasen. De er opphavsrettsbeskyttet og er bare brukt som forlegg. Ingen bildepiksler er kopiert, og altermaleriene er en egen, fri tolkning.
- **Grunnplan og høyder** kommer fra OpenStreetMap og laserdata (`verktoy/kirke.py`). `python kirke.py foto <data>` retter gesims, sakristi og tårn etter bildene. `verktoy/bygg_kirkeplass.py` rydder snøen fram til trappa.
- **Tolket av meg:** gravene og plasseringen av dem, møbleringen under galleriene, menneskene og alt som ikke er synlig på bildene. Snø og kveldslys er lagt til.

### Slik lages et rom
1. `js/kirkerom.js` beskriver formene med `js/form.js` (flater, kasser og lister), uten three.js.
2. `node --experimental-default-type=module verktoy/bak_rom.js kirke 90` regner ut lyset i rommet og skriver `tex/kirke_lys.png` og `data/kirke_lys.json`. Bildet gjøres om til webp uten tap. Må kjøres på nytt når formene endres.
3. `js/kirke.js` legger på materialer og løst inventar, og sier hva man kan gjøre der. Den bygger på `Rom` i `js/rom.js`.
4. `js/kirkebygg.js` er utsiden, og gir inngangen til `js/fots.js` og `js/hoved.js`.

### Alteret
Altertavla, kneleringen og alterduken følger bildet brukeren sendte. De tre maleriene er egne, forenklede tolkninger av motivene, laget med `python verktoy/mal_kirke.py <ut.webp>`. Ingen piksler er hentet fra fotoet. Endres formene i `js/kirkerom.js`, må lyset regnes ut på nytt (steg 2 over).

## Nattskift i fjellet

- **Oppdraget** (`natt` i `js/oppdrag.js`): hent kveldens film i fjellhallen til Nasjonalbiblioteket og kjør den til Rana Kino. Klokka går først når filmen er i bilen, og fristen er 45 sekunder pluss ruta i 9,5 m/s. Autopiloten brukte 139–141 sekunder på 1,3 km. I tide gir 5 000 poeng, for sent 2 500.
- **Porten** (`js/fjellbygg.js`): Finsetveien 2 ligger rundt 80 meter utenfor sørkanten av kartet. Inngangen er derfor lagt til Langneset, rundt 130 meter unna. Porten, knausen og plassen er diktet. `verktoy/bygg_fjellport.py` jevnet ut og brøytet plassen i `data/hoyde2m.bin` og `data/flate.webp`. Den er kjørt, og skal ikke kjøres på nytt på de samme filene.
- **Hallen** (`js/fjellrom.js`, `js/fjell.js`): formene er mine. Reolene er 11 flater med kassene tegnet i skyggeleggeren, så 25 000 kasser koster nesten ingenting. Lyset er bakt med `verktoy/bak_rom.js fjell 60`, og gjenskinnet med `verktoy/bak_speil.js fjell`. Endres formene i `fjellrom.js`, må lyset bakes på nytt.
- **Krana:** `styr` flytter den i gangen (u) og i høyden (y). `kameraEgen` flytter kameraet, og `hud` skriver oppgaven øverst til venstre. Rullene som er hentet, lagres (`mir.rull`), så jobben fortsetter etter en omlasting.
- **Filmen på kinoen** (`js/kino.js`): nedtelling, tre klipp av byen i svart-hvitt og en slutt-tekst. Klippene filmes direkte i spillet, med korn og riper i `js/post.js`. Trykk eller en tast hopper over.
- **Lydene** i `lyd/` heter `hall`, `kranmotor`, `kranrull`, `gaffel`, `klakk`, `bane`, `bryter` og `framviser`.

## Inne på Coop Prix
Laget på samme måte som kirken: rommet ligger i `js/butikkrom.js` og oppførselen i `js/butikk.js`. Plasseringen i Amfi kommer fra kartet. Innredning, inngangsparti og varer er egne utkast; merkevarene i hyllene er oppdiktet.

## Bryllup og begravelse
- `js/hoytid.js` styrer seremoniene i faser. `Vielse`: ringene, sett deg, bruden kommer, løftene, paret går ut. `Avskjed`: kransen, seremonien, bær kista ut, senk den, jordpåkastelse, rose, stillhet.
- `js/blomst.js` har kiste, krans, kjole, prestekjole, bukett og gravplassen. Alt er løst inventar, så rommet trenger ikke nytt lys.
- Oppdragene ligger i `js/oppdrag.js` med `slag: 'trinn'`. Begravelsen er merket `rolig`: ingen frist, ingen poeng, ingen lyder fra spillet ellers, og radioen er av utendørs.
- Graven ligger ved kirken (`GRAV` i `js/hoytid.js`). Hullet i snøen slås på i `js/terreng.js` når kista skal ut, og lukkes når spilleren har kjørt 60 m unna. Stien dit er det andre feltet i `verktoy/bygg_kirkeplass.py`.
- Seremoniene, replikkene og stedet for graven er diktet opp. Den døde har ikke navn.

## Trafikk og folk

Mengden velges i menyen (Av, Litt, Mye). På «Lav» grafikk er det opptil 14 biler og 12 personer rundt spilleren, på «Høy» 26 og 26.

- **Biler** (`js/trafikk.js`): følger kjørefeltene i `data/trafikk.json`, holder avstand, viker etter veityngde og høyreregelen, bremser for spilleren og folk, og tuter hvis de blir stående. En bil som blir truffet, skyves bort, blir stående med nødblink og kjører som regel videre etter noen sekunder. Havner den langt utenfor veien, blir den stående til spilleren er borte.
- **Folk** (`js/folk.js`): går på gangveier og langs gatekanten, venter før de krysser, og hopper unna spilleren. De kan ikke påkjøres; det er et bevisst valg. Figuren er laget i kode, med en enklere utgave for folk mer enn 21 meter unna.
- **Husdetaljer** (`js/detalj.js`): karmer, snø på brettene, balkonger, inngangstak, trapper, takrenner, istapper, markiser og garasjeporter bygges for hus nær kameraet.

`apninger()` i `js/detalj.js` og `fasade()` i `js/bygg.js` regner ut de samme vindusplassene, den ene i JavaScript og den andre i GLSL. De to må være like.

## Malmtoget og jernbanen

- **Linja** (`data/tog.json`, laget med `verktoy/bygg_tog.py`): hovedsporet fra OpenStreetMap, jevnet til ett punkt hver fjerde meter med høyde. 6,2 km, høyst 9,5 promille stigning. Scriptet rydder også sporet i `data/hoyde2m.bin`, fjerner trær i sporet og legger Midtre gate og Koksverksgata på bruer over jernbanen, slik de er i virkeligheten. Det er kjørt, og skal bare kjøres på nytt med de opprinnelige filene fra versjon 23.
- **Mellom Selfors og Gullsmedvik** går linja utenfor nordkanten av kartet i rundt 870 meter. Den biten er forenklet.
- **Sporet** (`js/bane.js`): pukk, sviller, skinner, tre jernbanebruer, plattform og stasjonsskilt. `hoyde(x, z, y)` gir overflaten bilen og figuren går på.
- **Toget** (`js/tog.js`, formene i `js/togform.js`): ett diesellokomotiv og 30 vogner, 18 på telefon. Det går av seg selv: lastet gjennom byen mot sørvest, tomt tilbake, med pauser på ett til to minutter. Det tuter før plattformen og når noen står i sporet. Det stopper ikke for bilen, men skyver den til side.
- **Oppdraget** (`malm` i `js/oppdrag.js`): tut to ganger utenfor huset på Selfors, og kjør lokføreren til Mo stasjon før toget stopper der. Toget holder 52 km/t hele veien. Autopiloten brukte 191–212 sekunder i vanlig tempo og 265 sekunder når den aldri kjørte fortere enn 50 km/t. Toget bruker rundt 250 sekunder. I tide gir 5 000 poeng, for sent 2 500.
- **Ekte:** Rana Gruber kjører malm med tog fra Ørtfjell til Gullsmedvik. **Diktet:** selskapet, vaktbyttet og at malmtoget går videre til passasjerstasjonen.
- **Rekkverkene** på veibruene stopper nå bilen (`kollisjon` i `js/bil.js`).
- **Tre veibruer til** (`verktoy/bygg_bruer.py`, kjøres etter `bygg_tog.py`): Svenskveien og E6 over Tverråga, og Tungtransportveien over Terminalveien. De manglet, så veien gikk ned i dype groper. De to kjørebanene på E6 er samlet på ett dekke. Scriptet merker også i `data/trafikk.json` hvilke veier som går over en bru.
- **Høyde på bruer:** `sett(x, z, yaw, y)` i `js/bil.js` får med høyden, så «Til veien», lagring og kjøretøybytte setter bilen oppå brua og ikke under den.

## Hva er ekte, og hva er tolket?

- **Fra kart- og måledata:** gater, gatenavn, kjøreretning, gangveier, husenes plassering, omriss, høyde og takform, terreng, fjell (med satellittfoto fra Sentinel-2), trær, jernbane, bruer og navn på virksomheter.
- **Delvis målt:** 831 av 1648 gatelys er funnet i laserdataene. Resten er plassert med jevn avstand langs veiene.
- **Formet etter foto:** rundt 25 kjente bygg, se over.
- **Tolket:** øvrige fasader, farger, vinduer, dører, balkonger, interiør, skiltenes utforming, trafikkmengde, bilenes ruter, folk, parkerte biler og snø. Vikeplikt følger veityngde og høyreregelen, ikke virkelig skilting. Mo kirke har takflater tilpasset laserhøydene, men veggdetaljene er tolket.
- **Utelatt:** 470 av 2897 omriss i kartet, de fleste fordi laserdataene ikke viser noe bygg over 1,9 m der.

## Filer

- `js/` – spillet. `hoved.js` starter alt, `terreng.js` bakke og snø, `bygg.js` hus, `ting.js` lys, trær, skilt og vær, `bil.js` fysikk, `post.js` bildebehandling, `beroring.js` berøringsstyring, `havmann.js` skulpturen, `nett.js` formverktøy for skulptur og folk, `trafikk.js` biler, `folk.js` fotgjengere, `detalj.js` husdetaljer, `flyt.js` automatisk grafikktrinn, `lyd.js` motor og omgivelser, `musikk.js` musikken, `kjente.js` kjente bygg, `mistet.js` tingene til Havmannen og taxiskiltet, `moro.js` driftpoeng og steder, `oppdrag.js` oppdrag og ruter, `industri.js` industriparken, `tungt.js` bytte mellom bil og lastebil, `lastebil.js` lastebilen, `kai.js` kaia, skipet og kranløftene, `fots.js` spilleren til fots, `pizzabygg.js`, `pizzarom.js` og `pizzeria.js` Pizzabakeren.
- `data/`, `tex/`, `modell/`, `musikk/`, `lyd/` – ferdige data som spillet laster.
- `lib/` – three.js r188 (MIT).
- `verktoy/` – Python-scriptene som lagde dataene. Rekkefølge: `hent_overture.py`, OSM-utsnitt lagret som `osm.xml`, `hent_hoyder.py`, `bygg_veier.py`, `bygg_bygninger.py`, `kirke.py`, `bygg_trafikk.py`, `brutillop.py`, `bygg_detaljer.py`, `bygg_himmel.py`, `bygg_traer.py`, `bygg_materialer.py`, `bygg_biler.py`, `bygg_oppdrag.py`, `bygg_pizzabakeren.py`, `bygg_satellitt.py`, `utvid_ost.py`, `bygg_industri.py`, `bygg_kirkeplass.py`, `bygg_kai.py`. Lydene: `bygg_motor.py`, `bygg_lastebil.py`, `bygg_stal.py` og `bygg_verk.py`.

Brøytekanten regnes ut både i shaderen og i fysikken: `snoH` i `js/delt.js` finnes i GLSL og JavaScript, og de to må være like.

## Kilder og lisenser

- Kart: © OpenStreetMap-bidragsytere (ODbL) og Overture Maps Foundation
- Høyder, terreng og laserdata: © Kartverket
- Materialer, himmel og gran: Poly Haven (CC0)
- **Ansikt og hender:** grunnmodellen og ansiktsformene fra [MakeHuman](https://github.com/makehumancommunity/makehuman) og maskene for lepper, bryn og skjegg fra [MPFB2](https://github.com/makehumancommunity/mpfb2), begge CC0. Satt sammen og tilpasset med `verktoy/bygg_menneske.py`.
- **Stoffet i klærne:** knitted_fleece, cotton_jersey, denim_fabric, denim_fabric_05, poly_wool_herringbone, caban, bi_stretch, fabric_leather_02, curly_teddy_natural og terry_cloth fra [Poly Haven](https://polyhaven.com/textures) (CC0). Satt sammen med `verktoy/bygg_stoff.py`.
- Fjellene: inneholder endrede Copernicus Sentinel-data fra 2019
- Musikk: se tabellen over
- Forelegg for kjente bygg: foto på Wikimedia Commons, mest av Magne Tor Ingvald Aga (CC BY-SA 4.0), Sandivas (CC BY-SA 3.0), Ranværing (CC BY-SA 4.0) og Wolfmann (CC BY-SA 4.0)
- Bil: «Ferrari 458 Italia» av vicent091036 (sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), hentet fra eksemplene i three.js. Flere prosjekter oppgir lisensen som CC BY 4.0, men det er ikke kontrollert hos Sketchfab. Sjekk lisensen der før spillet deles offentlig. Usynlige trekanter er fjernet, og materialer, skilt og instrumenter er nye. Spillet er uoffisielt og ikke tilknyttet Ferrari.
- Trafikkbiler: småbil (også brukt som SUV), pickup, buss og hjul fra [Gazebo Models](https://github.com/osrf/gazebo_models) (© 2012 Nathan Koenig, CC BY 3.0). Prius fra [car_demo](https://github.com/osrf/car_demo) (Open Source Robotics Foundation, Apache 2.0). Forenklet, samlet i ett teksturark og gitt nye lakkfarger.
- three.js: MIT, se `lib/LICENSE-three.txt`
- **Musikk i kirken:** «Jesu, Joy of Man's Desiring» (J. S. Bach, BWV 147), innspilt av Kevin MacLeod, incompetech.com, CC BY 4.0. Dempet, lagt i litt etterklang og komprimert til `musikk/kirke.mp3`.
- **Bryllup og begravelse:** «Wagner Bridal Chorus» (`brudemarsj.mp3`), «Amazing Grace 2011» (`avskjed.mp3`) og «Music for Funeral Home - Part 11» (`stille.mp3`, de første 156 sekundene), alle av Kevin MacLeod, incompetech.com, CC BY 4.0. Styrken er jevnet ut.
- **Kirkeklokke:** «Church Bell» av Ulrich Metzner, klippet av qubodup, https://opengameart.org/content/church-bell, CC BY-SA 3.0. Forkortet til ett slag; `musikk/klokke.mp3` har derfor samme lisens.
- **Applaus:** «Applause in a large hall or church» av eXpl0it3r, OpenGameArt, CC0 (`musikk/applaus.mp3`).
- **Fjellhallen og kinoen:** «[30 CC0 SFX loops](https://opengameart.org/content/30-cc0-sfx-loops)» og «[100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2)» av rubberduck, og «Old elevator door» av sinny, OpenGameArt, alle CC0. Klippet og gjort om til løkker.
- **Berg, betong og gulv i fjellhallen:** rough_concrete, rock_face_03, concrete_layers_02 og concrete_floor_worn_001 fra [Poly Haven](https://polyhaven.com/textures) (CC0), satt sammen til `tex/fjellhall.webp`.
- **Is og kasser:** «[Ice breaking/shattering](https://opengameart.org/content/ice-breakingshattering)» av IgnasD og «[75 CC0 breaking / falling / hit sfx](https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx)» av rubberduck, begge CC0 fra OpenGameArt. Satt sammen med `verktoy/bygg_is.py`.
- **Brøyteskjæret:** «[Scrapes](https://opengameart.org/content/scrapes)» av AntumDeluge (CC0), satt sammen til en løkke med `verktoy/bygg_skrap.py`.
- **Motoren i lastebilen:** «garbage_truck» og «idle truck» av Corsica_S (CC BY), «Diesel Truck Idling Front» av ibirdfilm (CC0), «Diesel-drive» av fastson (CC0) og «Diesel_start_idle2» av phenoxy (CC BY), alle fra Freesound via datasettet [ESC-50](https://github.com/karolpiczak/ESC-50). Klippet, stemt og gjort sømløst med `verktoy/bygg_lastebil.py`.
- **Stål mot stål:** «Metal Impact Sounds» av Hazmat Harry og «Metal clang sounds» av HaelDB, OpenGameArt, CC0. Blandet med `verktoy/bygg_stal.py`.
- **Maskindur i industriparken:** `lyd/verk.mp3` er satt sammen av `fan_reso_3` og `motor_2` fra «13 Ambient Machine Sounds» og `ambient_machine2` fra «12 Ambient Machine Sounds», OpenGameArt, av Michael Brigida og studenter, tilrettelagt av Richard Boulanger for OLPC, CC BY 3.0. Klippet, blandet og gjort sømløs med `verktoy/bygg_verk.py`. Det er opptak av vifter og maskiner, ikke av et stålverk.
- **Malmtoget:** lokomotiv, vogner og horn fra «[WWS Locomotive664-118 REAGAN](https://commons.wikimedia.org/wiki/File:WWS_Locomotive664-11882118220REAGAN8221.ogg)» og bilhornet fra «[WWS VolkswagenBeetle – horn](https://commons.wikimedia.org/wiki/File:WWS_VolkswagenBeetle8211horn.ogg)», begge av Boštjan Troha, Technical Museum of Slovenia / Work With Sounds. Togbremsene fra «[WWS TrainStoppingAtTheTrainStation](https://commons.wikimedia.org/wiki/File:WWS_TrainStoppingAtTheTrainStation.ogg)» av Laura Vaara, Werstas / Work With Sounds. Alle CC BY 4.0. Klippet, jevnet ut og gjort om til løkker med `verktoy/bygg_toglyd.py`.
- **Mo kirke:** foto av Jiri Havran, Kirkebyggdatabasen (forlegg, ikke kopiert).

Grafikkgrense å huske på: telefoner tåler vanligvis 16 teksturer per shader, og bakkeshaderen bruker alle 16.

## Bilen

Ferrari 458 med taket nede. Akselavstand, hjul og mål kommer fra modellen. Omtrentlige fabrikktall for motor (570 hk, 540 Nm, 9000 omdreininger), sju gir, vekt og vektfordeling ligger øverst i `js/bil.js`. «Kjørehjelp: På» gir mer vintergrep enn en ekte bakhjulsdrevet bil har; «Av» gir den krevende utgaven.

Modellen lages slik: `verktoy/ferrari.mjs` pakker ut originalen, `verktoy/ferrari_synlig.js` finner hvilke trekanter som kan ses, og `verktoy/ferrari.mjs` skriver `modell/ferrari.glb`. Bruken står øverst i filene.

**Lyd på iPhone:** vanlig nettlyd dempes av lydløs-bryteren. Spillet ber om å regnes som medieavspilling. Hjelper ikke det, har menyen «Test lyd» og «Nei, prøv en annen måte», som sender lyden gjennom en medieavspiller. Valget huskes.
