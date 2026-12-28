# Hiatus chronicles: first reading of the Hungarian chronicles

First reading for the `hw-chronicles` family (KAN-349), made so that the
author's review is a check and not a hunt. Read by AI on 28 December 2026.
**No person has checked it and nothing is promoted:** `hs-chronicles` stays
`candidate` and `not_surveyed`.

## The question

When these Latin histories name Transylvania and the land south of the
Carpathians, do they call them _Dacia_?

## The recorded edition of Thuróczy cannot answer it

The witness row cites MEK 10633 for Thuróczy. That file is **László Geréb's
Hungarian translation** (Magyar Helikon, 1957), and it begins with the
coronation of Queen Mary. It has neither the Latin words nor the early
chapters. The reading below uses Latin editions instead.

| Work                       | Edition read                                                              | How it was searched                      |
| -------------------------- | ------------------------------------------------------------------------- | ---------------------------------------- |
| Anonymus, _Gesta_          | Endlicher, _Rerum Hungaricarum monumenta Arpadiana_ (1849) [^e], pp. 1-54 | Machine-read text                        |
| The same, second edition   | Juhász (Budapest, 1932), [MEK 19808](https://mek.oszk.hu/19800/19808/)    | Machine-read text                        |
| _Cronica Hungarorum_       | Endlicher [^e], pp. 60-82                                                 | Machine-read text; hits read on the page |
| Simon of Kéza, _Gesta_     | Endlicher [^e], from p. 83                                                | Machine-read text                        |
| Thuróczy, _Chronica_, 1488 | _Rerum Hungaricarum scriptores varii_ (Frankfurt, 1600) [^f], to p. 197   | Machine-read text; hits read on the page |

[^e]: Internet Archive, [`rerumhungaricar00endlgoog`](https://archive.org/details/rerumhungaricar00endlgoog). Printed page = scan leaf minus 14.

[^f]: Internet Archive, [`bub_gb_Isyut8pKWeIC`](https://archive.org/details/bub_gb_Isyut8pKWeIC). Printed page = scan leaf minus 20.

## Where Dacia and the Dacians are named

All five passages were read on the page image.

| Passage                        | Text                                                                        | What it means there                                                        |
| ------------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| _Cronica Hungarorum_ 1, p. 61  | "inde uero Daciam ingrediens"                                               | Denmark: Attila comes from Lithuania and _Scucia_                          |
| _Cronica Hungarorum_ 1, p. 62  | "in Dacia mare ascendit"                                                    | Denmark: he sails from there to the mouth of the Rhine                     |
| Thuróczy, before ch. VII, p. 9 | "in eademque parte Scythiæ Alaniam, Gotiam, Daciam, Rhetiam, regna … ponit" | A region of European Scythia, in a list credited to Isidore                |
| Thuróczy, ch. VII, p. 9        | "Chalybes vero & Dacos à cæteris Scythis crudelitatis immanitate …"         | An ancient people, in a passage that names Solinus and Mela as its sources |
| Thuróczy, ch. XVII, p. 22      | "super Dacos, Normannos, Frisones, Lituanos, & Prutenos"                    | Probably the Danes, from the company they keep                             |

No form of _Dacia_ or _Daci_ was found in Anonymus, in either edition, or in
Simon of Kéza.

## What the same works call the lands

| Work     | Name                                                             | Page        |
| -------- | ---------------------------------------------------------------- | ----------- |
| Anonymus | _terra Ultrasiluana_, "ubi Gelou quidam Blacus dominium tenebat" | p. 24, § 24 |
| Thuróczy | _Erdeleu_                                                        | pp. 31, 32  |
| Thuróczy | _partes Transalpinæ_, whose people are _Volahi_ or _Walohi_      | p. 124      |

**The passage that matters most is Thuróczy, p. 32.** The captain Gyula, out
hunting, found "ciuitatem magnam in Erdeleu … quæ iam pridem à Romanis constructa
fuerat": a great city in Transylvania, built long ago by the Romans. The text
remembers the Romans there and still says _Erdeleu_. Chapters like this one were
probably taken over from older chronicles; that was not checked, so the wording
may not be Thuróczy's own.

## What this may support

In Thuróczy the name is present, as an ancient region in a learned list, and is
not found where he describes Transylvania and Wallachia. The class that fits is
`named_elsewhere`, whose definition is that the target is "named in another
passage … but not at the focal locator". `not_named` would be wrong for him.
Anonymus and Simon of Kéza are possible `not_named` cases, each needing its own
row, because one row cannot hold two classes.

It does not show that the name was unknown, or say anything about who lived
there.

## Limits

- **A search is not a reading.** The machine-read text of the 1600 print is poor.
  A form of _Dacia_ that it garbled would have been missed.
- **The 1600 print is not the 1488 print.** The scan of the 1488 book
  ([`prefatiomagistri00thur`](https://archive.org/details/prefatiomagistri00thur))
  was also searched and gave no hits, but its text is too garbled for that to count.
- **Printed editions only.** No manuscript was seen, and variants were not compared.
- **Not covered:** the Illuminated Chronicle, the _Chronicon Posoniense_ as a
  separate witness, and every chronicle from outside Hungary.

## For the author

- [ ] Read the five passages, and Thuróczy pp. 31-32 and 124, on the page.
- [ ] Read Anonymus §§ 24-27 and Thuróczy's chapters on Transylvania and Wallachia
      through, not by search.
- [ ] Choose the edition of Thuróczy to cite. The source record
      `src-gesta-thuroczy-chronicles` still names MEK 10633 as his _Chronica_.
- [ ] Decide whether `hs-chronicles` becomes one row per work, and give each its class.
- [ ] Then change the sentence in the _Hiatus_ essay that says four of five groups
      are not read. It is right until this review is done.
