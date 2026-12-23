# Danube lands: princely seats, Vlach mentions, river names, printing and corridors

Five research datasets that were built in `terra-chartarum-next` and moved here
when that repository was archived. They serve two programmes: Wallachia and
Moldavia (KAN-541) and Transylvania (KAN-540).

**Status: held research. A person has checked only 25 citations: seven in the printing
network and all 18 for the corridors.** Every other locator is `pending`. Most rows were proposed by AI from
machine-read (OCR) text. Some dates and the first
summaries come from general knowledge, as the notes say. Nothing here is drawn on the
Atlas, cited by an essay or shown to readers.

| Dataset        | Ticket  | Rows                                     | What a row says                                               |
| -------------- | ------- | ---------------------------------------- | ------------------------------------------------------------- |
| Princely seats | KAN-554 | 89 intervals, 169 charters               | One prince is attested holding court at one seat over a span  |
| Vlach mentions | KAN-558 | 14 mentions, 15 passages                 | One source places the Vlachs, or Romance speech, at one place |
| River names    | KAN-559 | 11 forms, 8 derivations with 8 citations | One source writes a river's name in one form, at one date     |
| Printing       | KAN-595 | 6 editions, 4 printers, 17 citations     | One edition was made at one place, by one printer             |
| Corridors      | KAN-596 | 5 corridors, 18 citations                | A route joined these places, in this order                    |

```text
data/danube-lands/
  residence-intervals.csv   princely seats
  vlach-mentions.csv        6th to 13th century
  hydronym-forms.csv        written forms of river names
  hydronym-derivations.csv  how scholars say each name reached Romanian
  editions.csv  printers.csv  the printing network, 1508 to 1547
  corridors.csv             schematic routes across the Carpathians
  evidence.csv              the charter, passage or study behind each row
  sources.csv  places.csv  princes.csv
  settlement-records.csv    candidate sites, 271 to 1200, for the Transylvania programme
```

`npm run danube:validate` checks the tables, and runs inside `npm run build`.
`npm run danube:test` tests the rules.

`sources.csv` also holds the sources for the
[Transylvania programme](../transylvania/romanian-emergence-sources.md) that no row cites
yet. `settlement-records.csv` (KAN-600) is
explained in [Settlement sources](../transylvania/settlement-sources.md). The early maps of the region are in [Maps before 1570](pre-1570-witnesses.md).

## Reading the tables

- **Evidence points at rows.** `evidence.csv` has one line per charter, passage or
  study, and `target_id` names the row it supports. River-name forms carry their own
  source and locator instead. Evidence for an edition may leave `date` blank.
- **Places already in the Corpus Nominum Daciae are referenced, not copied.** The
  five main seats, and six of the corridor stops, are in `data/dacia/places.csv`.
  `places.csv` here holds the rest.
- **Dates** are EDTF: a year, month or day, with `~` for approximate. Negative years
  are astronomical, so `-0439` is 440 BC.
- **Confidence** uses the scale the rows were graded on (`secure`, `probable`,
  `possible`, `conjectural`, `unsupported`, `unknown`). Do not convert it to
  `high`, `medium` and `low`: the criteria differ.
- **`geometry_confidence`** on a corridor is a different scale again (`high`, `medium`,
  `low`). It rates the drawn line, not whether the route was used.
- **`origin_id`** is the record's number in the archived repository. It is blank for a
  record added here since. The `ri-`, `vm-`,
  `hf-`, `hd-`, `cor-` and `evidence-` ids are unchanged. Never reuse or renumber an id.
- **`note`** keeps the archived record's reading notes word for word. They mention
  `TCX-` tickets, `ADR` decisions and "the plan" from that repository.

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

### Printing network

- `produced_at` is where a book was made, never where a copy is kept. A catalogue that
  pins the 1508 Liturghier on a Bucharest library shows the second. Say which wherever a
  place is drawn.
- One place of production per edition. Earlier attributions belong in `note` with their
  source, not on a map as rivals.
- `stated` means the book itself says so. `attributed` means scholarship assigns it. The
  1508 epilogue gives the date and the typographer but not the place, so Dealu is
  attributed.
- `secure` needs a page someone has read.
- `survival` is a stated value. `none_known` means that no copy is known to exist, not
  that no copy is recorded here.
- A printer's movement is read from the dated editions. Never store or draw it as a path.
- The claim that the 1508 paper is Venetian exists only as evidence (`evidence-000022`).
  Nothing about it is drawn.

### Corridors

- A corridor says that a connection ran this way. It is not the course of a road: the
  line only joins the places in `stops`, in order. Say so wherever it is drawn.
- `stops` is the geometry. To move a line, correct the place.
- `geometry_provenance` is always `generalized_editorial` and `geometry_confidence`
  always `low`. A surveyed or traced course needs its own geometry, not a row here.
- The span runs from the first to the last use found so far. It is not the life of the
  route, which was probably longer both ways. The archived span, 1400 to 1700, had no
  source.
- A source for a route goes in `evidence.csv`, with the corridor as `target_id`.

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
- **Printing network (KAN-598).** The seven citations to _Bibliografia românească veche_
  I were checked on the page on 2026-12-23. The other ten are still to be read. Two of
  their books have not been reached: the 1961 facsimile of the 1508 Liturghier with
  Panaitescu's study, and Demény and Demény (1986) on the 1544 catechism.
- **Where Macarie printed.** The editor's decision (2026-12-23): the 1508 book stays at
  Dealu Monastery, the strongest consensus, and those of 1510 and 1512 at Târgoviște, as
  the catalogues list them. Wherever they are drawn, say that Macarie may have gone on
  working at the monastery, just outside the town: Erich and Vârgolici (2009, p. 149) place
  all three there. No source read so far says that the press moved. Panaitescu's study is
  still to be read on this.
- **Copies of the 1508 edition.** The count is 12 if Moscow holds four copies, not five.
  [Negoiță](https://mapping.apjan.co/item/the-slavonic-leitourgikon-of-macarie-1508) says
  12 but names 13, with five in Russia.
  [Pavel](https://www.diacronia.ro/ro/indexing/details/B12/pdf/03) (2012, p. 32) counts 11
  in public libraries, with two each at the State Library and the State Historical Museum
  in Moscow. Hilandar, which Pavel leaves out, makes 12.

  | Holder                                 | Copies | Described in                     |
  | -------------------------------------- | ------ | -------------------------------- |
  | Romanian Academy, Bucharest            | 3      | Erich and Vârgolici, pp. 153–154 |
  | National Library of Romania, Bucharest | 1      | Erich and Vârgolici, p. 154      |
  | Orthodox Metropolitan Library, Sibiu   | 1      | Erich and Vârgolici, p. 154      |
  | State Library, Moscow                  | 2      | Pavel, p. 32 (count only)        |
  | State Historical Museum, Moscow        | 2      | Pavel, p. 32 (count only)        |
  | National Library of Serbia, Belgrade   | 1      | Pavel, p. 32 (count only)        |
  | Széchényi Library, Budapest            | 1      | Pavel, p. 32 (count only)        |
  | Hilandar Monastery, Mount Athos        | 1      | Negoiță (count only)             |

  The [Bulgarian Patriarchate](https://bg-patriarshia.bg/news/515-g-ot-otpechatvaneto-na-sluzhebnika-na-yerom-makariy-1508)
  also reports a copy at Ruse, which came from Hilandar in the 19th century. It may be a
  13th, or the one counted at Hilandar. No holder's catalogue has been read, and only the
  Sibiu copy has a start date (given on 8 November 1898, Old Style). So copies have no
  table yet. When they do, each needs a holder and a start date, and an edition marked
  `none_known` can have no current copy.

- **Coresi's first editions.** They are the Octoih printed at Brașov with Oprea, 12 June
  1556 to 14 January 1557, and the Triod-Penticostar printed at Târgoviște, from 8 July
  1557 to 30 July 1558. The dates are from
  [Drăgulescu](https://www.diacronia.ro/indexing/details/A26113/pdf) (2016). The epilogues have to be
  read before either gets a row. BRV I (1903) has neither under these dates.
- **Printers' life dates.** None of the sources read gives any, for any of the four.
- **Corridors (KAN-599).** All 18 citations are verified. Still open:
  - **The Olt route.** No source read joins Râmnicu Vâlcea, Curtea de Argeș and
    Târgoviște in one road. They may be two branches. The editor has kept the stops
    for now (2026-12-23). Check them against Pakucs-Willcocks, _Sibiu–Hermannstadt_
    (2007), which is not read yet.
  - **The Oituz route.** The tolls at Bacău and Trotuș are in the acts. The pass is named
    only by Rădvan (2009), and Târgu Secuiesc by nobody read so far.
  - **The Prahova route** ends at Târgșor. No source read gives its stops.
  - **After 1508.** Nothing later has been read. Bogdan's volume stops there. The Brașov
    customs registers, from 1503, are the place to look.
  - **The stops' coordinates** now agree with GeoNames. A person has still to confirm them.

## Not moved here

- **The printing network layer (KAN-595).** The archive built its map from the editions,
  so it had no geometry of its own. The
  [layer](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/content/layer/layer-000003.yaml), its
  [collection](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/content/collection/collection-000001.yaml)
  with the corridors, the [specification](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/specs/012-printing-network/spec.md)
  and ADRs [0021](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0021-place-roles.md) and
  [0023](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0023-person-records.md) stay in the archive.
- **The corridor layer's GeoJSON (KAN-596).** Its lines joined the
  stops as first ported. Two stops and two passes have changed since (KAN-599). The [original](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/data/layers/layer-000001.geojson)
  and its [layer record](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/content/layer/layer-000001.yaml)
  stay in the archive.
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
