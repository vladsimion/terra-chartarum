# The printing network, 1508 to the 1560s (KAN-595)

Where the first books of Wallachia and Transylvania were made, who printed them, and what
is known of the copies. Moved from `terra-chartarum-next`. Held research: nothing here is
on the Atlas, cited by an essay or shown to readers.

**No person has verified a page reference.** All seven are `pending`.

## What is recorded

| Edition                                 | Made at                       | Printer                           | Copies          |
| --------------------------------------- | ----------------------------- | --------------------------------- | --------------- |
| Liturghier, 10 November 1508 (Slavonic) | Dealu Monastery, _attributed_ | Macarie, _stated_ in the epilogue | Survives        |
| Catechism, 1544 (Romanian)              | Sibiu, _attributed_           | Not recorded                      | None known      |
| Molitvenic, 1545 (Slavonic)             | Târgoviște, _attributed_      | Dimitrije Ljubavić, _attributed_  | Not established |
| Apostol, 1547 (Slavonic)                | Târgoviște, _attributed_      | Dimitrije Ljubavić, _attributed_  | Not established |

Coresi has a record but no edition. Which books were his first at Târgoviște and at
Brașov, and when, waits for Bianu and Hodoș I and the colophons.

```text
data/danube-lands/
  editions.csv        the books
  edition-places.csv  where each was made, or where a copy is kept
  edition-people.csv  who printed it
  printers.csv        Macarie, Ljubavić, Coresi
```

The evidence and sources are in the shared `evidence.csv` and `sources.csv`, and Dealu is
in `places.csv`.

## The rules

- **Every place link says its role.** `produced_at` is where the book was made. `held_at`
  is where a copy is kept. A map that pins a book to its library, without saying so,
  misleads.
- `basis` is `stated` if the book itself names the place or person, `attributed` if
  scholars supply it. It is separate from confidence.
- An edition has at most one `produced_at`. Older attributions go in the notes and are
  never drawn.
- `held_at` needs a named holder and a start date. A copy that moved gets one row for each
  holding. An end date means "formerly at".
- `survival` is stated, never inferred. An empty list of copies does not mean lost.
- `secure` needs evidence whose page a person has read.
- A printer's movements are read from the dated books. Never store or draw a path.

`npm run danube:validate` enforces these, except the two about notes and paths.

## Copies of the 1508 Liturghier: a lead that does not add up

[Negoiță](https://mappingeasterneurope.princeton.edu/item/the-slavonic-leitourgikon-of-macarie-1508)
says that 12 copies survive, five in Romania and seven abroad. The holders that page lists
come to eight abroad:

| Holder                                                                                    | Copies |
| ----------------------------------------------------------------------------------------- | ------ |
| Library of the Romanian Academy, Bucharest                                                | 3      |
| National Library of Romania, Bucharest                                                    | 1      |
| Library of the Archbishopric of Sibiu                                                     | 1      |
| Russian collections, among them the State Historical Museum and the State Library, Moscow | 5      |
| Széchényi Library, Budapest                                                               | 1      |
| Library of Hilandar Monastery, Mount Athos                                                | 1      |
| National Library of Serbia, Belgrade                                                      | 1      |
| **Total**                                                                                 | **13** |

So no `held_at` row was written. Each needs the holder's own catalogue, a shelfmark and a
date from which the copy is known there. Two of the Academy's copies are said to come from
Bistrița Monastery and one from the church of Alba Iulia, which would be former holdings.

## Other leads

- **Earlier attributions of the 1508 book.** Negoiță names Venice and Bistrița. The
  archive also lists Snagov, Govora and Cetinje, with no source read for them.
- **Two more books by Macarie at Târgoviște**, in Negoiță: the Octoechos (26 August 1510)
  and the Gospels (25 June 1512). They are inside this period and have no record.
- **Who Macarie was** is debated. Negoiță finds it most plausible that he was the printer
  of Cetinje, known later at Hilandar.
- **Paper.** That the 1508 paper is Venetian, brought by Sibiu merchants, is one evidence
  row at `possible`. It rests on watermarks. Do not draw it as a route.

## Still to do

- [ ] Read the 1508 epilogue (fols. 255–56) and Panaitescu's study (pp. v–lxiii) in the 1961
      facsimile. Bianu and Hodoș I describe the book at pp. 1–8.
- [ ] Read Bianu and Hodoș I and the colophons for the 1545 and 1547 books. If a colophon
      names Târgoviște, change that `basis` to `stated`.
- [ ] Read Demény and Demény (1986) on the 1544 catechism.
- [ ] Add Coresi's first editions, and the 1510 and 1512 books by Macarie.
- [ ] Settle the count of 1508 copies, and add each one.
- [ ] Find a cited location for Dealu, and the printers' life dates.
- [ ] Before release, ask five readers where the 1508 book was made, using the map.

## What changed on the move

- The archive left folios and pages "to read". Two folio references, one page range and
  the passage on paper were filled in by AI from Negoiță on 23 December 2026. The notes
  say so.
- The archived network layer and its collection were not moved as records. They held no
  data: the layer was built from the place links of the published editions, and the
  collection opened it together with the [corridors](README.md#corridors). If the network
  is published, build the layer the same way, never by hand. Show production places
  first, and copies only on request.

The decisions are in the archive:
[0014](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0014-bibliography-model.md) (bibliography),
[0021](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0021-place-roles.md) (place roles) and
[0023](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/adr/0023-person-records.md) (person records). So are
[the specification](https://github.com/vladsimion/terra-chartarum-next/tree/f8cd274f0fff38d8b403306fad563a22d7000898/specs/012-printing-network) and
[its dossier](https://github.com/vladsimion/terra-chartarum-next/blob/f8cd274f0fff38d8b403306fad563a22d7000898/docs/confluence/spec-012-printing-network.md).
