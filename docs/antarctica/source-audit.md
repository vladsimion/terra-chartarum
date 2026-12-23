# Antarctic source, bibliography and rights audit (KAN-420)

The research foundation for TERRA INCOGNITA, built before any public prose or
map interaction depends on an object nobody has identified.

Tables: `data/antarctica/sources.csv`, `map-objects.csv`, `source-gaps.csv`.

## What the audit holds

Forty-three sources across eleven claim families, twenty map objects of which ten
are verified from a catalogue record,
and twenty-two recorded gaps: two open, two in progress and eighteen closed.

The bibliography is grouped by argument rather than alphabetically, because the
question a reader has is never "what has been published about Antarctica" but
"what supports this sentence". Every source carries the act it serves and the
claim family it belongs to, and the validator refuses the dataset if any of the
five clusters the specification requires - Coronelli, Cook, discovery priority,
the cumulative synthesis, Endurance navigation - has no source at all.

## What verification means here

Three states, and the distinction between them is the point of the audit.

- **verified** - the catalogue record or edition was opened during this audit and
  the fields were transcribed from it.
- **partially_verified** - the object's identity was established from an
  authoritative search result, but the record itself was not opened.
- **unverified** - recorded from scholarly knowledge and not yet checked against
  any catalogue.

Five objects are verified: Coronelli's _Terre Artiche_, two Greenwich impressions
of the 1777 Cook chart, and the 1874 and 1910 cumulative ice charts. Six source
records have been read and marked `source_checked`, including the distinct
polar texts in the _Atlante Veneto_ and _Epitome Cosmografica_. The records now
support three findings that change the argument: the two Cook impressions carry
different catalogue attributions; the 1910 chart revises the 1874 compilation;
and Coronelli's 1688 globe draws a conjectured southern coast as doubtful, while his
_Atlante Veneto_ text rejects several claimed southern lands.

Everything else is unverified or partially verified. A rule enforces the obvious
consequence: a source may not be marked verified while its locator is still
pending, because knowing a book exists is not having read a page of it.

## Rights

No object in the register is cleared for reproduction. The register separates
the rights of the _work_ from the rights of the _scan_, and the verified objects
show why. The Greenwich works are long out of copyright as engravings, but their
catalogue records state no reuse licence and the ice charts carry a Crown
copyright credit line. They are therefore `research_only` until Royal Museums
Greenwich answers in writing. The Coronelli work is public domain, but the
Rumsey scan's reproduction use remains undetermined.

The validator will refuse any row that claims a reproduction use without open
rights, a verified identity and a named scan source. Dealer and auction listings
are refused as a source of record outright.

## The gaps

Twenty-two recorded gaps, of which eighteen are closed. Each names what it blocks
and what would close it, in the shape every programme shares: see the
[source-gap register contract](../terra-chartarum/source-gap-register.md).
`python3 scripts/antarctica/review.py gaps` lists the live ones by what they
block. The four still live:

1. **No copy of the Mercator 1569 world map has been selected**
   (`ant-gap-fine-mercator-ortelius-states`, open). The Fine and Ortelius halves
   of the row are settled. What remains is to name one holding copy, or to record
   the decision to argue Act I from a documented facsimile.
2. **No table of dated positions exists for the drift year**
   (`ant-gap-drift-position-table`, open). The complete run is in Worsley's
   workbook, Canterbury Museum 2001.177.1, which this project has not seen.
3. **The uncertainty of the 1915 sinking position is unread**
   (`ant-gap-endurance22-position`, in progress). Both positions are held, and lie
   about 10 km apart. The chronometer-error paper has not been read, so that
   distance cannot be called an error.
4. **D'Urville's hydrographic atlas has not been located**
   (`ant-gap-durville-charts`, in progress). The plates identified so far are
   illustrated scenes, not the charts Act V needs.
