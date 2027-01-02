# WP3: River-name forms (hydronyms)

> **Carried over, not a build gate.** Copied from
> [`docs/research/transylvania/romanian-emergence/wp3-hydronym-forms.md`](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/research/transylvania/romanian-emergence/wp3-hydronym-forms.md)
> in the archived `terra-chartarum-next` (KAN-540). The wording is unchanged except that em dashes
> are hyphens. Checks, commands, record fields, `TCX` tickets, spec numbers and file paths
> named below belong to that build. [What applies here](../../handbook/README.md).

TCX-113, under epic TCX-87 (W1, Population geography).

- **Where it is defined:** the plan (`romanian-emergence-review-and-plan.md`, §3.1 and §6), working through T-PN's _transmission path_ field (`../hypotheses.md`).
- **Where the design comes from:** the grill of 14 December 2026 (Q1–Q10, every recommendation accepted), recorded in ADR 0031.
- **The CND question (plan §8.4):** the author chose on 14 December 2026 not to wait for CND. WP3 ships a reduced fallback, held outside CND.
- **When it was built:** before the Phase 0 gate, by the author's exception of 14 December 2026, on the same terms as WP1, WP2 and WP4. It makes records only; they are all held, and nothing is graded against Q1.

## What the layer is

**Two kinds of row** in `data/layers/hydronym-forms.yaml` (ADR 0031):

- **Forms** (`hf-NNNN`): one dated written form of a river's name in one source, with its locator. A form is Attestation-shaped (river × source × form) and marked `corpus: none`. When CND is accepted, each form gains the id of its CND Attestation and CND becomes canonical.
- **Derivations** (`hd-NNNN`): one transmission path a scholar gives for a river's name (`direct`, `via_slavic`, `via_hungarian`, or `other` with a note). Each rests on textual Evidence citing the scholar. The project adopts no derivation and proposes none of its own (plan §4).

**Files:**

- rows: `data/layers/hydronym-forms.yaml`;
- layer: `layer-000007` (`derived:hydronym-forms`);
- dataset: `dataset-000007`;
- rivers: `place-000009` Mureș, `place-000010` Olt, `place-000011` Someș, `place-000012` Criș, `place-000013` Timiș.

**Scope.** Rivers only. T-PN's other half, the first attestation of Romanian settlement names by county, waits for CND. Slice 1 has the five rivers the ticket names. The author chooses the rest of the "6–10" (for example the Danube, Siret, Argeș, Jiu or Cerna) once WP1 holds the toponymy studies.

## Rules for the rows

- **Dates** are those of the document carrying the form: a text's composition, a charter's issue, an inscription's date. A form known only from a later copy keeps the original's date and says so in `note`.
- **Language** is that of the text the form is read in (Greek, Latin, chancery Latin, Slavonic, Romanian). It is never the name's language of origin, which is what the derivations argue about.
- **Modern names** (ro, hu, de) live on the river Place's `names`, not in rows.
- **Confidence** on a form rates only the identification, "this form names this river". A disputed identification is `contested: true` and allows at most `possible`; `secure` needs a verified locator. On a derivation's Evidence, confidence rates only the attribution, "this scholar gives this path".
- **Nothing is drawn.** Every river is an unlocated Place. The build lists each river and pins nothing. A course gets drawn only from a named basis, decided later.

The gate enforces these (`HYDRONYM-*`).

## Slice 1 (14 December 2026)

Every form was found by Claude in the Internet Archive full text (OCR) of the edition its Source names, and its page and line were read from that text. No person has read the page images, so every locator is `pending` and every row is `possible`. The composition dates are general knowledge, marked `~` where approximate.

| Row       | River | Form (language of the text)   | Source and locator                                                          | Date      |
| --------- | ----- | ----------------------------- | --------------------------------------------------------------------------- | --------- |
| `hf-0001` | Mureș | Μορήσης (grc)                 | _De administrando imperio_ 40, Bekker 1840, p. 174, l. 7; `source-000031`   | 948~–952~ |
| `hf-0002` | Criș  | Κρίσος (grc)                  | the same, p. 174, l. 7                                                      | 948~–952~ |
| `hf-0003` | Timiș | Τιμήσης (grc)                 | the same, p. 174, l. 6                                                      | 948~–952~ |
| `hf-0004` | Mureș | Marisia (la)                  | Jordanes, _Getica_ §114, Mommsen 1882, p. 87, l. 15; `source-000032`        | 551       |
| `hf-0005` | Criș  | Grisia (la)                   | the same, p. 87, l. 15                                                      | 551       |
| `hf-0006` | Timiș | Tibisia (la)                  | _Getica_ §178, p. 104, l. 17, quoting Priscus                               | 551       |
| `hf-0007` | Olt   | Aluta (la)                    | _Getica_ §74, p. 75, l. 12                                                  | 551       |
| `hf-0008` | Timiș | Τίβισκος (grc), **contested** | Ptolemy, _Geography_ III.8.1–2, Nobbe 1843, vol. 1, p. 177; `source-000033` | 150~      |
| `hf-0009` | Olt   | Ἀλούτα (grc, genitive)        | Ptolemy III.8.3, p. 178                                                     | 150~      |

- **What the OCR could not settle.** The DAI's Greek is garbled at Μορήσης (read as Ἰἤορήσης); the facing Latin (_Moreses_) and Bekker's index confirm the line. The Ptolemy page numbers were first misread as 117 and 118; the images say 177 and 178.
- **Why `hf-0008` is contested.** Ptolemy makes the Tibiskos Dacia's western boundary against the Iazyges, which is where the Tisza runs. Whether he means the Timiș is disputed. Each reading becomes Evidence, with its scholars, once their works are in the registry.
- **Someș has no form yet.** Neither _Samus_ nor a medieval form was found in a text that could be opened from here.
- **No derivations yet.** None of the toponymy studies is in the registry (WP1), so slice 1 has no `hd-` rows. Slice 3 adds the first.

## Slice 2 (15 December 2026)

The two classical forms that slice 1 could not read. Both were found by Claude in the Internet Archive OCR of an edition whose Greek reads cleanly, on the same terms as slice 1: pending locators, `possible`.

| Row       | River | Form (language of the text) | Source and locator                                                                | Date             |
| --------- | ----- | --------------------------- | --------------------------------------------------------------------------------- | ---------------- |
| `hf-0010` | Mureș | Μάρις (grc), **contested**  | Herodotus IV.48.4, Hude 1908 (OCT), vol. 1, l. 5 of its page; `source-000035`     | -0439~ to -0424~ |
| `hf-0011` | Mureș | Μάρισος (grc)               | Strabo VII.3.13, Kramer 1847, vol. 2, p. 29, l. 8 (Casaubon 304); `source-000036` | 0018~ to 0024~   |

- **The Herodotus page is not read.** The OCR of Hude's text has no page numbers, so the locator gives the chapter, the section by the standard division and the line on its page. A person reads the page number in the images.
- **Both rivers reach the Danube.** Herodotus has the Maris joining the Ister; Strabo has the Marisos flowing through the Dacians into the Danube. The Mureș joins the Tisza. The author marked the Maris `contested` on 28 December 2026, because scholars have disputed it ([sources](wp3-page-checks.md#what-scholars-say-about-which-river)). The Marisos is `probable`.
- **No variant at Μάρισος.** Kramer's apparatus for that line notes only Δανούβιον in earlier editions. The Μαρίσου conjecture in the same apparatus belongs to VII.5.2 (the Parisos), not to this passage.
- **Kramer and the year are on the title page:** "Recensuit … Gustavus Kramer", MDCCCXLVII. The Internet Archive record names no editor and says 1844.
- **The Someș still has no form.** _Samus_ is not in any classical text found here. Its first medieval form (_Zomus_, in Anonymus) waits for the author's choice of edition.

## Slice 3 (16 December 2026): the first derivations

Every river now has at least one derivation, all from one scholar: Nicolae Drăganu, _Românii în veacurile IX–XIV pe baza toponimiei și a onomasticei_ (Bucharest, 1933). It is in the public domain, and its full text is on the Internet Archive. It was added to the registry as `bibliography_entry-000092` with Source `source-000038`. The book is a reply to Melich, _A honfoglaláskori Magyarország_ (1925–1929), so it states the competing path for every river it treats. Claude found each section in the OCR and read the page numbers from the running heads. No person has read the page images, so every Evidence has a `pending` locator and is `possible`. The confidence rates only the attribution, "Drăganu gives this path".

| Row       | River | Path            | Drăganu 1933                                                                                                                               | Evidence          |
| --------- | ----- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| `hd-0001` | Timiș | `direct`        | §94, pp. 244–250: inherited from a Thraco-Dacian _Timiš_, _or_…                                                                            | `evidence-000140` |
| `hd-0002` | Timiș | `via_slavic`    | …continuing a Slavic _Timiš_ (p. 250). Not from Hungarian _Temes_.                                                                         | `evidence-000141` |
| `hd-0003` | Criș  | `other`         | §130, pp. 313–319: the etymon is left open; the Romanian form is older than the Hungarian, so it was not given by the Hungarians (p. 319). | `evidence-000142` |
| `hd-0004` | Criș  | `via_slavic`    | p. 319: if an intermediary is needed, it is a Slavic _Križ_ or _Kris_.                                                                     | `evidence-000143` |
| `hd-0005` | Mureș | `via_slavic`    | §215, pp. 496–499: _Mariš_ became Slavic _Moriš_, which gave both Romanian _Mureș_ and Hungarian _Maros_ (p. 498).                         | `evidence-000144` |
| `hd-0006` | Mureș | `via_hungarian` | p. 498: a re-borrowing from Hungarian, about the 13th century, is "not excluded".                                                          | `evidence-000145` |
| `hd-0007` | Olt   | `other`         | §232, pp. 536–541, and §249, p. 557: inherited as _Alt_, passed to the Hungarians and Saxons, then re-borrowed from Hungarian as _Olt_.    | `evidence-000146` |
| `hd-0008` | Someș | `via_slavic`    | §201, pp. 474–476: a Thracian _Sam_ assimilated to Slavic _som_, or (his preference) a Slavic name in _-eš_; older than _Szamos_.          | `evidence-000147` |

- **Two paths from one scholar.** Drăganu leaves two paths open for the Timiș and the Criș, and for the Mureș he allows a second. Each path has its own row and its own Evidence, so neither is promoted over the other in the file. The row's note says which one he prefers, where he says so.
- **The Olt is `other`.** Drăganu's path is a sequence (inherited, then re-borrowed), and none of the three single paths fits it. The note states the sequence.
- **Two rows for the editor to judge.** For `hd-0003`, Drăganu says only that the Romanian form came first, not where it came from; so the author changed it from `direct` to `other` on 28 December 2026. For `hd-0008`, his preferred reading makes the name Slavic in origin, not an ancient name passed through Slavic. It is still `via_slavic`, and the note says so.
- **Not recorded: the scholars Drăganu argues against.** Drăganu reports that Melich derives all five Romanian names through Hungarian, and the Hungarian forms of the Criș, Mureș and Someș from a Bulgar-Turkic one. Drăganu reports that the usual view (Weigand, Densusianu, Pușcariu, Kisch) has the Olt through Slavic. These are claims of other scholars, quoted by Drăganu, so they are leads, not Evidence. Each becomes a row with its own Evidence once the scholar's work is read. Melich's book and Kniezsa's _Erdély víznevei_ are in the Hungarian Academy's REAL-EOD repository, which refused this session behind a bot challenge.
- **Tibiskos.** Drăganu (p. 244) lists Ptolemy's Τίβισκος among the old forms of the Timiș without discussing the identification. That is not a reading of `hf-0008`, so it is not recorded.

## Slice 4 (24 December 2026): chancery forms and two more scholars

Written in this repository (KAN-559), so it uses the CSV files in `data/danube-lands/`. AI read every passage in a machine-read text. No person has
checked a page, so every locator is `pending` and every row is `possible`.

**Forms**, all from Latin charters in Wenzel's _Árpádkori új okmánytár_:

| Row       | River | Form     | Date | Volume and page | How the charter survives                    |
| --------- | ----- | -------- | ---- | --------------- | ------------------------------------------- |
| `hf-0012` | Someș | Zomus    | 1231 | XI, p. 232      | In a copy of 1397                           |
| `hf-0013` | Someș | Zomus    | 1236 | XI, p. 286      | The original, at Dej                        |
| `hf-0014` | Mureș | Moris    | 1231 | XI, p. 220      | Through a confirmation of the same year     |
| `hf-0015` | Mureș | Morisium | 1231 | XI, p. 220      | The same charter                            |
| `hf-0016` | Mureș | Morus    | 1295 | V, p. 131       | Reprinted by Wenzel from an earlier edition |
| `hf-0017` | Criș  | Crisium  | 1234 | VI, p. 548      | In a confirmation of 1243                   |

- **Withdrawn on 28 December 2026:** this note called `hf-0013` the best witness for the Someș. Szentpétery judges its charter a forgery, and that of
  `hf-0012` suspect ([details](wp3-page-checks.md#are-the-charters-genuine)). Slice 6 adds two forms from charters that survive in the original.
- **None for the Timiș.** The Olt had none either until slice 5, below.
- _Zamus_ (1297) and an ancient _Samum_ (CIL III 7633, of 239) are cited by Kniezsa, pp. 32-33. They are leads: neither edition could be opened.

**Derivations:**

| Row       | River | Path            | Scholar                | Evidence          |
| --------- | ----- | --------------- | ---------------------- | ----------------- |
| `hd-0009` | Someș | `via_hungarian` | Kniezsa 1942, p. 33    | `evidence-000263` |
| `hd-0010` | Mureș | `via_hungarian` | Kniezsa 1942, p. 45    | `evidence-000264` |
| `hd-0011` | Timiș | `via_hungarian` | Kniezsa 1942, p. 58    | `evidence-000265` |
| `hd-0012` | Mureș | `direct`        | Paliga 1999, pp. 67-68 | `evidence-000266` |
| `hd-0013` | Someș | `direct`        | Paliga 1999, pp. 69-70 | `evidence-000267` |
| `hd-0014` | Olt   | `direct`        | Paliga 1999, pp. 69-70 | `evidence-000268` |

- **The two disagree on one point of sound.** Kniezsa holds that an inherited _a_ stays _a_ in Romanian, so _Mureș_ and _Someș_ need an intermediary.
  Paliga holds that the change happened before Romanian, in Thracian, so they do not. Neither row settles this.
- **Kniezsa has no row for the Criș or the Olt.** He rejects an inherited Romanian name for both (pp. 40-41 and 52-53), but does not
  say by which path Romanian got it.
- **Leads, not evidence:** Paliga reports that Ivănescu (1980, pp. 72-73) has _Mureș_ direct and _Someș_ through Slavic, and that
  Kiss (1980) has all the pre-Roman names through Slavic or Hungarian.
- Kniezsa is no longer behind the bot check: [an open text](https://adatbank.ro/html/alcim_pdf8457.pdf) keeps his page numbers.

## Slice 5 (28 December 2026): the Olt in charters

Four forms from G. D. Teutsch and Fr. Firnhaber, _Urkundenbuch zur Geschichte Siebenbürgens_ I (Vienna, 1857),
[on the Internet Archive](https://archive.org/details/bub_gb_o8BWZw9iip8C). AI read them on the page images, not only in the
machine-read text. The author confirmed all four in the edition on 28 December 2026, so every locator is `verified`. The author also
rated every row `secure`: each charter places the river clearly. The rating covers which river is meant, not the spelling.

| Row       | Form | Date | Charter and page | Words                                    | How the charter survives, says the edition |
| --------- | ---- | ---- | ---------------- | ---------------------------------------- | ------------------------------------------ |
| `hf-0018` | Alt  | 1211 | X, p. 9          | "ubi aqua defluit, que vocatur Alt"      | In a copy of 1279 (p. XIX)                 |
| `hf-0019` | Alt  | 1223 | XXIII, p. 24     | "incipiens a fluuio Alt"                 | The original (p. XXV)                      |
| `hf-0020` | Olth | 1233 | LIV, p. 56       | "Lothur vocata, que fluit ad aquam Olth" | In a confirmation of 1265 (p. XXXIII)      |
| `hf-0021` | Olth | 1291 | CLXX, p. 167     | "iuxta fluvium Olth existentes"          | The original (p. LXIX)                     |

- **They match Kniezsa's dates:** _Alt_ from 1211 and _Olt_ from 1233. Four charters are too few to show when one spelling gave way to the other.
- **The two first dates rest on copies.** 1211 and 1233 may show the spelling of 1279 and 1265. By this edition, the earliest original here
  with _Alt_ is of 1223, and with _Olth_ of 1291. Zimmermann and Werner's later edition has not been checked.
- **Leads, without rows:** a grant of 1222 (XVIII, p. 18) has _Alt_ again and names the Mureș as _Mors_. A grant of 20 August 1252
  (LXVIII, p. 70) has _Olth_ twice, and places the land Zek "inter terras Olahorum de Kircz, Saxonum de Barassu, et terras Siculorum de Sebus".
  The second also belongs in the Vlach charters register.
- **The Timiș had no charter form at this point.** A search of this volume and of other volumes of Wenzel found none; slice 6 found one in Wenzel VII.

## Slice 6 (28 December 2026): the Timiș and sounder forms of the Someș

The author sent a list of leads made with another AI tool. Claude checked each in the edition, on the page image. The author confirmed all four
pages and rivers on 28 December 2026, so every locator is `verified`. The author also rated every row `secure`.
The rating covers which river is meant, not the spelling.

| Row       | River | Form      | Date | Edition and page                                                                                                            | How the charter survives, says the edition |
| --------- | ----- | --------- | ---- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `hf-0022` | Timiș | Themesium | 1256 | Wenzel VII, [p. 429](https://real-eod.mtak.hu/2824/1/1_MHHD_Okmanytarak_Diplomataria_12_ArpadkoriOkmanytar_07.pdf#page=457) | Printed from a copy of 1572                |
| `hf-0023` | Timiș | Tymus     | 1342 | _Erdélyi okmánytár_ III, no. 88, [p. 63](https://real-eod.mtak.hu/16937/1/MolDigiLib_MOLkiadv2_47.pdf#page=65)              | The original, DL 87130                     |
| `hf-0024` | Someș | Zomus     | 1308 | _Erdélyi okmánytár_ II, no. 84, [p. 60](https://real-eod.mtak.hu/16929/1/MolDigiLib_MOLkiadv2_40.pdf#page=62)               | The original, DL 29067                     |
| `hf-0025` | Someș | Zomus     | 1332 | _Erdélyi okmánytár_ II, no. 746, [p. 273](https://real-eod.mtak.hu/16929/1/MolDigiLib_MOLkiadv2_40.pdf#page=275)            | Two originals, DF 255214 and 255215        |

- **Best witnesses:** `hf-0023` for the Timiș and `hf-0025` for the Someș. Both editions quote the Latin from an original.
- **Drăganu's _Tymus_ is not on Wenzel's pages.** For 1247 and 1256 he cites Wenzel VII, pp. 244 and 429. The pages print _Themes_ and _Themesium_.

**Leads left without rows**

- **1247** (Wenzel VII, p. 244, "a parte Themes"): Szentpétery calls the charter a forgery (no. 872, p. 262).
- **1279** (Endlicher, _Monumenta Arpadiana_, p. 561, "inter flumina Tymus et Moros"): this is the second Cuman law. Its text survives only in late
  copies. Nora Berend is reported to call it an 18th-century forgery, and Szilvia Somogyi (_Századok_ 2022) argues for earlier copies. Neither was opened.
- **1338** ("in fluvium Tymes vocatum"): seen only in Vasile Faur, _Țara Zărandului_, document 67
  ([PDF p. 379](https://digital.bibliotecaarad.ro/s/monografii/item/150187)), which reprints Pesty and Ortvay, _Oklevelek Temesvármegye_ I (1896),
  pp. 56–59. The 1896 edition is wanted first.

## Slice 7 (28 December 2026): the Criș

`hf-0017` does not say which Criș it means. Claude found two forms that seem to. The author checked both on 28 December 2026; they are `verified` and `secure`.

| Row       | Form              | Date | Edition and page                                                                                                                          | Which Criș                                    |
| --------- | ----------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `hf-0026` | Crysij (genitive) | 1257 | Wenzel VII, no. 335, [pp. 475–476](https://real-eod.mtak.hu/2824/1/1_MHHD_Okmanytarak_Diplomataria_12_ArpadkoriOkmanytar_07.pdf#page=503) | The Crișul Repede, if Thelegd is Tileagd      |
| `hf-0027` | Crisius           | 1326 | _Erdélyi okmánytár_ II, no. 560, [p. 208](https://real-eod.mtak.hu/16929/1/MolDigiLib_MOLkiadv2_40.pdf#page=210)                          | The Crișul Repede, if Geres is Girișu de Criș |

A false lead: _Erdélyi okmánytár_ III, no. 229 (1344, "ad Keresum amnem") is a forgery, says the edition.

## Slice 8 (28 December 2026): five more rivers

The author chose the Tisa, Prut, Siret, Argeș and Cerna. Claude read these forms, and the author checked them all on 28 December 2026. Rated `secure`: `hf-0028`, `hf-0031`, `hf-0035`, `hf-0038` and `hf-0039`. Rated `possible`: `hf-0040` and `hf-0041` (the Argeș). The rest are `probable`. AI proposed the ratings, and the author accepted them with the check.

| Row       | River | Form     | Date          | Page                                                                                                                                                                                                      |
| --------- | ----- | -------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hf-0028` | Timiș | Tymes    | 1338          | Pesty and Ortvay I, no. 33, p. 57 (the author's PDF, page 4)                                                                                                                                              |
| `hf-0029` | Tisa  | Τίτζα    | c. 950        | Constantine, ch. 40, [p. 174](https://archive.org/details/dethematibusetd01bekkgoog/page/n182/mode/1up), l. 8                                                                                             |
| `hf-0030` | Tisa  | Tisia    | 551           | Jordanes §33, [p. 62](https://archive.org/details/cuaiordanisroman00jord/page/n135/mode/1up), l. 11                                                                                                       |
| `hf-0031` | Tisa  | Tycia    | 1325          | _Erdélyi okmánytár_ II, no. 528, [p. 199](https://real-eod.mtak.hu/16929/1/MolDigiLib_MOLkiadv2_40.pdf#page=201)                                                                                          |
| `hf-0032` | Prut  | Πόρατα   | c. 440–425 BC | Herodotus IV.48, [this page](https://archive.org/details/herodotihistoria01herouoft/page/n356/mode/1up), l. 22                                                                                            |
| `hf-0033` | Prut  | Πυρετόν  | c. 440–425 BC | the same page, l. 23                                                                                                                                                                                      |
| `hf-0034` | Prut  | Βροῦτος  | c. 950        | Constantine, ch. 38, [p. 171](https://archive.org/details/dethematibusetd00consgoog/page/n189/mode/1up), l. 12                                                                                            |
| `hf-0035` | Prut  | Прутѣ    | 1409          | DRH A I, no. 26, [p. 38](https://archive.org/download/arhive_documente_privind_istoria_romaniei/Documenta%20Romaniae%20Historica%20-%20A.Moldova%20-%20Vol.%20I%20-%201384-1448%20%281975%29.pdf#page=94) |
| `hf-0036` | Siret | Ἱέρασον  | c. 150        | Ptolemy III.10.15, [p. 186](https://archive.org/details/claudiiptolemaei01ptol/page/n215/mode/1up), l. 18                                                                                                 |
| `hf-0037` | Siret | Σέρετος  | c. 950        | Constantine, p. 171 (as for the Prut), l. 13                                                                                                                                                              |
| `hf-0038` | Siret | Zereth   | 1358          | _Erdélyi okmánytár_ III, no. 1025, p. 360 (PDF page 362 at [REAL-EOD](https://real-eod.mtak.hu/16937/))                                                                                                   |
| `hf-0039` | Siret | Серетѣ   | 1392          | DRH A I, no. 2, [p. 3](https://archive.org/download/arhive_documente_privind_istoria_romaniei/Documenta%20Romaniae%20Historica%20-%20A.Moldova%20-%20Vol.%20I%20-%201384-1448%20%281975%29.pdf#page=59)   |
| `hf-0040` | Argeș | Ὀρδησσός | c. 440–425 BC | the same Herodotus page, l. 24                                                                                                                                                                            |
| `hf-0041` | Argeș | Аргїиши  | 1388          | DRH B I, no. 9, [p. 26](https://archive.org/download/arhive_documente_privind_istoria_romaniei/Documenta-Romaniae-Historica-Seria-B-%C5%A2ara-Romaneasc%C4%83-Volumul-1-1247-1500.pdf#page=86)            |

Points weighed in the ratings:

- **Argeș.** The 1388 words, "на Аргїиши", could also mean the town, and the charter survives only as a register copy. Herodotus's Ordessos rests on Paroń (2021, p. 30).
- **Siret.** No study that identifies Ptolemy's Hierasos is cited yet. Herodotus's Araros, which Paroń takes as the Siret, has no row.
- **Cerna.** It had no row in this slice, because no form of the river's own name was found. `hf-0042` of 1739 was added later the same day. Ptolemy's Δίερνα (III.8.10, p. 180) is the town at its mouth. A charter of 1436 has a village "Chorna" (Pesty, _A Szörényi bánság_ III, p. 31). Pesty and Ortvay's other volumes are the next place to look.

## Slice 9 (28 December 2026): the first forms from Romanian texts

AI found these and read each on the page image. The author confirmed all eight forms, pages and rivers on 28 December 2026, so every locator is `verified`. The author also rated every row `secure`, as AI proposed. The rating covers which river is meant, not the spelling.

| Done | Row       | River | Text            | Copy                    | Edition and page                                                                                                                                                                            | Words to look for                                      |
| ---- | --------- | ----- | --------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| ☑    | `hf-0043` | Prut  | 7 August 1684   | The original            | Hurmuzaki XV/2, [p. 1397](https://archive.org/download/arhive_documente_privind_istoria_romaniei/Hurmuzaki%20-%20DIR%20-%20Vol%2015.2%20%28Scrisori%20Ardelene%201601-1825%29.pdf#page=727) | eşir[ă] pre **Prut** trei mii de Leş                   |
| ☑    | `hf-0044` | Siret | about 1673–1691 | About 1712              | Costin 1914, [p. 39](https://restitutio.bcub.ro/storage/item/2023/Aug/de-neamul-moldovenilor/s9Hc6jifPWmGFLietkuoRdUkJ18MVGfqHFZKk16z.pdf#page=88)                                          | trecând apa **Siretiului**, apoi Prutul, Nistrul       |
| ☑    | `hf-0045` | Olt   | about 1673–1691 | About 1712              | Costin 1914, [p. 54](https://restitutio.bcub.ro/storage/item/2023/Aug/de-neamul-moldovenilor/s9Hc6jifPWmGFLietkuoRdUkJ18MVGfqHFZKk16z.pdf#page=103)                                         | aşezându-să la **Olt**, pe la Herţeg şi pre la Făgăraş |
| ☑    | `hf-0046` | Mureș | about 1690      | 1714–1716               | Chronicle 1960, [p. 1](https://archive.org/details/dokumen.tips_istoria-tarii-romanesti-1290-1690-letopisetul-cantacuzinesc/page/n62/mode/1up)                                              | pre apa Oltului şi pre apa **Morăşului**               |
| ☑    | `hf-0047` | Tisa  | about 1690      | 1714–1716               | Chronicle 1960, [p. 1](https://archive.org/details/dokumen.tips_istoria-tarii-romanesti-1290-1690-letopisetul-cantacuzinesc/page/n62/mode/1up)                                              | pre apa **Tisei** ajungînd şi pînă la Maramurăş        |
| ☑    | `hf-0048` | Argeș | about 1690      | 1714–1716               | Chronicle 1960, [p. 106](https://archive.org/details/dokumen.tips_istoria-tarii-romanesti-1290-1690-letopisetul-cantacuzinesc/page/n167/mode/1up)                                           | la Negoeşti pre apa **Argeşului**                      |
| ☑    | `hf-0049` | Timiș | 1717–1723       | Cantemir's revised copy | Cantemir, [p. 145](https://cantemir.asm.md/files/u1/hronicul_vechimei_a_romano_moldo_vlahilor_vol_I.pdf#page=145)                                                                           | agiungând la apa **Timişului**                         |
| ☑    | `hf-0050` | Criș  | 1727            | Not stated              | Hurmuzaki XV/2, [p. 1617](https://archive.org/download/arhive_documente_privind_istoria_romaniei/Hurmuzaki%20-%20DIR%20-%20Vol%2015.2%20%28Scrisori%20Ardelene%201601-1825%29.pdf#page=947) | protopop Giurge din Pestes, despre **Crişul Repede**   |

- **Two dates matter.** Only the letter of 1684 survives in a dated original. The chronicle and Costin's work are known from copies made in the 1710s, which may have changed the spelling.
- **Costin's date is disputed.** Giurescu argues for 1673–74, against the view that he wrote after 1685. The row spans both, up to his death in 1691.
- **Most forms are genitives,** as printed: _apa Oltului_, "the water of the Olt".
- **None found for the Someș or the Cerna.**
- **Leads, without rows:** a letter from Câmpulung of 31 March has "de ceia paarte de Prut" (Hurmuzaki XV/2, no. MMDLX, p. 1393), but Iorga supplies its year, 1684. The chronicle also names the Siret and the Olt, and Cantemir the Tisa, Olt, Prut and Siret.
- **Searched without a usable form:** Hasdeu's _Cuvente den bătrâni_, Hurmuzaki XI, XII and XV/1. Gaster's _Chrestomathie_ I could not be searched reliably, because its machine-read text is too poor.

## The public page

[`/river-names/`](../../../src/pages/river-names.astro) lists every form whose locator is `verified`, by river. A `pending` form never appears; a river with none is only named. A derivation appears once its citation is `verified`, under "How the name reached Romanian". The column `reader_note` holds what readers see: a short caution on a form, or a summary of a derivation. For an `other` path the note opens with a short name for it, as "Name. Text".

## Still to do

**For the author**

- [x] Read each form in the page images: done by the author for all 21 forms on 28 December 2026 ([page check sheet](wp3-page-checks.md)). Every locator is `verified`; the notes on `pending` in the slices above describe the day they were written.
- [x] Rate the confidence of `hf-0001` to `hf-0017`: done on 28 December 2026 ([ratings](wp3-page-checks.md#ratings)).
- [x] Decide whether the Maris and Marisos (`hf-0010`, `hf-0011`) are contested: the Maris is, the Marisos is not (28 December 2026).
- [x] Check slice 6 on the page and name each river (`hf-0022` to `hf-0025`): done on 28 December 2026.
- [x] Rate the confidence of `hf-0022` to `hf-0025`: `secure` (28 December 2026).
- [x] Decide whether `hf-0007`, Jordanes's _Aluta_, needs a change: it stays the Olt, `possible` and not contested, and its note now cites Davies (Vlad Simion, 2 January 2027). Kovács 2022 takes it as the Olt without argument. On 30 December 2026 AI read G. A. T. Davies, "Trajan's First Dacian War", _JRS_ 7 (1917), [p. 86 and note 1](https://doi.org/10.2307/295582), on a scan. He does not question the river. He doubts that the Iazyges ever reached it, and suggests that Jordanes misunderstood a report of contacts between the two peoples. He quotes the opposite view of Premerstein (_Das Attentat der Konsulare auf Hadrian_, 1908, p. 7), whose book has not been read: the two peoples once met on the Aluta, in the south of Dacia. So the oddity lies in the peoples, not in the name. No study that proposes another river was found.
- [ ] Author: check Davies, p. 86 and note 1, on the page.
- [x] Choose the further rivers: Tisa, Prut, Siret, Argeș and Cerna (28 December 2026).
- [x] Decide on release: the author approved publishing the river names on 28 December 2026. The derivations followed the same day, once their pages were checked.
- [x] Choose how to publish: a page with a table for each river, `/river-names/` (28 December 2026).
- [x] Check slices 7 and 8 on the page (`hf-0026` to `hf-0041`), name each river and rate it: done on 28 December 2026.
- [x] Check `hf-0042`, _Zerna_ (1739), the first dated form of the Cerna: done by the author on 28 December 2026, rated `secure`.
- [ ] Look for an earlier form of the Cerna, for example in Ortvay 1882. Pesty's entry on the river ([_A Szörényi bánság_ II, p. 43](https://archive.org/details/szrnyibns02pestuoft)), read in OCR by AI on 30 December 2026, gives none. It says only that Benkő (_Milkovia_ II, p. 414) also calls the river Egregy.

**Needs WP1 first**

- [x] Check the 14 derivations with the [check sheet](./wp3-derivation-checks.md): done by the author on 28 December 2026. `hd-0003` is now `other`; `hd-0008` stays `via_slavic`.
- [x] Rate the 16 citations (`hd-0001` to `hd-0016`): the author raised all of them to `secure` on 28 December 2026. The rating says only that the scholar gives the path, never that the etymology is right.
- [x] Check the two derivations of the Cerna, `hd-0015` and `hd-0016`, with the [check sheet](./wp3-derivation-checks.md): done by the author on 28 December 2026.
- [ ] Add the other toponymy studies to the registry (Melich, _A honfoglaláskori Magyarország_; Kniezsa, _Erdély víznevei_; Kiss, _Földrajzi nevek etimológiai szótára_; Schramm, _Eroberer und Eingesessene_; Iordan; Poghirc), then record each derivation they give as an `hd-` row or as further Evidence on an existing row. Drăganu 1933 is done (slice 3). Melich and Kniezsa are in REAL-EOD, which needs a person's browser.
- [ ] Record the readings of Ptolemy's Tibiskos (`hf-0008`), each as Evidence citing its scholars.
- [x] Add Herodotus IV.48 (Μάρις) and Strabo VII.3.13 (Μάρισος) from editions whose Greek OCR reads cleanly (slice 2).
- [x] Add a form of the Someș (slice 4). _Samus_ was not found in a classical text.
- [x] Add the medieval Hungarian-chancery forms still missing: Olt (slice 5) and Timiș (slice 6).
- [x] Check the first Romanian-language forms, `hf-0043` to `hf-0050` (slice 9), on the page: done by the author on 28 December 2026.
- [x] Rate the confidence of `hf-0043` to `hf-0050`: `secure` (28 December 2026). Anonymus waits for the author's choice of edition (WP1).

**Later**

- [ ] Decide how a river's course is drawn, and from what named basis (ADR 0031 §3).
- [ ] When CND is accepted, give each form its `attestation` id.
