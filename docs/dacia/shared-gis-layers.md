# The shared Dacia GIS family

Four packages under [`data/dacia/gis/`](../../data/dacia/gis/), compiled by
`make dacia` into six Atlas layers. They are shared: no trench owns them, and
each is meant to be reused by whichever trench needs a baseline, a boundary or a
sheet footprint.

| Package              | Ticket  | Atlas layers                               |
| -------------------- | ------- | ------------------------------------------ |
| `roman-dacia`        | KAN-341 | `dacia-roman-sites`, `dacia-roman-network` |
| `limes-sites`        | KAN-341 | `dacia-limes-sites`, `dacia-limes-lines`   |
| `principalities`     | KAN-342 | `dacia-principalities`                     |
| `josephinian-sheets` | KAN-343 | `dacia-josephinian-sheets`                 |

The Roman baseline ships as two layers because the Atlas takes one render hint
per layer, not because it is two datasets. Both are compiled from one table.

## The rule the family is built on

**Geometry is typed by where it came from, and the type is checked.** The
`geometry_provenance` vocabulary was frozen at KAN-330 for exactly this: from
`source_geometry` at one end, through `georeferenced_source` and
`scholarly_reconstruction`, to `editorial_reconstruction` and
`display_generalisation` at the other.

Nothing in this family is digitised from a source sheet. That is not a caveat in
prose - the validator rejects any row here that claims `source_geometry` or
`georeferenced_source`, and the road, limes and principality geometry files must each carry
`surveyedGeometry: false` and a recorded justification. When the first digitised
layer arrives it will have to come with the change that permits it, which is the
point: the rule makes an upgrade in confidence a visible edit rather than a
quiet one.

## Roman Dacia (KAN-341)

`roman-dacia.csv` holds two kinds of feature, and neither has geometry of its
own.

- A **site** is a CND place. The row names a `place_id` and nothing else
  spatial; the build reads that place's reference location and carries the
  corpus's own `ref_geometry_provenance` onto the feature. This is what keeps
  the baseline from becoming a second, drifting copy of coordinates the corpus
  already holds, and it is why the validator refuses a site whose `place_id`
  does not resolve.
- A **road** is an ordered list of those same places (`via_place_ids`) and a
  chain of segments (`via_segment_ids`) from
  [Itiner-e static version 2024](https://doi.org/10.5281/zenodo.17122148), v1.3,
  CC BY 4.0. It is declared `scholarly_reconstruction`. Itiner-e marks almost
  all of this length conjectured, so the class goes no higher. The validator
  checks that the segments meet, that the course passes within a kilometre of
  every station in order, and that the source is credited.
  The segments live in `roman-dacia-roads.geojson`, written by
  `scripts/dacia/import_itinere.py` from the published GeoJSON, which is too large
  to keep here. To change a route, edit `via_segment_ids`, download the source and
  rerun the script, then `make dacia`. An `itn-` id is the segment's zero-based
  position in that exact file, because the source publishes no stable id there; the
  script refuses any file with a different checksum. The file's coordinates are in
  EPSG:3395, and the script converts them.

Only the six named roads are imported, not Itiner-e's whole Dacian network.

The identifications follow the Barrington Atlas and TIR L-34/L-35. Those works
are in copyright; this layer cites them and reproduces nothing from them, which
is what `rights_status: in_copyright` records.

## The three limes

`limes-sites.csv` holds 194 of the 277 component parts of the World Heritage
property _Frontiers of the Roman Empire – Dacia_ (no. 1718), and
`limes-sectors.json` holds the source, the dates and a note for each frontier.
They compile to two layers, `dacia-limes-sites` and `dacia-limes-lines`.

- **What is UNESCO's:** the reference, name and position of each part. Positions
  are whole arc-minutes, so about a kilometre at worst.
  `scripts/dacia/import_limes.py` refreshes them.
- **What is ours:** `sector`, `position` (on or off the line) and `line_order`.
  Parts that share a rounded position share a `line_order`.
- **The lines are `editorial_reconstruction`.** They join sites in order, and a
  gap longer than `openGapKm` stays open.

**This pair is CC BY-SA 4.0, not CC BY.** The source is share-alike, so the table
and both layers carry its licence. That is why they are not part of the roads
layer, and why they are built outside the CND release manifest, which declares
one CC BY licence for everything in it. The validator refuses a change of
licence.

`vd-roman-baseline-geometry` stays open: whether sourced sites with editorial
joins satisfy Terra Sigillata's data gate is an editor's decision.

Two sources were looked at and not used. The Pleiades "Limes Daciae" line is the
curve of a printed map label. The Ancient World Mapping Center's unlabelled wall
in Muntenia runs about 7 km from UNESCO's point for the Transalutanus rampart.

## Principality phases, 1526-1859 (KAN-342)

Sixteen phases across seven polities. **Change over time is phases, not one
polygon**, and the validator enforces the arithmetic: a phase must begin in the
year of the instrument that opened it, and two phases of one polity may not
overlap in time. An overlap means a boundary was moved on one side of a treaty
and not the other.

Bounds are inclusive at both ends, because the Atlas filter is `valid_from <=
year <= valid_to`. A phase therefore ends the year _before_ the instrument that
replaced it - Wallachia-with-Oltenia runs to 1717 and the reduced phase begins
in 1718 - or both would render on the changeover year, which is the overlap the
validator refuses.

The phases exist because the territory moved:

| Year | Instrument          | What changes                                    |
| ---- | ------------------- | ----------------------------------------------- |
| 1526 | Mohács              | Wallachia and Moldavia under Ottoman suzerainty |
| 1538 | Suleiman's campaign | The Budjak to direct Ottoman rule               |
| 1541 | Fall of Buda        | Transylvania becomes a principality             |
| 1699 | Karlowitz           | Transylvania to the Habsburgs                   |
| 1718 | Passarowitz         | Oltenia to Habsburg administration              |
| 1739 | Belgrade            | Oltenia restored to Wallachia                   |
| 1775 | Habsburg annexation | Bukovina detached from Moldavia                 |
| 1812 | Bucharest           | Bessarabia to Russia                            |
| 1856 | Paris               | Southern Bessarabia back to Moldavia            |

**Modern national borders are never used as proxies.** A 1947 line drawn over
1718 makes Habsburg Oltenia invisible. The GeoJSON carries
`derivedFromModernBorders: false` as a checked field.

`scripts/dacia/import_principalities.py` builds the outlines. It assembles each
border once and cuts the territories from the result, so neighbours share a line
with no gap or overlap.

- **Land borders** come from OpenHistoricalMap (CC0). The script refuses its
  rivers, which look like OpenStreetMap's (ODbL), and any way that names a
  modern-border dataset.
- **Rivers and coast** come from Natural Earth (public domain).
- **The Budjak line** from the Yalpug to the Dniester is drawn by hand.

**What was checked.** The line of 1856 passes the landmarks of article XX of the
Treaty of Paris in order, and leaves Bolgrad to Moldavia, as Holland (1885) says
the commissioners did. Less than 3% of any land border lies within 1 km of a
present-day state border. Against all present-day administrative lines the share
is higher: 72% on Bukovina's outer edge, 64% between Wallachia and the Banat, 43% between Wallachia and
Transylvania, 32% between Wallachia and Moldavia. Old and new lines may follow the
same crest, but OpenHistoricalMap names no source for much of it, so tracing cannot be ruled
out.

The outlines therefore stay `editorial_reconstruction` with low confidence, and
`vd-principality-envelopes` stays open. Not cut out: Chilia and Cetatea Albă
before 1538, Hotin from 1713, and Turnu, Giurgiu and Brăila until 1829.

## Josephinian sheet index (KAN-343)

Fifteen footprints over the First Military Survey of Transylvania, 1769-1773,
one for each Transylvanian place in the frozen pilot.

`covers_place_ids` is **recomputed from the footprint at build time** rather
than trusted from the table: a sheet that claims a place outside its own bounds
is a mistake the build should catch, whichever of the two is wrong, and the
validator refuses it either way.

Two things this index deliberately does not do:

- **It does not carry the archive's sheet numbers.** Every row's
  `archive_sheet_id` is `pending`. Inventing a plausible-looking Coll./Sectio
  number would be worse than admitting the gap, and the debt that records it
  blocks Trench A's research gate - the Iosephina stela's attestations cannot be
  reviewed without a sheet locator, and this index is where one would come from.
- **It redistributes no scan.** The sheets are held by the Kriegsarchiv in
  Vienna and the layer links to the repository that may show one.
  `scan_redistributed` must be `no`, checked on every row.

The footprints are a regular graticule approximating the survey's sheet layout,
not the archive's index geometry, which is why they are typed
`editorial_reconstruction` and confidence `low`.

## Treaty frontiers, 1829-1947 (KAN-352, KAN-353)

Eight lines across seven phases, each attributed to the instrument that made it
and to the years it held.

**No timeless line.** A frontier without a start year is not a phase, and the
validator refuses one. The 1947 restoration is the only open-ended row, because
it is the frontier still in force - and it is recorded as its own phase rather
than as a continuation of 1920, since a frontier restored by instrument is a
separate legal fact from the frontier it restores.

**Three kinds of line, and never one column.** `line_type` separates a
`proposal` from the `treaty_line` an instrument actually fixed and from a later
`reconstruction`. The Atlas carries that distinction in the dash pattern and the
stroke width as well as the colour, so the difference survives for a reader who
cannot use colour: a proposal is dotted and thin, a treaty line solid and heavy.

**Competing lines are kept, not averaged.** Where two sources give different
lines for the same moment, each is a feature and each names the other in
`alternative_of`. The validator enforces the disagreement from both sides - a
phase carrying two lines where only one declares the conflict fails - and
refuses a phase holding two `treaty_line` rows, because a competing line is a
proposal or a reconstruction, not a second instrument claiming the same
authority. The case in the data is the Trianon frontier of 1920 beside de
Martonne's ethnographic proposal for the same zone: one an instrument, one an
argument. Averaging them would produce a frontier nobody proposed and erase the
disagreement the trench exists to show.

The proposal is cited from the Carta Rubra ledger rather than the treaty one, so
a row names which ledger its `source_id` belongs to and the validator resolves it
there. That is what lets a frontier phase cite an ethnographic argument without
either package absorbing the other.

**Nothing here is digitised.** The KAN-351 ledger records the geometry position
of all eight instruments: `no_geometry` for Adrianople and the 1944 armistice,
`commission_geometry_required` for Paris 1856 and Bucharest 1913,
`map_not_georeferenced` for Berlin, Trianon and Paris 1947, and
`annex_map_unacquired` for the Second Vienna Award. Tracing a modern boundary in
their place would launder a 1947 line into an 1829 claim, so the corridors are
drawn, declared editorial, and given low confidence. `vd-treaty-frontier-geometry`
records the debt and blocks Carta Rubra's data gate, since that trench argues
over this frontier.
