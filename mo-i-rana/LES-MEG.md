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
| C | bytt kamera (bak, panser, førersete, lavt) |
| Dra med musa | se rundt |
| R | tilbake på veien |
| M / F / Esc | lyd / bildefrekvens / meny |

**Mobil og nettbrett:** trykk på pilene nede til venstre for å svinge (eller dra i feltet), og hold inne Gass nede til høyre. Brems i ro gir rygging. Knappene kommer fram av seg selv på berøringsskjerm, og grafikken starter på «Lav». Oppløsningen senkes automatisk hvis bildefrekvensen faller under 28. Liggende format gir best oversikt.

## Driftpoeng, nordlys og steder

Alt er frivillig og kan slås av i menyen. Rekord og funne steder lagres i nettleseren.

- **Driftpoeng** (`js/moro.js`): vinkel × fart × tid, ganget med 1–5 etter hvor lenge skrensen varer. Poengene teller når bilen er rett igjen, og ryker ved krasj. Med «Kjørehjelp: På» holder `hold()` i `js/bil.js` skrensen: håndbrekk i sving starter den, gassen holder den, styringen velger vinkelen. Uten håndbrekk er kjøringen uendret, og med «Driftpoeng: Av» er også håndbrekket som før.
- **Nordlys** (`NORD` i `js/delt.js`): bånd i et tenkt plan over byen, med svakt gjenskinn på snø og fjord. En syklus varer 200 sekunder.
- **Havmannen** (`js/havmann.js`): plassering fra OpenStreetMap, bekreftet av et 6,4 m høyt laserpunkt under én meter unna. Samlet høyde 10,15 m (Store norske leksikon), ni steinblokker (Lokalhistoriewiki), ryggen mot byen. Kroppsformen, den nøyaktige retningen og flomlysene er tolket. Skulpturen er et opphavsrettslig vernet kunstverk av Antony Gormley; avklar bruken før spillet deles offentlig.
- **Steder**: åtte kjente steder med plassering fra OpenStreetMap, listet i `STEDER` i `js/moro.js`.

## Hva er ekte, og hva er tolket?

- **Fra kart- og måledata:** gater, gatenavn, husenes plassering, omriss, høyde og takform, terreng, fjell, trær, jernbane, bruer og navn på virksomheter.
- **Delvis målt:** 831 av 1648 gatelys er funnet i laserdataene. Resten er plassert med jevn avstand langs veiene.
- **Tolket:** fasader, farger, vinduer, interiør, skiltenes utforming, parkerte biler og snø. Mo kirke har takflater tilpasset laserhøydene, men veggdetaljene er tolket.
- **Utelatt:** 481 omriss i kartet, de fleste fordi laserdataene ikke viser noe bygg over 1,9 m der.

## Filer

- `js/` – spillet. `hoved.js` starter alt, `terreng.js` bakke og snø, `bygg.js` hus, `ting.js` lys, trær, skilt og vær, `bil.js` fysikk, `post.js` bildebehandling, `beroring.js` berøringsstyring, `havmann.js` skulpturen, `moro.js` driftpoeng og steder.
- `data/`, `tex/`, `modell/` – ferdige data som spillet laster.
- `lib/` – three.js r188 (MIT).
- `verktoy/` – Python-scriptene som lagde dataene. Rekkefølge: `hent_overture.py`, OSM-utsnitt lagret som `osm.xml`, `hent_hoyder.py`, `bygg_veier.py`, `bygg_bygninger.py`, `kirke.py`, `brutillop.py`, `bygg_detaljer.py`, `bygg_himmel.py`, `bygg_traer.py`, `bygg_materialer.py`.

Brøytekanten regnes ut både i shaderen og i fysikken: `snoH` i `js/delt.js` finnes i GLSL og JavaScript, og de to må være like.

## Kilder og lisenser

- Kart: © OpenStreetMap-bidragsytere (ODbL) og Overture Maps Foundation
- Høyder, terreng og laserdata: © Kartverket
- Materialer, himmel og gran: Poly Haven (CC0)
- Bil: «Ferrari 458 Italia» av vicent091036 (sketchfab.com/models/57bf6cc56931426e87494f554df1dab6), hentet fra eksemplene i three.js. Flere prosjekter oppgir lisensen som CC BY 4.0, men det er ikke kontrollert hos Sketchfab. Sjekk lisensen der før spillet deles offentlig. Usynlige trekanter er fjernet, og materialer, skilt og instrumenter er nye. Spillet er uoffisielt og ikke tilknyttet Ferrari.
- three.js: MIT, se `lib/LICENSE-three.txt`

Grafikkgrense å huske på: telefoner tåler vanligvis 16 teksturer per shader, og bakkeshaderen bruker alle 16.

## Bilen

Ferrari 458 med taket nede. Akselavstand, hjul og mål kommer fra modellen. Omtrentlige fabrikktall for motor (570 hk, 540 Nm, 9000 omdreininger), sju gir, vekt og vektfordeling ligger øverst i `js/bil.js`. «Kjørehjelp: På» gir mer vintergrep enn en ekte bakhjulsdrevet bil har; «Av» gir den krevende utgaven.

Modellen lages slik: `verktoy/ferrari.mjs` pakker ut originalen, `verktoy/ferrari_synlig.js` finner hvilke trekanter som kan ses, og `verktoy/ferrari.mjs` skriver `modell/ferrari.glb`. Bruken står øverst i filene.

**Lyd på iPhone:** vanlig nettlyd dempes av lydløs-bryteren. Spillet ber om å regnes som medieavspilling. Hjelper ikke det, har menyen «Test lyd» og «Nei, prøv en annen måte», som sender lyden gjennom en medieavspiller. Valget huskes.
