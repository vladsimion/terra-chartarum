---
id: layer-dacia-principalities
title: 'Principalities and provinces, 1526-1859'
summary: Wallachia, Moldavia and Transylvania as dated phases rather than one timeless outline - and the outlines are approximate, not surveyed boundaries.
docType: layer
pattern: B
programme: dacia
layerId: dacia-principalities
lifecycle: published
lastReviewed: '2027-01-02'
referencesDocIds:
  - method-dacia-shared-gis
  - data-fields-dacia
relatedLayerIds:
  - dacia-treaty-frontiers
relatedCollectionIds:
  - corpus-chartarum-daciae
relatedEssaySlugs:
  - dacia
citation:
  version: 'dacia-principalities-2.0'
  licence: 'CC BY 4.0'
technicalLinks:
  - label: Shared GIS methodology
    href: 'https://github.com/vladsimion/terra-chartarum/blob/main/docs/dacia/shared-gis-layers.md'
---

## What you are looking at

Sixteen territorial phases across seven polities, covering the three hundred years
between Mohács and the union of the principalities. Habsburg Oltenia, Bukovina,
the Ottoman Budjak and Russian Bessarabia appear when they existed and not
before.

## How to read this layer

The point of the phasing is that there is no single "Wallachia" shape. A
principality that changed overlord, lost a province and regained it is drawn as
several dated features, and the year slider shows you which arrangement was in
force.

`sovereignty` records what kind of authority held the ground; `suzerain` names
the overlord where there was one. Tributary autonomy under the Porte is not the
same as direct rule, and the layer keeps them apart rather than colouring both
as "belonging to".

## Historical scope

1526 to 1859, as dated phases. Each feature carries its own validity range.

## Sources and evidence

- **Borders:** [OpenHistoricalMap](https://www.openhistoricalmap.org/), a public
  domain map edited by volunteers.
- **Rivers and coast:** [Natural Earth](https://www.naturalearthdata.com/).
- **Phases:** Hertslet, _The Map of Europe by Treaty_.
- **Southern Bessarabia, 1856:** the treaty texts in
  [Holland (1885)](https://en.wikisource.org/wiki/The_European_Concert_in_the_Eastern_Question/Chapter_6).
  The line follows the landmarks the treaty names, and runs north of Bolgrad, as
  the commissioners drew it in 1857.

The instruments that moved these boundaries after 1829 are documented in
[the treaty frontier ledger](/atlas/handbook/evidence/dacia-treaty-frontiers/).

## Reconstruction and uncertainty

**These outlines are approximate.** They show roughly what was held, and they are
not survey boundaries. Three things to know:

- **Much of the line has no named source.** OpenHistoricalMap often does not say
  where a border came from. Along the Carpathians, parts of it run beside
  present-day county lines. The mountains may explain that, or a mapper may have
  traced them.
- **The Budjak line is the weakest.** It follows the Yalpug, then the Upper Trajan
  Wall and the Botna, drawn by hand. It was settled only in the seventeenth
  century, and the layer shows it from 1538.
- **Small Ottoman districts are not cut out:** Chilia and Cetatea Albă before
  1538, Hotin from 1713, and the bridgeheads at Turnu, Giurgiu and Brăila until 1829.

See [the shared Dacia GIS method](/atlas/handbook/methods/dacia-shared-gis/) for
the rule the whole family is built on.

## Data fields

`polity_id`, `sovereignty`, `suzerain`, `confidence` and `review_status` are
filterable. Their meanings are in
[the Dacia data fields](/atlas/handbook/data-fields/dacia/).

## Data and downloads

GeoJSON under CC BY 4.0. Attribution: _Terra Chartarum; borders adapted from OpenHistoricalMap (CC0), rivers and coast from Natural Earth; territorial phases after Hertslet and Holland._
