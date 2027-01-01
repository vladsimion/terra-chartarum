# The Taste of a Place: QA record (KAN-538)

**Checked by AI on 23 December 2026. This is not a sign-off.** The author has not approved the outline, and no person has checked a reading.
Repeat the wording checks if the text changes.

## Errors found and fixed

| Where            | It said                                                  | The source shows                                               |
| ---------------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| Vittoria section | Balsamo "above all praised" _frappato_                   | He says it was by far the most planted vine (p. 114)           |
| Caption, Lagniet | Wine in the second and third lines                       | Wine opens the fifth line, and the vines come in the eighth    |
| Text on Mercator | The trees stand thickest above Catania                   | One thick group is there, and another is as thick to the north |
| Alt text, Homann | Mascalucia                                               | The map prints another spelling. Belpasso is now named instead |
| Notes            | No source for Montanus, Donia or the three belts of Etna | Three notes added                                              |

## Checked against the sources

| Item                                                               | Result                                                                                   |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| Debono, pp. 74, 77, 78, 84 and 86: quotation, dates, prices        | Match the article                                                                        |
| Balsamo, pp. 114-115: export, "Malta, and other places", date      | Match, in machine-read text                                                              |
| Fazello, thesis p. 92: _Catanensium vineae_, villages, three belts | Match                                                                                    |
| Pasqualino, _vignazza_                                             | Matches: a neglected or old vineyard                                                     |
| Sobaler Seco, note 52: founding of Vittoria                        | Partly. The machine text confirms the note. A person should read the date on pp. 140-141 |
| Labels in the seven figures                                        | Read again on the site's own crops                                                       |
| The nine other maps                                                | **Not read again.** The readings of the first pass stand                                 |
| Links in both essays, the map records and the research notes       | 84 of 88 open. The other four refuse automated visits, and none is in an essay           |
| Rights and credits                                                 | As in the [figure log](./figures.md)                                                     |

## The page

In the held build, in Chromium, at desktop and phone width:

| Check                 | Result                                                                                |
| --------------------- | ------------------------------------------------------------------------------------- |
| axe                   | No violations                                                                         |
| Keyboard              | Every stop can be seen and has a focus mark, and the slider moves with the arrow keys |
| Reduced motion        | Nothing moves                                                                         |
| Layout shift          | 0                                                                                     |
| Lighthouse, desktop   | 100 in all four categories                                                            |
| Lighthouse, phone     | Performance 97, the others 100                                                        |
| Headings              | In order, with one main heading                                                       |
| Screen reader         | **Not tried with a real one**                                                         |
| Firefox and Safari    | **Not tried.** They are not installed here                                            |
| Interaction           | One slider and no map layer, as the outline asks                                      |
| Links to other essays | **None in the text.** The author should choose them                                   |

## Known limits, and what is proposed

| Limit                                                       | Proposal                                                                                                                                                                |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Coronelli and Schmettau were read from poor images          | Accepted. Better images are wanted and do not block release                                                                                                             |
| The atlas of 1640 in Madrid was not opened                  | **Resolved.** Its general map is now in the essay                                                                                                                       |
| _Vinghiazzi_ as a vineyard name is likely, not proved       | Accepted. Orcel's _Vignazzi_ supports it                                                                                                                                |
| Who copied the label from whom is not known                 | Accepted. It is listed as open                                                                                                                                          |
| The Donia link rests on one signature and a catalogue entry | Accepted as "possible"                                                                                                                                                  |
| No claim about Marsala                                      | Accepted until a scholarly source is read. One is, since 1 January 2027: [Cancila](wine-source-chronology.md#marsala). Whether to add a sentence is the author's choice |

**Decided by Vlad Simion on 24 December 2026.**

## Before release

1. Approve the claim ledger. The outline was approved on 24 December 2026.
2. Check the readings of the seventeen maps, starting with the seven figures.
3. Choose links to other essays.
4. Try the page with a screen reader, and in Safari and Firefox.
5. Set a date, and make the social image with `npm run build-og-images`.
