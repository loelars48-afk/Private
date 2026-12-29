# Kjør i Mo i Rana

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
- **Steder**: åtte kjente steder med plassering fra OpenStreetMap, listet i `STEDER` i `js/moro.js`.

## Jevn bildefrekvens

- **Auto** (`js/flyt.js`) måler bildefrekvensen hvert sekund og går opp eller ned mellom trinn med kvalitet og oppløsning. Målet er minst 42 bilder i sekundet på PC og 29 på mobil. Hjelper det ikke å gå ned to ganger, er det noe annet som setter grensen (for eksempel strømsparing som låser til 30), og det fine bildet beholdes. Trinnet huskes til neste gang.
- **Bildefrekvens: Vis** i menyen viser også tid på skjermkort (bare Chrome og Edge) og prosessor, og navnet på skjermkortet.
- **Bakken** er delt i ruter, og de som er utenfor bildet hoppes over. Den tegnes etter husene, og himmel og fjord til slutt, så skjult flate ikke regnes ut. Støyen i snøen slås opp i lag 2 av `uNF` (`#define STOYT`) i stedet for å regnes ut. `vn` gjentar seg derfor hver 1024. rute, både i GLSL og JavaScript.
- **Stolpene** til gatelysene tegnes bare foran kameraet og innen 600 meter. Lyset er med hele veien.

## Musikk

`js/musikk.js` spiller tre låter laget for spillet: «Nattkjøring», «Stille snø» og «Byliv». De er skrevet som noter i `LAATER` og spilles av i nettleseren, så det er ingen lydfiler og ingen rettigheter å avklare. Lagene følger kjøringen: trommer og bass kommer inn med farten. Til fots dempes musikken med avstanden til bilen, og inne på Pizzabakeren er den svak og dempet. `miks` er styrken på hvert lag, og `STYRKE` er valgene i menyen. Noter planlegges ett sekund på forhånd, så musikken går jevnt selv om bildet hakker.

## Poeng og oppdrag

- **Poeng** (`Tur` i `js/moro.js`): vises hele tiden og øker med ett poeng per meter, 1 000 per nytt sted, og mer for skrens og oppdrag.
- **Oppdrag** (`js/oppdrag.js`): ni oppdrag med blå rute på kartet. Steder kommer fra OpenStreetMap, Floriss og Helgeland Bakeri fra Overture. Leveringsadressene er gater, ikke hus. Oppdragene er oppdiktet og ikke avtalt med virksomhetene. `data/oppdrag.json` lages av `verktoy/bygg_oppdrag.py`.

## Til fots og inne på Pizzabakeren

- **Til fots** (`js/fots.js`): spilleren går ut der det er plass, stoppes av vegger, stolper, biler og vann, og kan ikke bli skadet. Er bilen mer enn 28 meter unna, setter «Hent bilen» den på nærmeste vei. Bare Pizzabakeren kan besøkes innvendig; de andre oppdragene hentes fra bilen.
- **Bygget** (`js/pizzabygg.js`): modellert for hånd etter et skjermbilde fra Google Street View som ble brukt som forelegg. Ingen piksler fra bildet er med. Omriss og høyder kommer fra kart- og laserdata, som bekrefter én etasje over inngangen, to ellers, og pipa. Lasterampe, dører, vinduer og farger følger bildet. Vest- og sørsiden er tolket. `verktoy/bygg_pizzabakeren.py` deler bygget i riktige høyder, rydder plassen foran og flytter stoppestedet.
- **Lokalet** (`js/pizzarom.js`, `js/pizzeria.js`): oppdiktet innredning. Lyset er beregnet på forhånd av `verktoy/bak_pizza.js` (`node --experimental-default-type=module verktoy/bak_pizza.js 150`). Bildet av rommet bak glasset ute lages av `verktoy/bilde_pizza_inne.js`. Kjør begge på nytt hvis rommet endres.
- **Før deling:** navnet og merket tilhører Pizzabakeren, og Googles vilkår begrenser bruk av Street View som grunnlag for modeller. Bytt gjerne forelegget med et eget bilde, og avklar navnebruken.

## Trafikk og folk

Mengden velges i menyen (Av, Litt, Mye). På «Lav» grafikk er det opptil 14 biler og 12 personer rundt spilleren, på «Høy» 26 og 26.

- **Biler** (`js/trafikk.js`): følger kjørefeltene i `data/trafikk.json`, holder avstand, viker etter veityngde og høyreregelen, bremser for spilleren og folk, og tuter hvis de blir stående. En bil som blir truffet, skyves bort, blir stående med nødblink og kjører som regel videre etter noen sekunder. Havner den langt utenfor veien, blir den stående til spilleren er borte.
- **Folk** (`js/folk.js`): går på gangveier og langs gatekanten, venter før de krysser, og hopper unna spilleren. De kan ikke påkjøres; det er et bevisst valg. Figuren er laget i kode, med en enklere utgave for folk mer enn 21 meter unna.
- **Husdetaljer** (`js/detalj.js`): karmer, snø på brettene, balkonger, inngangstak, trapper, takrenner, istapper, markiser og garasjeporter bygges for hus nær kameraet.

`apninger()` i `js/detalj.js` og `fasade()` i `js/bygg.js` regner ut de samme vindusplassene, den ene i JavaScript og den andre i GLSL. De to må være like.

## Hva er ekte, og hva er tolket?

- **Fra kart- og måledata:** gater, gatenavn, kjøreretning, gangveier, husenes plassering, omriss, høyde og takform, terreng, fjell, trær, jernbane, bruer og navn på virksomheter.
- **Delvis målt:** 831 av 1648 gatelys er funnet i laserdataene. Resten er plassert med jevn avstand langs veiene.
- **Tolket:** fasader, farger, vinduer, dører, balkonger, interiør, skiltenes utforming, trafikkmengde, bilenes ruter, folk, parkerte biler og snø. Vikeplikt følger veityngde og høyreregelen, ikke virkelig skilting. Mo kirke har takflater tilpasset laserhøydene, men veggdetaljene er tolket.
- **Utelatt:** 470 av 2897 omriss i kartet, de fleste fordi laserdataene ikke viser noe bygg over 1,9 m der.

## Filer

- `js/` – spillet. `hoved.js` starter alt, `terreng.js` bakke og snø, `bygg.js` hus, `ting.js` lys, trær, skilt og vær, `bil.js` fysikk, `post.js` bildebehandling, `beroring.js` berøringsstyring, `havmann.js` skulpturen, `nett.js` formverktøy for skulptur og folk, `trafikk.js` biler, `folk.js` fotgjengere, `detalj.js` husdetaljer, `flyt.js` automatisk grafikktrinn, `lyd.js` motor og omgivelser, `musikk.js` musikken, `moro.js` driftpoeng og steder, `oppdrag.js` oppdrag og ruter, `fots.js` spilleren til fots, `pizzabygg.js`, `pizzarom.js` og `pizzeria.js` Pizzabakeren.
- `data/`, `tex/`, `modell/` – ferdige data som spillet laster.
- `lib/` – three.js r188 (MIT).
- `verktoy/` – Python-scriptene som lagde dataene. Rekkefølge: `hent_overture.py`, OSM-utsnitt lagret som `osm.xml`, `hent_hoyder.py`, `bygg_veier.py`, `bygg_bygninger.py`, `kirke.py`, `bygg_trafikk.py`, `brutillop.py`, `bygg_detaljer.py`, `bygg_himmel.py`, `bygg_traer.py`, `bygg_materialer.py`, `bygg_biler.py`, `bygg_oppdrag.py`, `bygg_pizzabakeren.py`.

Brøytekanten regnes ut både i shaderen og i fysikken: `snoH` i `js/delt.js` finnes i GLSL og JavaScript, og de to må være like.

## Kilder og lisenser

- Kart: © OpenStreetMap-bidragsytere (ODbL) og Overture Maps Foundation
- Høyder, terreng og laserdata: © Kartverket
- Materialer, himmel og gran: Poly Haven (CC0)
- Bil: «Ferrari 458 Italia» av vicent091036 (sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), hentet fra eksemplene i three.js. Flere prosjekter oppgir lisensen som CC BY 4.0, men det er ikke kontrollert hos Sketchfab. Sjekk lisensen der før spillet deles offentlig. Usynlige trekanter er fjernet, og materialer, skilt og instrumenter er nye. Spillet er uoffisielt og ikke tilknyttet Ferrari.
- Trafikkbiler: småbil (også brukt som SUV), pickup, buss og hjul fra [Gazebo Models](https://github.com/osrf/gazebo_models) (© 2012 Nathan Koenig, CC BY 3.0). Prius fra [car_demo](https://github.com/osrf/car_demo) (Open Source Robotics Foundation, Apache 2.0). Forenklet, samlet i ett teksturark og gitt nye lakkfarger.
- three.js: MIT, se `lib/LICENSE-three.txt`

Grafikkgrense å huske på: telefoner tåler vanligvis 16 teksturer per shader, og bakkeshaderen bruker alle 16.

## Bilen

Ferrari 458 med taket nede. Akselavstand, hjul og mål kommer fra modellen. Omtrentlige fabrikktall for motor (570 hk, 540 Nm, 9000 omdreininger), sju gir, vekt og vektfordeling ligger øverst i `js/bil.js`. «Kjørehjelp: På» gir mer vintergrep enn en ekte bakhjulsdrevet bil har; «Av» gir den krevende utgaven.

Modellen lages slik: `verktoy/ferrari.mjs` pakker ut originalen, `verktoy/ferrari_synlig.js` finner hvilke trekanter som kan ses, og `verktoy/ferrari.mjs` skriver `modell/ferrari.glb`. Bruken står øverst i filene.

**Lyd på iPhone:** vanlig nettlyd dempes av lydløs-bryteren. Spillet ber om å regnes som medieavspilling. Hjelper ikke det, har menyen «Test lyd» og «Nei, prøv en annen måte», som sender lyden gjennom en medieavspiller. Valget huskes.
