# Carta Rubra 1918-1920 evidence package

KAN-354 assembles a source-complete **candidate** package for comparing how
ethnographic evidence was made legible around the post-war settlement. The
machine-readable sources and claims are
[`carta-rubra-sources.csv`](../../data/dacia/reference/carta-rubra-sources.csv)
and
[`carta-rubra-claims.csv`](../../data/dacia/reference/carta-rubra-claims.csv).
They are hash-frozen in
[`research-package-manifest.json`](../../data/dacia/reference/research-package-manifest.json).

## Typed evidence, not one map pile

| ID                            | Type                      | Production posture                                               | Review boundary                                  |
| ----------------------------- | ------------------------- | ---------------------------------------------------------------- | ------------------------------------------------ |
| `cr-map-kaba-1919`            | Map witness               | Primary; LOC/WDL free-use advisory and high-resolution downloads | Sheet transcription pending                      |
| `cr-map-war-office-1918`      | Map witness               | Fallback; LOC/WDL free-use advisory                              | Sheet and explanatory note review pending        |
| `cr-map-teleki-1920`          | Map witness               | Research only; no-copyright statement is U.S.-specific           | Global production rights not inferred            |
| `cr-map-teleki-boston-1922`   | Map witness               | Primary; no known restrictions, full resolution                  | Reading of the sheet pending                     |
| `cr-map-demartonne-1920`      | Map witness/article       | Research only                                                    | Plate state, scale, and reuse review pending     |
| `cr-stat-kaba-report-1919`    | Statistical/report source | Research source with free-use advisory                           | Table-to-map derivation review pending           |
| `cr-stat-hungary-census-1910` | Statistical tables        | Research only; repository permission required                    | Exact table-to-map derivation review pending     |
| `cr-diplomatic-trianon-1920`  | Diplomatic context        | Research only                                                    | UN reuse and legal interpretation review pending |

The production map roles are explicit and cannot pass validation unless
the record has both sufficient resolution and production-wide reuse terms.
The Kaba map is available from the Library of Congress at up to 9654 by 11528
pixels and as JPEG2000. The War Office portfolio supplies a separately cleared
fallback. Teleki's map is primary too, in the Boston copy of 1922: the shown
image and its checksum are in the source record. The other two still need an
exact downloaded derivative and its checksum before the interaction is built.

## Claim discipline

Every high-importance claim names its actor, institution, source, and locator.
`argument_support` keeps three cases distinct:

- `supported`: a checked source explicitly supports the attributed territorial argument;
- `not_established`: the source supports the descriptive claim but not the
  actor's diplomatic intent; and
- `not_applicable`: the record is legal context rather than an advocacy claim.

The current claims deliberately use `not_established` where catalogue metadata
or the visible title supports a method/content statement but does not establish
delegation use or territorial intent. The Teleki record does not by itself prove
how the map was used at the Paris Peace Conference. That use is a claim of its
own, `cc-apponyi-teleki-1920`, and rests on Segyevy
([2019](https://doi.org/10.5194/ica-abs-1-328-2019)): Albert Apponyi showed the
map in Paris on 16 January 1920. He does not say which edition. Treaty of
Trianon Article 27(3) is kept as final legal context, not retrofitted as a map
claim.

## Revision of 28 December 2026

Re-frozen with two changes, both from Segyevy (2019) and both still candidates:

- the new claim `cc-apponyi-teleki-1920`; and
- a note on `cr-map-teleki-1920` that the 1920 issue is not the first edition,
  which he dates to 21 February 1919.

Added later the same day: `cr-map-teleki-boston-1922`, the Boston Public
Library's copy, read from the library's scan, supplied by the author.

- **It is another issue.** Title and text are in English, and the printer is A
  Magyar Földrajzi Intézet R.T., not Klösz.
- **It prints the rule** used in [the methods note](carta-rubra-methods.md):
  "Every square millimeter coloured indicates 100 inhabitants". At 1:1,000,000
  that is 100 people to a square kilometre.
- **It says what the rule cost.** The people of the largest towns, above all
  Budapest, "had to be spread over the empty spaces of the neighbouring
  districts".
- **Date: 1922**, printed in the lower left corner. The allowed years for this
  package now run to 1922 to admit it.
- **Terms:** "No known copyright restrictions. No known restrictions on use."
  The author read them on the library page on 28 December 2026.
- **Image:** the library's TIFF, 6342 by 4666 pixels. Its checksum is in the
  source record; the file is not in the repository.
- **Chosen by the author** the same day as the Teleki map that _Carta Rubra_
  shows. It is a later issue, so a caption must say 1922, not 1919 or 1920.
- **Not shown by the sheet:** which edition Apponyi used in Paris.

## Open review debt

The package is technically complete and production sources are identified, but
all interpretive claims remain candidates. `vd-carta-rubra-claim-review`
requires a named researcher to review each claim against the cited map, legend,
article, table, or treaty before the research gate can pass.
