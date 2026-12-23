# Sources for settlements north of the Danube, 271 to about 1200 (KAN-600)

The sources for test T-SD in the
[hypotheses register](hypotheses.md): settlement density by century, corrected for how much
of each area has been excavated.

**Compiled by AI on 23 December 2026. No person has checked it.** No site record has been
copied into the project, and nothing has been graded. The last column of each table says how
far each source was read.

**The author chose the proposed set on 23 December 2026:** RAN as the frame, Lăzărescu and
Horedt for 271 to about 450, Stanciu and Dobos for about 450 to 650, and Gáll and others for
the 7th to 11th centuries. The other questions at the end are still open. The six are rows in
`data/danube-lands/sources.csv`. Five carry a proposed tier (G); RAN has none yet.

## What the search found

- **No single source covers the whole period.** The chosen set joins several.
- **The largest open dataset is too coarse on its own.** The national record files sites under
  275-620 or 620-1821, not by century.
- **Published lists need filtering.** One Cluj thesis started from 119 published sites for
  250-450 in the upper Someș basin and kept 37. The rest had insufficient or misleading data.
- **Two gaps remain.** No regional site list was found for about 1100 to 1200, or for Oltenia
  after the 4th century.

## The chosen set

| Source                                                                                                                       | Covers                                                                       | Use it for                              | Access and terms                                                                                                                                                                                                              | Read                                                          |
| ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **RAN**, the national archaeological record, through the [ARIADNE portal](https://portal.ariadne-infrastructure.eu/)         | All Romania. 18,277 sites and 4,021 excavation reports                       | The frame: which sites are known, where | Open. The site records seen are marked public domain and a RAN collection record CC0. The reports seen are CC BY-SA 2.0. RAN's own [access policy](https://ran.cimec.ro/termene.asp?Lang=EN) still has to be read by a person | Queried; sample of records                                    |
| Gáll, Mărginean, Hőgyes, Horváth and Daczó, ["Thinking in space!"](https://real.mtak.hu/212649/), _Dacia_ 68 (2024), 323-382 | Transylvania, 7th to 10th/11th centuries. 420 sites, 58 of them burial sites | The later half of the period            | Free to read. Copyright Editura Academiei Române, and no reuse licence found in it. Ask before copying the annex as data                                                                                                      | Method, conclusion and part of Annex 1                        |
| Lăzărescu, [doctoral thesis](https://teze.doctorat.ubbcluj.ro/doctorat/teza/fisier/1820), Cluj, 2013                         | Upper Someș basin, 250-450. Annex 1 lists the 37 sites kept                  | The first two centuries, with a method  | Only the abstract is online. The annex needs the full thesis                                                                                                                                                                  | Abstract                                                      |
| Horedt, _Siebenbürgen in spätrömischer Zeit_, Bucharest, Kriterion, 1982                                                     | Transylvania, late Roman period                                              | The same, for the whole basin           | In print only, as far as found                                                                                                                                                                                                | [Catalogue record](https://zenon.dainst.org/Record/000179008) |

Annex 1 of Gáll and others is the best fit for the test. For most sites it gives coordinates, a
date, whether the site is a settlement or a burial place, and **whether it was excavated or
only fieldwalked**. In the extracted text the two are about equal: some 190 mentions of
excavation and 185 of fieldwalking. Some sites have no date, and coordinates marked with an
asterisk seem to be those of the locality rather than the site. The numbering in the text runs
to 419, not 420.

The authors call RAN "regrettably, incomplete, with several mistakes and lacunas" (note 24).

## To fill the gaps

| Source                                                                                                                                             | Covers                                                                        | Terms                       | Read                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------- |
| Stanciu, [_Locuirea teritoriului nord-vestic al României_](https://zenon.dainst.org/Record/001325991), Cluj-Napoca, 2011                           | North-west, mid-5th to early 7th century                                      | Print                       | Catalogue record                                    |
| Dobos, doctoral thesis on row-grave cemeteries, Budapest (ELTE), 2018                                                                              | Transylvania, Partium and Banat, late 5th to mid-7th century. Cemeteries only | Not checked                 | Search text; the site refused the download          |
| Demian, [doctoral thesis](https://teze.doctorat.ubbcluj.ro/doctorat/teza/fisier/319), Cluj, 2012                                                   | Banat, 275-380. Coins, with a repertory of archaeological finds               | Only the abstract is online | Contents of the abstract                            |
| Toropu, _Romanitatea tîrzie și străromânii în Dacia Traiană sud-carpatică_, Craiova, 1976                                                          | Oltenia, late Roman period                                                    | Print                       | Search text                                         |
| Rădulescu, [doctoral thesis](https://doctorat.ubbcluj.ro/sustinerea_publica/rezumate/2011/istorie/RADULESCU_GABRIELA_HORTENZIA_EN.pdf), Cluj, 2011 | North-east Transylvania, 7th to 12th centuries                                | Only the summary is online  | Parts of the summary. A lead for the gap after 1100 |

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

- **Dates.** In a sample of 50 migration-period settlement records, 2 named a century in the
  title. The century has to come from RAN's own pages or the publication.
- **Several periods.** Many records list more than one. One in the sample is titled as a
  probable Roman settlement and filed under the migration period as well.
- **Access.** RAN's own site blocks automated reading, so nothing was taken from it.

## Allowing for uneven excavation

Two measures are possible with these sources:

1. **By site:** compare excavated with fieldwalked sites, as Annex 1 of Gáll and others allows.
2. **By area:** count excavations by county from the 4,021 reports in the _Cronica
   cercetărilor arheologice_, which
   [covers 1983 to 2023 online](https://cronica.cimec.ro/Public/index.php). Earlier digs are
   missing, so it understates older work.

## To obtain before gathering starts

| What                                                                                  | Who                                           |
| ------------------------------------------------------------------------------------- | --------------------------------------------- |
| Read RAN's [access policy](https://ran.cimec.ro/termene.asp?Lang=EN)                  | The author, in a browser                      |
| The full Lăzărescu thesis, for its Annex 1                                            | The author, from Cluj                         |
| Horedt 1982 and Stanciu 2011, in print                                                | The author, from a library                    |
| The full Dobos thesis, for its catalogue                                              | The author, from ELTE                         |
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

## For the author to decide

1. **Where the test ends.** At about 1100, where the lists stop, or at 1200, which needs another
   source.
2. **Which regions.** Transylvania and the north-west only, or Banat and Oltenia too. H1.3 and
   H1.4 need the comparison, but the sources there are weaker.
3. **The unit of time.** Centuries, as the register says, or three phases (271-450, 450-650,
   650-1100) that fit the dating better.
4. **The threshold for a gap**, and how to correct for excavation, before any grading.

A settlement shows that people lived there, not what language they spoke.
