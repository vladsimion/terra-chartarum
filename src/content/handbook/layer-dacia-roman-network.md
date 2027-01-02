---
id: layer-dacia-roman-network
title: 'Roman Dacia: roads'
summary: Six roads of the province, along courses published by the Itiner-e project. Almost all of their length is conjectured.
docType: layer
pattern: B
programme: dacia
layerId: dacia-roman-network
lifecycle: published
lastReviewed: '2027-01-02'
referencesDocIds:
  - method-dacia-shared-gis
  - data-fields-dacia
relatedLayerIds:
  - dacia-limes-lines
  - dacia-roman-sites
  - roman-empire-117
relatedCollectionIds:
  - corpus-chartarum-daciae
  - roman-geography
relatedEssaySlugs:
  - dacia
citation:
  version: 'dacia-roman-network-kan341-roads-1.0'
  licence: 'CC BY 4.0'
technicalLinks:
  - label: Shared GIS methodology
    href: 'https://github.com/vladsimion/terra-chartarum/blob/main/docs/dacia/shared-gis-layers.md'
---

## What you are looking at

Six roads of the Roman province. The frontiers are
[a separate layer](/atlas/layers/dacia-limes-lines/).

## How to read this layer

**Nothing here is surveyed.**

A **road** passes attested stations in their attested order, along a course
published by the Itiner-e project. Itiner-e marks each stretch certain,
conjectured or hypothetical, and here almost all of it is conjectured: a
plausible line between known remains, milestones and stations, not a road traced
on the ground. Each road gives its length and how much of it is certain.

## Historical scope

AD 106 to 271.

## Sources and evidence

Road courses come from
[Itiner-e static version 2024](https://doi.org/10.5281/zenodo.17122148) (de Soto,
Pažout, Brughmans and others), which draws here mostly on Fodorean 2013 and the
Barrington Atlas. Six roads are shown; Itiner-e has many more. Dates are the
province's, since Itiner-e does not date most of these roads.

## Reconstruction and uncertainty

These are published reconstructions, typed `scholarly_reconstruction` and no
higher. A smooth, detailed line here is still mostly a conjecture.

See [the shared Dacia GIS method](/atlas/handbook/methods/dacia-shared-gis/) for
the rule behind that.

## Data fields

`confidence`, `geometry_provenance` and `review_status`, with
`length_km` and `certain_km` on roads. See
[the Dacia data fields](/atlas/handbook/data-fields/dacia/).

## Data and downloads

GeoJSON under CC BY 4.0. Attribution: _Road courses from Itiner-e static version
2024 (de Soto, Pažout, Brughmans et al.), CC BY 4.0, extracted, reprojected and
joined._
