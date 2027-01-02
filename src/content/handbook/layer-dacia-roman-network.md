---
id: layer-dacia-roman-network
title: 'Roman Dacia: roads and frontier corridors'
summary: The province as a network - road courses from the Itiner-e dataset, and limes corridors this project drew. The dashes say which is which.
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

Two things in one layer, told apart by line style: the road network of the
province, and the frontier corridors of the limes.

## How to read this layer

**Nothing here is surveyed.**

A **road** passes attested stations in their attested order, along a course
published by the Itiner-e project. Itiner-e marks each stretch certain,
conjectured or hypothetical, and here almost all of it is conjectured: a
plausible line between known remains, milestones and stations, not a road traced
on the ground. Each road gives its length and how much of it is certain.

A **limes corridor** is a band this project drew to show roughly where the
frontier works lay. It is not a line of fortifications traced from the ground.

Roads render solid, corridors dashed, and the two carry different widths, so the
distinction survives without colour.

## Historical scope

AD 106 to 271.

## Sources and evidence

Road courses come from
[Itiner-e static version 2024](https://doi.org/10.5281/zenodo.17122148) (de Soto,
Pažout, Brughmans and others), which draws here mostly on Fodorean 2013 and the
Barrington Atlas. Six roads are shown; Itiner-e has many more. Dates are the
province's, since Itiner-e does not date most of these roads. The limes corridors are editorial
throughout, drawn from published accounts of the frontier works.

## Reconstruction and uncertainty

The gap between evidence and geometry is wide on this layer, which is why the styling makes the gap visible rather than putting it
in a footnote. A reader should be able to tell at a glance which lines are
published reconstructions and which are this project's drawing.

See [the shared Dacia GIS method](/atlas/handbook/methods/dacia-shared-gis/) for
the rule behind that.

## Data fields

`feature_type`, `confidence`, `geometry_provenance` and `review_status`, with
`length_km` and `certain_km` on roads. See
[the Dacia data fields](/atlas/handbook/data-fields/dacia/).

## Data and downloads

GeoJSON under CC BY 4.0. Attribution: _Road courses from Itiner-e static version
2024 (de Soto, Pažout, Brughmans et al.), CC BY 4.0, extracted, reprojected and
joined; frontier corridors drawn by Terra Chartarum._
