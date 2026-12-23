# Maps of the Danube lands before 1570 (KAN-553)

What the project's early maps are, who holds them, and what is still missing before they
can be used as witnesses for Wallachia and Moldavia. The dated reading log is in
[the archive](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/research/stage-3/pre-1570-witnesses.md).

**No map has yet been read for what it shows of the Romanian lands.** That needs a person
looking at the image: the Danube mouths, Chilia and Cetatea Albă on the sea charts, Dacia
on Ptolemy, the road stations on the Peutinger table, and the lower Danube on Fra Mauro.

## The ten records

| Record                | Holder and shelfmark                            | Still open                                                                    |
| --------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `ptolemy`             | None named                                      | The image names no manuscript. Replace it with a copy whose holder is known   |
| `peutinger`           | Austrian National Library, from Commons only    | The library's own record and image terms: its site does not answer            |
| `carta-pisana`        | BnF, GE B-1118 (RES)                            | The date: the catalogue gives both "ca 1270" and about 1275 to 1300           |
| `trade-vesconte-1311` | Archivio di Stato di Firenze, from Commons only | **The image is a modern drawing, not the chart.** Shelfmark; a photograph     |
| `trade-vesconte-1321` | Lyon municipal library, from Commons only       | No catalogue record found. Its image library is offline until the end of 2027 |
| `trade-loc-portolan`  | Library of Congress, G5672.M4P5 13-- .P6        | Nothing. Dated 1320 to 1350; the record's 1335 is the midpoint                |
| `trade-bianco-1436`   | Biblioteca Nazionale Marciana                   | Shelfmark; an image                                                           |
| `fra-mauro`           | Biblioteca Nazionale Marciana                   | Shelfmark                                                                     |
| `trade-roselli-1466`  | James Ford Bell Library, from Commons only      | The library's own record: its site refuses automated requests                 |
| `trade-agnese-1544`   | Library of Congress, G1001 .A4 1544             | An image: the library says the atlas is free to use                           |

"From Commons only" means that Wikimedia Commons credits that institution and nobody has
read the institution's own catalogue.

## Settled on the move to this repository

- **Fra Mauro is dated c. 1450**, not 1459. The Marciana, which holds the map, says
  ["all'anno 1450 ca."](https://bibliotecanazionalemarciana.cultura.gov.it/patrimonio/patrimonio-librario/il-mappamondo-di-fra-mauro/)
- **The Vesconte 1311 image is labelled as a drawing.** Commons describes the file as a
  sketch of the chart, and its scale bar is in modern type. The site credited it as the
  chart itself. Whether to keep showing it is the author's call.
- **The Agnese atlas is the Library of Congress copy.** The archive left open which of the
  workshop's many atlases was meant. The essay's own manifest already names
  [item 98687206](https://www.loc.gov/item/98687206/).

- **The Library of Congress portolan opens in the zoom viewer**, from the library's own
  scan. The library says the collection is free to use and reuse.

## What the holders allow

- **BnF (`carta-pisana`, and its Ruscelli).** Gallica's terms, read on 16 December 2026:
  non-commercial reuse is free with the line "Source gallica.bnf.fr / BnF". Commercial
  reuse is paid.
- **Marciana (`fra-mauro`, `trade-bianco-1436`).** Study copies carry a digital watermark,
  and publishing an image needs an authorisation request.
- **Austrian National Library, Florence, Lyon, Minnesota.** Not read.

**The Carta Pisana has a zoomable scan that the record does not use yet:**
`https://gallica.bnf.fr/iiif/ark:/12148/btv1b52503226n/f1/info.json`. Gallica answers a
browser but refuses scripts, so try it in the site's viewer before adding it, and change the
credit to Gallica's line.

## Leads, not facts

- **The Carta Pisana may show the Danube mouths.** The BnF catalogue describes its coasts as
  running "jusqu'aux bouches du Danube", with part of the Crimea. Start the reading there.
- **Bianco's shelfmark** may be It. Z. 76 (=4783). A Commons gallery gives "Fondo Ant. It.
  Z.76", and the Marciana lists that number among its digitised manuscripts, without a
  title. Neither is a catalogue record of the atlas.
- **Lyon Ms 179** is a portolan of four charts with no maker named. It does not match the
  1321 atlas, so it was not taken for it.

## Ruscelli, _Tabula Europae IX_ (1561): the BnF copy

The author decided on 25 November 2026 not to buy one, and to record a library's copy. On
23 December 2026 they chose the BnF's, GE FF-9159 (1-3 RES), over the David Rumsey copy
(list no. 11311.026) picked a week earlier. The BnF's terms are simpler: free for
non-commercial use with its credit line, and no share-alike condition.

**The record is written below but not in `data/maps/` yet.** It belongs with _Terra
Sigillata_ (`dacia`), which is live, and the build refuses a held map under a live essay. So
adding it publishes it. Before that, a person needs to:

- look at the plate, [view 405 on Gallica](https://gallica.bnf.fr/ark:/12148/btv1b550134351/f405.item).
  Only AI has seen it. Dacia lies between Pannonia, the Moesias and the Black Sea; and
- check that the image address opens in a browser. It follows Gallica's pattern, but Gallica
  refuses scripts, so it is untested.

Then save it as `data/maps/ruscelli-tabula-ix-1561.yaml` with a release date, and raise the
two map counts in `src/lib/map-records.test.ts` by one.

```yaml
# Terra Sigillata (Dacia)

id: ruscelli-tabula-ix-1561
releaseAt: 'YYYY-MM-DD' # the day it goes live
room: border
secondaryRooms:
  - map
title: Ptolemy's ninth map of Europe, in Ruscelli's Geografia
year: 1561
essaySlug: dacia
region: Venice
coords: [12.34, 45.44]
blurb: Ptolemy's Dacia, engraved in Venice for Ruscelli's Italian translation of the Geography.
cartographer: Claudius Ptolemy, translated by Girolamo Ruscelli
publisher: Vincenzo Valgrisi, Venice
edition: La Geografia di Claudio Tolomeo alessandrino (Venice, Valgrisi, 1561)
custody: institutional
repository: Bibliothèque nationale de France, Cartes et plans
repositoryId: GE FF-9159 (1-3 RES)
sourceUrl: https://catalogue.bnf.fr/ark:/12148/cb41615099z
uncertainties:
  - field: attribution
    question: Who drew and engraved the 1561 plates has not been read from a source.
    wouldResolve: A bibliography of the Italian editions of Ptolemy that names the engravers.
images:
  - src: https://gallica.bnf.fr/iiif/ark:/12148/btv1b550134351/f405/full/1600,/0/native.jpg
    alt: Engraved plate headed Europae Tabula IX, with Dacia between Pannonia, the Moesias and the Black Sea
    credit: Source gallica.bnf.fr / Bibliothèque nationale de France
    license: Public domain; free for non-commercial use with the credit line
tags:
  - Ptolemy
  - Dacia
  - Danube
  - atlas
```

It has no size. The 19 x 25 cm in the archive is the Rumsey copy's.

## Also noted

- **Mercator, _Walachia, Servia, Bulgaria, Romania_ (1589)**, in the national library at
  Skopje, [Library of Congress item 2021668532](https://www.loc.gov/item/2021668532/). It
  is later than 1570. It names Târgoviște as the voivode's seat, and is the main map of the
  [Târgoviște essay](../editorial/targoviste-seat-press-and-frontier/brief.md).
- **Ortelius, _Romaniae descriptio_** shows Thrace, not the Romanian lands.
- **Italian state holdings.** Article 108 of the Italian heritage code lets a non-profit
  publish lawfully acquired images for study, if they cannot be reused for profit. Whether
  this site meets that condition is for the author to judge.
