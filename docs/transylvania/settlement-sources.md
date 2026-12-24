# Sources for settlements north of the Danube, 271 to about 1200 (KAN-600)

The sources for test T-SD in the
[hypotheses register](hypotheses.md): settlement density by century, corrected for how much
of each area has been excavated.

**Compiled by AI on 23 December 2026. No person has checked it.** The candidate records
from RAN are in `data/danube-lands/settlement-records.csv`. Nothing has been graded. The last column of each table says how
far each source was read.

**The author chose the proposed set on 23 December 2026:** RAN as the frame, Lăzărescu and
Horedt for 271 to about 450, Stanciu and Dobos for about 450 to 650, and Gáll and others for
the 7th to 11th centuries. **The author settled the four rules at the end on 24 December 2026.** The six are rows in
`data/danube-lands/sources.csv`. Five carry a proposed tier (G); RAN has none yet. **On 24 December 2026 the author added Rustoiu** for Transylvania, 455 to 567, also with a proposed tier (G).

## What the search found

- **No single source covers the whole period.** The chosen set joins several.
- **The largest open dataset is too coarse on its own.** The national record files sites under
  275-620 or 620-1821, not by century.
- **Published lists need filtering.** One Cluj thesis started from 119 published sites for
  250-450 in the upper Someș basin and kept 37. The rest had insufficient or misleading data.
- **Two gaps remain.** No regional site list was found for about 1100 to 1200, or for Oltenia
  after the 4th century.

## The chosen set

| Source                                                                                                                       | Covers                                                                       | Use it for                              | Access and terms                                                                                                                                                                                                   | Read                                                          |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| **RAN**, the national archaeological record, through the [ARIADNE portal](https://portal.ariadne-infrastructure.eu/)         | All Romania. 18,277 sites and 4,021 excavation reports                       | The frame: which sites are known, where | CC BY 4.0 by RAN's own [access policy](https://ran.cimec.ro/termene.asp?Lang=EN), so credit it. The portal marks the site records public domain and a RAN collection record CC0. The reports seen are CC BY-SA 2.0 | Queried; 776 records copied, their text read by script        |
| Gáll, Mărginean, Hőgyes, Horváth and Daczó, ["Thinking in space!"](https://real.mtak.hu/212649/), _Dacia_ 68 (2024), 323-382 | Transylvania, 7th to 10th/11th centuries. 420 sites, 58 of them burial sites | The later half of the period            | Free to read. Copyright Editura Academiei Române, and no reuse licence found in it. Ask before copying the annex as data                                                                                           | Method, conclusion and part of Annex 1                        |
| Lăzărescu, [doctoral thesis](https://teze.doctorat.ubbcluj.ro/doctorat/teza/fisier/1820), Cluj, 2013                         | Upper Someș basin, 250-450. Annex 1 lists the 37 sites kept                  | The first two centuries, with a method  | Only the abstract is online. The annex needs the full thesis                                                                                                                                                       | Abstract                                                      |
| Horedt, _Siebenbürgen in spätrömischer Zeit_, Bucharest, Kriterion, 1982                                                     | Transylvania, late Roman period                                              | The same, for the whole basin           | In print only, as far as found                                                                                                                                                                                     | [Catalogue record](https://zenon.dainst.org/Record/000179008) |

Annex 1 of Gáll and others is the best fit for the test. For most sites it gives coordinates, a
date, whether the site is a settlement or a burial place, and **whether it was excavated or
only fieldwalked**. In the extracted text the two are about equal: some 190 mentions of
excavation and 185 of fieldwalking. Some sites have no date, and coordinates marked with an
asterisk seem to be those of the locality rather than the site. The numbering in the text runs
to 419, not 420.

The authors call RAN "regrettably, incomplete, with several mistakes and lacunas" (note 24).

## To fill the gaps

| Source                                                                                                                                             | Covers                                                                                           | Terms                                                                          | Read                                                                                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| Stanciu, [_Locuirea teritoriului nord-vestic al României_](https://zenon.dainst.org/Record/001325991), Cluj-Napoca, 2011                           | North-west, mid-5th to early 7th century                                                         | Print                                                                          | Catalogue record                                                                                           |
| Dobos, doctoral thesis on row-grave cemeteries, Budapest (ELTE), 2018                                                                              | Transylvania, Partium and Banat, late 5th to mid-7th century. Cemeteries only                    | [Free at ELTE](https://edit.elte.hu/xmlui/handle/10831/33372), three PDF files | Record only. The thesis can be downloaded and has not been read                                            |
| Rustoiu, "Habitatul în Transilvania", in _Relaţii interetnice în Transilvania_, Bucharest, 2005, pp. 39-84. **Accepted on 24 December 2026**       | Transylvania within the former Roman province, 455 to 567. 111 settlements, 31 of them excavated | Printed book; PDF supplied by the author                                       | Chapter read by AI ([details](settlement-gap-rule.md#found-a-settlement-list-for-transylvania-455-to-567)) |
| Demian, [doctoral thesis](https://teze.doctorat.ubbcluj.ro/doctorat/teza/fisier/319), Cluj, 2012                                                   | Banat, 275-380. Coins, with a repertory of archaeological finds                                  | Only the abstract is online                                                    | Contents of the abstract                                                                                   |
| Toropu, _Romanitatea tîrzie și străromânii în Dacia Traiană sud-carpatică_, Craiova, 1976                                                          | Oltenia, late Roman period                                                                       | Print                                                                          | Search text                                                                                                |
| Rădulescu, [doctoral thesis](https://doctorat.ubbcluj.ro/sustinerea_publica/rezumate/2011/istorie/RADULESCU_GABRIELA_HORTENZIA_EN.pdf), Cluj, 2011 | North-east Transylvania, 7th to 12th centuries                                                   | Only the summary is online                                                     | Parts of the summary. A lead for the gap after 1100                                                        |

**County repertories.** Catalogue records or citations were found for Cluj (Crișan and
others, 1992), Alba (1995), Mureș (Lazăr, 1995), Covasna (1998), Harghita (2000), Sibiu (Luca
and others, 2003), Hunedoara (Luca and others, 2005, second edition 2008) and the Romanian
Banat (Luca, 2006). They cover all periods. Use them to check single sites, not as the main
list. None was found for Bistrița-Năsăud.

## What RAN can and cannot show

Site and report records in ARIADNE on 23 December 2026, by county. The third column counts
those filed under the migration period (275-620).

| County          | All records | Migration period |
| --------------- | ----------- | ---------------- |
| Alba            | 663         | 42               |
| Bistrița-Năsăud | 458         | 52               |
| Brașov          | 474         | 64               |
| Cluj            | 888         | 91               |
| Covasna         | 539         | 41               |
| Harghita        | 809         | 96               |
| Hunedoara       | 1,215       | 23               |
| Mureș           | 661         | 97               |
| Sibiu           | 453         | 35               |
| Caraș-Severin   | 905         | 19               |
| Timiș           | 1,285       | 49               |
| Dolj            | 295         | 22               |
| Gorj            | 210         | 3                |
| Mehedinți       | 258         | 7                |
| Olt             | 228         | 35               |
| Vâlcea          | 189         | 2                |

**These are counts of records, not of people or of settlements.** A low number can mean little
fieldwork, or sites filed under another period. They are not evidence for or against any
hypothesis.

- **Dates.** Of the 776 records gathered, 16 name a century for the site or its finds. For the
  rest, it has to come from RAN's own pages or the publication.
- **Several periods.** Many records list more than one. One in the sample is titled as a
  probable Roman settlement and filed under the migration period as well.
- **Access.** RAN's own site blocks automated reading, so the records come from the portal.

## The records gathered from RAN

Read through the ARIADNE portal on 23 December 2026. One row per RAN record, in
`data/danube-lands/settlement-records.csv`.

**Terms.** RAN's [access policy](https://ran.cimec.ro/termene.asp?Lang=EN), read by the author
on 23 December 2026, puts its discovery metadata under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.en) unless otherwise stated.
Credit anything published to "Repertoriul Arheologic Național (RAN), Institutul Național al
Patrimoniului", with the link, and say that the rows were selected and grouped here.

**Which records.** Site records in 21 counties that meet one of these tests:

- RAN files them under the migration, post-Roman or Romano-Byzantine period (705);
- their title or description says "early medieval" or "prefeudal" (72, of which 8 are also in
  the first group);
- they name a century between 271 and 1200 for the site or its finds (16, of which 7 are in
  neither group above).

| Counties                                        | Records | Filed 275-620 | Called early medieval | Name a century |
| ----------------------------------------------- | ------- | ------------- | --------------------- | -------------- |
| Transylvania (nine counties)                    | 430     | 410           | 20                    | 11             |
| North-west (Bihor, Maramureș, Satu Mare, Sălaj) | 111     | 99            | 14                    | 1              |
| Banat and Arad                                  | 184     | 161           | 21                    | 3              |
| Oltenia                                         | 51      | 35            | 17                    | 1              |
| **All**                                         | **776** | **705**       | **72**                | **16**         |

**These rows cannot test T-SD yet.**

- **Too few dates.** Sixteen records cannot give a density by century.
- **The 7th to 12th centuries are mostly hidden.** RAN files everything from 620 to 1821 as
  medieval. A site counts here only if its own text says more, so the low figures for early
  medieval sites reflect how RAN labels them. They do not show that people left.
- **No fieldwork method.** The portal does not say in a field whether a site was dug or
  fieldwalked.
- **A record is not a settlement of the period.** Most list several periods, and the kind of
  site may belong to another one. Only 146 list no other period.

**How to read the columns.**

- `site_kind` groups RAN's own words, which stay in `site_kind_source`. `region` groups modern counties.
- `early_medieval_wording` and `century_wording` quote the record. `valid_from` and `valid_to`
  turn the quoted century into years, and are blank for every other row.
- The portal cuts descriptions at about 250 characters, so a date further on is missed.
- Coordinates are left out. The portal gives them for about half the records and does not say
  how exact they are.
- `review_status` is `candidate` until a person has read RAN's page or the publication.
- One record contradicts itself: `ran-64924.03` is filed under the migration period, but its
  text says 4th century BC.

## Allowing for uneven excavation

Two measures are possible with these sources:

1. **By site:** compare excavated with fieldwalked sites, as Annex 1 of Gáll and others allows.
2. **By area:** count excavations by county from the 4,021 reports in the _Cronica
   cercetărilor arheologice_, which
   [covers 1983 to 2023 online](https://cronica.cimec.ro/Public/index.php). Earlier digs are
   missing, so it understates older work.

## Still to obtain

| What                                                                                  | Who                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------------- |
| Lăzărescu's Annex 1, pp. 316-321 of the thesis                                        | The author, from Cluj                         |
| Horedt 1982 and Stanciu 2011, in print                                                | The author, from a library                    |
| The Dobos catalogue, from the free PDF files                                          | AI, for the author to check                   |
| Permission to reuse Annex 1 of Gáll and others as data, or a decision to cite it only | The author, from the authors or the publisher |

## Proposed record

One row per site and phase, so a site used twice has two rows. Dates are stored as years, so the
count can be by century or by phase.

| Field                      | Holds                                                                |
| -------------------------- | -------------------------------------------------------------------- |
| Site, locality, county     | Names as the source gives them, with the RAN code where there is one |
| Region                     | Basin, mountain margin, north-west, Banat or Oltenia                 |
| Coordinates, and how exact | The site itself, or only the locality                                |
| From, to                   | Years, with the source's own wording beside them                     |
| Dated by                   | Coins, brooches, pottery, radiocarbon, or not stated                 |
| Kind                       | Settlement, cemetery or stray find                                   |
| How it is known            | Excavation, fieldwalking, chance find, or not stated                 |
| Source, edition and page   | Always. A record without a page is not counted                       |
| Checked by, and when       | Empty until a person has read the page                               |

What a source says about the language or origin of the inhabitants goes in a separate note,
with the name of the scholar who argues it. It is never a field of the site.

## The Rustoiu table

`data/danube-lands/settlement-catalogue.csv` holds the catalogue in Rustoiu 2005, pp. 52-64: 113 rows, one per entry. AI copied it
on 24 December 2026. **Every row is a candidate until a person checks it against the book** and fills in `checked_by` and `checked_on`.

- **113 rows, not 111.** Cernat and Poian are in the catalogue without a number. That may be part of why p. 43 says 114.
- **How each site is known** (`method`) sits beside the author's own words (`method_wording`):

  | Method       | Rows |
  | ------------ | ---- |
  | Excavation   | 37   |
  | Fieldwalking | 61   |
  | Chance find  | 3    |
  | Not stated   | 12   |

- **These counts differ from the author's abstract,** which gives 31 excavated and 49 found on the surface. He does not say how he
  counted. Three of the 37 are inferred from the description, not stated (`method_basis`), and two are the unnumbered sites. Test
  trenches count as excavation.
- **Dates.** An entry with no date of its own carries the years of the whole catalogue, 455 to 567 (`date_basis` = `catalogue`).
  Only eight entries say something about their own date, and their words are kept in `dating_wording`.
- **Four of the excavated sites fit 455 to 567 badly** by their own wording: Cernat and Poian (from the second half of the 6th
  century), Țaga (4th to 5th century) and Hărman (no dwelling securely dated to the early 6th century; no years given).
- **Coordinates and RAN codes** are not in the book, so the table has neither.
- **Terms.** The volume is marked "All rights reserved" (p. 2) and was distributed free. No permission to reuse the catalogue has been
  asked for. The table holds facts and short quotations, credited to Rustoiu. The author decided on 24 December 2026 to keep it in
  the public repository. It is not offered as open data.

## The four rules for T-SD

Decided by Vlad Simion on 24 December 2026 (KAN-600), before any grading.

1. **The test ends at about 1100**, where the site lists stop. The essay says that 1100 to 1200 is
   untested.
2. **Transylvania and the north-west are graded.** Banat and Oltenia are described and not graded,
   because their sources are weaker. H1.3 and H1.4 can therefore be tested only in part.
3. **Three periods: 271-450, 450-650 and 650-1100**, compared per century because their lengths
   differ. Exact dates are kept for each site. The first period is split if enough sites allow it,
   because H1.1 is weakened by a gap after about 300.
4. **The threshold for a gap, and the correction for excavation**, are drafted by AI and approved by
   the author before any count. The draft compares excavated sites only with excavated sites, and
   sets a minimum number of sites. **Approved on
   24 December 2026:** [the gap rule](settlement-gap-rule.md).

A settlement shows that people lived there, not what language they spoke.
