---
id: layer-dacia-limes-lines
title: 'Roman Dacia: frontier lines'
summary: Three frontiers drawn by joining World Heritage sites in order. The dashed line shows sequence, not a mapped rampart.
docType: layer
pattern: B
programme: dacia
layerId: dacia-limes-lines
lifecycle: published
lastReviewed: '2027-01-02'
referencesDocIds:
  - method-dacia-shared-gis
  - data-fields-dacia
relatedLayerIds:
  - dacia-limes-sites
  - dacia-roman-network
  - dacia-roman-sites
relatedCollectionIds:
  - corpus-chartarum-daciae
  - roman-geography
relatedEssaySlugs:
  - dacia
citation:
  version: 'dacia-limes-lines-1.0'
  licence: 'CC BY-SA 4.0'
technicalLinks:
  - label: Shared GIS methodology
    href: 'https://github.com/vladsimion/terra-chartarum/blob/main/docs/dacia/shared-gis-layers.md'
---

## What you are looking at

The Porolissensis, Alutanus and Transalutanus frontiers as dashed lines, each
joining the sites that stand on it.

## How to read this layer

**The sites are evidence; the line between them is not.** It shows that these
places follow one another along a frontier. It is not a rampart, a road or a
boundary traced on the ground.

Gaps longer than 40 km are left open. There are two: on the Olt between Buridava
and Slăveni, and on the Transalutanus between Câmpulung and Mareș. An open gap
means the source lists no site there, not that there was no frontier.

## Historical scope

AD 106 to 271. The Limes Transalutanus ends in 245, because it was given up
before the province was.

## Sources and evidence

The sites come from UNESCO's open
[World Heritage List](https://data.unesco.org/explore/dataset/whc001/), which
gives each component part of _Frontiers of the Roman Empire – Dacia_ (inscribed
2024, no. 1718) a reference, a name and a position.
[The frontier sites layer](/atlas/layers/dacia-limes-sites/) shows them as
points.

## Reconstruction and uncertainty

The order of the sites and the joins between them are this project's, so the
lines are typed `editorial_reconstruction` with low confidence. They replace
three corridors that earlier versions of the roads layer drew by hand.

## Data fields

`sector`, `confidence`, `geometry_provenance` and `review_status`. See
[the Dacia data fields](/atlas/handbook/data-fields/dacia/).

## Data and downloads

GeoJSON under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
the licence of the source: anything adapted from this layer must carry it too.
Attribution: _UNESCO World Heritage List (data.unesco.org), CC BY-SA 4.0; sites
selected, assigned to frontiers and joined by Terra Chartarum._
