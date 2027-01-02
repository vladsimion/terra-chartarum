---
id: layer-dacia-limes-sites
title: 'Roman Dacia: frontier sites'
summary: Forts, towers and earthworks on three frontiers of the province, from the World Heritage listing. Each point can be about a kilometre out.
docType: layer
pattern: B
programme: dacia
layerId: dacia-limes-sites
lifecycle: published
lastReviewed: '2027-01-02'
referencesDocIds:
  - method-dacia-shared-gis
  - data-fields-dacia
relatedLayerIds:
  - dacia-limes-lines
  - dacia-roman-network
  - dacia-roman-sites
relatedCollectionIds:
  - corpus-chartarum-daciae
  - roman-geography
relatedEssaySlugs:
  - dacia
citation:
  version: 'dacia-limes-sites-1.0'
  licence: 'CC BY-SA 4.0'
technicalLinks:
  - label: Shared GIS methodology
    href: 'https://github.com/vladsimion/terra-chartarum/blob/main/docs/dacia/shared-gis-layers.md'
---

## What you are looking at

194 sites on three frontiers of Roman Dacia: the Limes Porolissensis in the
north-west, the Limes Alutanus along the Olt, and the Limes Transalutanus east
of it. Most of the Porolissensis sites are watchtowers.

## How to read this layer

**A point can be about a kilometre from the real place.** The source rounds its
positions to whole arc-minutes, so several neighbouring towers can share one
point. Use the layer to see where a frontier ran, not to find a ruin.

Smaller points stand on the frontier line. Larger points stand off it, such as
the forts behind the Meseș ridge at Buciumi and Porolissum.

## Historical scope

AD 106 to 271, and to 245 on the Limes Transalutanus. These are the dates of the
frontiers. The layer does not date individual sites.

## Sources and evidence

The sites come from UNESCO's open
[World Heritage List](https://data.unesco.org/explore/dataset/whc001/), which
gives each component part of _Frontiers of the Roman Empire – Dacia_ (inscribed
2024, no. 1718) a reference, a name and a position. The listing has 277
parts. The other 83 belong to the western and eastern frontiers, the interior
and the Dacian mountain sites, and are not shown.

## Reconstruction and uncertainty

UNESCO's data does not say which frontier a part belongs to. That assignment,
and whether a site stands on or off the line, is this project's reading of the
positions and has not been through human review.

## Data fields

`sector`, `position`, `confidence`, `geometry_provenance` and `review_status`,
with UNESCO's own reference in `unesco_ref`. See
[the Dacia data fields](/atlas/handbook/data-fields/dacia/).

## Data and downloads

GeoJSON under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/),
the licence of the source: anything adapted from this layer must carry it too.
Attribution: _UNESCO World Heritage List (data.unesco.org), CC BY-SA 4.0; sites
selected, assigned to frontiers and joined by Terra Chartarum._
