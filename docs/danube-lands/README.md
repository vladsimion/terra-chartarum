# Danube lands: princely seats, Vlach mentions, river names, corridors and printed books

Five research datasets that were built in `terra-chartarum-next` and moved here
when that repository was archived. They serve two programmes: Wallachia and
Moldavia (KAN-541) and Transylvania (KAN-540).

**Status: held research. No person has verified any of the pages cited.** Almost
all rows were proposed by AI, mostly from machine-read (OCR) text. Some dates and the first summaries
come from general knowledge, as the notes say. Every locator is `pending`. Nothing here is drawn on the
Atlas, cited by an essay or shown to readers.

| Dataset        | Ticket  | Rows                                     | What a row says                                               |
| -------------- | ------- | ---------------------------------------- | ------------------------------------------------------------- |
| Princely seats | KAN-554 | 89 intervals, 169 charters               | One prince is attested holding court at one seat over a span  |
| Vlach mentions | KAN-558 | 14 mentions, 15 passages                 | One source places the Vlachs, or Romance speech, at one place |
| River names    | KAN-559 | 11 forms, 8 derivations with 8 citations | One source writes a river's name in one form, at one date     |
| Corridors      | KAN-596 | 4 lines                                  | A connection ran between these places, by this pass or plain  |
| Printed books  | KAN-595 | 4 editions, 7 passages                   | One book was made at one place, and who printed it            |

```text
data/danube-lands/
  residence-intervals.csv   princely seats
  vlach-mentions.csv        6th to 13th century
  hydronym-forms.csv        written forms of river names
  corridors.geojson         routes across the Carpathians
  hydronym-derivations.csv  how scholars say each name reached Romanian
  editions.csv  edition-places.csv  edition-people.csv  printers.csv
                            printed books, 1508 to the 1560s
  evidence.csv              the charter, passage or study behind each row
  sources.csv  places.csv  princes.csv
```

`npm run danube:validate` checks the tables, and runs inside `npm run build`.
`npm run danube:test` tests the rules. A new table also has to be listed in
`data/contracts/registry-sources.json`, which `npm run registries:validate` reads.

`sources.csv` also holds the sources for the
[Transylvania programme](../transylvania/romanian-emergence-sources.md) that no row cites
yet. The early maps of the region are in [Maps before 1570](pre-1570-witnesses.md).

## Reading the tables

- **Evidence points at rows.** `evidence.csv` has one line per charter, passage or
  study, and `target_id` names the row it supports. River-name forms carry their own
  source and locator instead.
- **Places already in the Corpus Nominum Daciae are referenced, not copied.** The
  five main seats are in `data/dacia/places.csv`. `places.csv` here holds the rest.
- **Dates** are EDTF: a year, month or day, with `~` for approximate. Negative years
  are astronomical, so `-0439` is 440 BC.
- **Confidence** uses the scale the rows were graded on (`secure`, `probable`,
  `possible`, `conjectural`, `unsupported`, `unknown`). Do not convert it to
  `high`, `medium` and `low`: the criteria differ.
- **`origin_id`** is the record's number in the archived repository. The `ri-`, `vm-`,
  `hf-`, `hd-`, `cor-`, `evidence-` and `bibliography_entry-` ids are unchanged. Never reuse or renumber an id.
- **`note`** keeps the archived record's reading notes word for word. They mention
  `TCX-` tickets, `ADR` decisions and "the plan" from that repository. The printed
  books are the exception: their notes were rewritten on the move.

To record that you have read a page, set `locator_state` to `verified` and fill in
`reviewer` and `review_date`. The validator refuses one without the other.

## The rules

### Princely seats

- An interval is written by a person, not computed from charter dates. A charter
  shows where the chancery was that day, and princes issued charters while travelling.
- One interval per prince per seat. Intervals may overlap, and a span does not say
  that the prince reigned or stayed there without a break.
- The ends are the dates of the first and last charter filed as evidence, unless
  `reconstruction` is `yes`.
- Charters come from one chancery, so alone they allow at most `probable`. `secure`
  also needs a source from outside it and more than one day.
- A town counts as a princely seat only because it has an interval.

### Vlach mentions

- `ethnonym` means the passage names the people. `speech` means it records words of a
  Romance language. They support different claims, so keep them apart.
- The row carries the date the passage reports. The evidence carries the date its
  source was written.
- Confidence rates only "this source places them here, then". It says nothing about
  continuity or ethnicity.
- A contested passage, or one known only from sources written over a century later,
  allows at most `possible`. `secure` needs two independent sources and a page someone
  has read. `derived_evidence` lists passages copied from another source.
- A region, or a place no cited source locates, has no coordinates. Never pin it.
- Charters naming Vlachs do not belong here.
- North of the Danube there are almost no such passages between about 271 and 1000.
  The dataset does not decide whether sources were lost or were silent.

### River names

- `form_language` is the language of the text, never the origin of the name.
- Confidence on a form rates only the identification of the river. A contested one
  allows at most `possible`, and `secure` needs a page someone has read.
- A derivation is a scholar's claim: `direct`, `via_slavic`, `via_hungarian` or
  `other`. The project adopts none and proposes none. Confidence on its evidence
  rates only whether the scholar says it.
- When the Corpus Nominum Daciae takes in rivers, give each form its
  `cnd_attestation_id`.

### Corridors

- A corridor is a schematic line with one point per place named in `via`. It says that a
  connection ran this way. **It is not the course of a road**, and nothing was surveyed
  or traced from a map, so `geometry_provenance` is always `generalized_editorial`.
- No evidence is filed for any of the four yet. Until some is, a corridor stays at `low`
  confidence and `candidate`. To file it, use the corridor's id as the `target_id` in
  `evidence.csv`.
- The file is unchanged from the archive, where it was the layer
  [`layer-000001`](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/content/layer/layer-000001.yaml).
- Confidence here is on the Atlas scale (`high`, `medium`, `low`), not the scale of the
  tables.
- A waypoint this repository already places must sit at the same coordinates. The other
  waypoints are not place records, and their coordinates have no cited source.

| Corridor                | Through                                                                |
| ----------------------- | ---------------------------------------------------------------------- |
| `cor-olt-red-tower`     | Sibiu, the Red Tower pass, Râmnicu Vâlcea, Curtea de Argeș, Târgoviște |
| `cor-bran-rucar`        | Brașov, Bran, Rucăr, Câmpulung, Târgoviște                             |
| `cor-oituz`             | Brașov, Târgu Secuiesc, the Oituz pass, Onești, Bacău                  |
| `cor-targoviste-braila` | Târgoviște, Ploiești, Buzău, Brăila                                    |

### Printed books

The rules, the leads and what is still to do are in
[The printing network](printing-network.md).

## Still to do

**Before any of this is published**, someone has to read the cited pages and decide on
release. Then the layer needs an asset, a registration and a Handbook record: see
[Adding a layer](../adding-a-layer.md).

- **Princely seats.** Confirm the coordinates of Siret, Pitești, Gherghița, Târgșor and
  Slatina. Decide the bounds flagged in the archived plan. Charters from 1581 to 1625
  and after 1636 (DRH B vols. IX to XX and XXVI onward) were not available.
- **Vlach mentions.** Choose an edition of Anonymus. Fill in `form` from the page. Give
  the towns coordinates from a cited source: no mention has a located place yet.
- **River names.** Find a form for the Someș, which has none. Add the other scholars'
  derivations: all eight so far come from Drăganu (1933). Decide whether the Maris,
  the Marisos and Jordanes's Aluta are contested identifications.
- **Corridors.** File evidence for each one. The years 1400 to 1700 are one span given to
  all four, with no source. Draw the Prahova valley route, which the archive names as
  missing. Check that every waypoint was a stop in the period. Ploiești is worth checking first: Târgșor, a princely seat in these tables, is close to it.

## Not moved here

- **"Dacia" as a moving name (KAN-560).** Merged into the Corpus Nominum Daciae
  instead: see [the Nomen Errans ledger](../dacia/nomen-errans-ledger.md#merged-from-the-archived-dacia-layer-kan-560).
- **The research plans**, with the reading of each volume, stay in the archive:
  [princely seats](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/research/stage-3/princely-seats.md),
  [Vlach mentions](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/research/transylvania/romanian-emergence/wp4-vlach-mentions.md) and
  [river names](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/research/transylvania/romanian-emergence/wp3-hydronym-forms.md).
  So do the decisions behind the rules, ADRs
  [0029](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0029-residence-intervals.md),
  [0030](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0030-ethnonym-mentions.md) and
  [0031](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0031-hydronym-forms.md).
