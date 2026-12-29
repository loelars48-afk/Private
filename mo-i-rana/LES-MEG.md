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

## Hva er ekte, og hva er tolket?

- **Fra kart- og måledata:** gater, gatenavn, husenes plassering, omriss, høyde og takform, terreng, fjell, trær, jernbane, bruer og navn på virksomheter.
- **Delvis målt:** 831 av 1648 gatelys er funnet i laserdataene. Resten er plassert med jevn avstand langs veiene.
- **Tolket:** fasader, farger, vinduer, interiør, skiltenes utforming, parkerte biler og snø. Mo kirke har takflater tilpasset laserhøydene, men veggdetaljene er tolket.
- **Utelatt:** 481 omriss i kartet, de fleste fordi laserdataene ikke viser noe bygg over 1,9 m der.

## Filer

- `js/` – spillet. `hoved.js` starter alt, `terreng.js` bakke og snø, `bygg.js` hus, `ting.js` lys, trær, skilt og vær, `bil.js` fysikk, `post.js` bildebehandling, `beroring.js` berøringsstyring.
- `data/`, `tex/`, `modell/` – ferdige data som spillet laster.
- `lib/` – three.js r188 (MIT).
- `verktoy/` – Python-scriptene som lagde dataene. Rekkefølge: `hent_overture.py`, OSM-utsnitt lagret som `osm.xml`, `hent_hoyder.py`, `bygg_veier.py`, `bygg_bygninger.py`, `kirke.py`, `brutillop.py`, `bygg_detaljer.py`, `bygg_himmel.py`, `bygg_traer.py`, `bygg_materialer.py`.

Brøytekanten regnes ut både i shaderen og i fysikken: `snoH` i `js/delt.js` finnes i GLSL og JavaScript, og de to må være like.

## Kilder og lisenser

- Kart: © OpenStreetMap-bidragsytere (ODbL) og Overture Maps Foundation
- Høyder, terreng og laserdata: © Kartverket
- Materialer, himmel og gran: Poly Haven (CC0)
- Bil: «Car Concept», Eric Chadwick og Unity Fan, fra Khronos glTF Sample Assets, CC BY 4.0. Omlakkert, med nytt skilt og forenklet geometri
- three.js: MIT, se `lib/LICENSE-three.txt`

Grafikkgrense å huske på: telefoner tåler vanligvis 16 teksturer per shader, og bakkeshaderen bruker alle 16.
