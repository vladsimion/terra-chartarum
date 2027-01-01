# Carta Rubra: one census, four maps

**KAN-355. Built by AI on 23 December 2026. Candidate: the figures still have to be checked against the census volume by a person.**

The same people can fill a map in very different ways. This package takes one table of the 1910 census and colours it by four
rules, so that the rule can be told apart from the data and from the claim made with it.

- Table: [`carta-rubra-census-1910.csv`](../../data/dacia/reference/carta-rubra-census-1910.csv)
- Rules, sources and limits: [`carta-rubra-methods.json`](../../data/dacia/reference/carta-rubra-methods.json)
- Code: [`carta_rubra.py`](../../scripts/dacia/carta_rubra.py), read by the site through `src/lib/carta-rubra.ts`

## Result

Share of the coloured ink, for the land assigned to Romania in 1920:

| Rule                                     | Romanian | Hungarian | German | Other | Land left white |
| ---------------------------------------- | -------: | --------: | -----: | ----: | --------------: |
| _The people themselves_                  |     53.8 |      31.6 |   10.7 |   3.9 |                 |
| One colour per county                    |     67.6 |      22.0 |   10.4 |   0.0 |             0.0 |
| Shares of each county                    |     53.8 |      32.2 |   10.2 |   3.7 |             0.0 |
| Teleki's rule: 100 people to a square km |     53.8 |      31.6 |   10.7 |   3.9 |            48.5 |
| Circles for towns only                   |     17.6 |      64.7 |   15.4 |   2.3 |    not measured |

What this supports:

1. **Teleki's rule keeps the census shares exactly.** Every group gets ink in proportion to its people. If his map misleads, the cause is not
   this rule. It would have to be the choice of colour, the placing of the colour, or the white land.
2. **The white is large.** Almost half the land has no colour, and the mapmaker decides which half. The table cannot say where Teleki
   put it. Only his map can.
3. **The older rule was not neutral.** One colour per county adds 14 points to the Romanian share and takes 10 from the
   Hungarian. In four of the 22 units the winning group is not even a majority.
4. **A map of towns alone reverses the picture.** It leaves out 87 people in every 100.

What it does not support: any statement about where in a county people lived, about nationality as people felt it, or about the
effect of red on a viewer.

## The table

There are 22 units, each with a rural and an urban row. The source is Károly R. Nyárády,
[_Erdély népesedéstörténete_](https://mek.oszk.hu/04700/04757), edited by Árpád E. Varga (Budapest, 2003), which reworks the census for
the land inside Romania. The units are his. Five are parts of counties that the frontier cut, and they are marked `frontier_split`.

Checks made:

- Rural and town rows add up to the county population in a separate table (4) for all 22 units.
- The rows reach the printed totals: 5,263,282 people and 102,200 square kilometres.
- Three small faults in the printed source are kept and recorded, the largest of them 260 people.

**Not checked:** the census volume itself. It is on [Hungaricana](https://library.hungaricana.hu/en/view/NEDA_1910_01/), which refused an automated request.

### Yiddish is put back under German

**Decided by Vlad Simion, 1 January 2027: use the census columns.** The work was done by AI, and a person should check it.

Nyárády's German and "other" columns are not the census ones. Varga's [introduction to his book](https://mek.oszk.hu/04700/04757/pdf/erd-bev3.pdf) (p. 28) says that for 1880-1910
he took people of the Jewish religion who had declared German as their mother tongue, most of them speakers of Yiddish, out of the German column and counted them as a Jewish
nationality inside "other". The census had them under German.

His tables 40 and 42 print that Jewish group for every county and town, so the step can be undone. The column `moved_to_german` in our table gives the number for each row. Take it from German and add it to other to get the
printed figures again.

The result agrees with the 1910 mother tongues that Árpád E. Varga gives for the same land in [a separate study](https://mek.oszk.hu/00900/00983/pdf/erdmagy.pdf):

| Mother tongue |     Varga | This table | Difference |
| ------------- | --------: | ---------: | ---------: |
| Total         | 5,262,896 |  5,263,282 |       +386 |
| Romanian      | 2,830,177 |  2,829,925 |       -252 |
| Hungarian     | 1,664,425 |  1,664,323 |       -102 |
| German        |   565,147 |    565,243 |        +96 |
| Other         |   203,147 |    203,798 |       +651 |

- No county changes its largest group, and the four conclusions above stand.
- Nyárády prints 49,496 such people in all. His county and town rows give 49,266. Some of the town figures are round numbers, so they look like estimates.
- Varga edited both works, so this tests the reading. It is not an independent check of the census.

## The figure

`src/components/islands/CartaRubraMethods.astro` draws the result as five bars: the people, then the ink under each rule. It opens the rule,
what it hides, its use and its claim, and it has the numbers as tables. It draws no map. The preview page shows Teleki's own map above it, in the Boston copy of 1922.

**It is not public.** It says "Candidate data" at the top, and its one page is `/previews/carta-rubra/`, which exists only in the private
preview or with `SHOW_UNRELEASED=1 npm run dev`. `npm run indexing:validate` fails if that page reaches the public build. No essay
uses the figure yet.

Before it can be used:

- [ ] A person checks the table against the census volume.
- [x] The author decides about German and "other": the census columns, 1 January 2027.
- [ ] The author chooses the essay it belongs to.

## Rules for any display

- Nothing may be drawn inside a county as if it were a location. The smallest unit is the county.
- Teleki worked by county district, a finer unit. With districts, "one colour" would give different shares.
- The frontier is the shared layer `dacia-treaty-frontiers`, segment `tf-seg-transylvania-1920`. It is not copied here.
- Each method carries its transformation, what it hides, its historical use and its claim. Show them together.

## Found on the way, for the evidence package (KAN-354)

The package was revised on 28 December 2026. It now has the showing in Paris (`cc-apponyi-teleki-1920`) and the date of the first edition. The other
points are still proposals:

- **Teleki explained his own method in English** in a leaflet of 1919 ([Hungarian Electronic Library](https://www.mek.oszk.hu/10800/10890/10890.pdf)). For
  each county district, "only so many square kilometers were coloured as hundreds of inhabitants are living" there. He wanted to correct maps that worked against
  the "higher civilised and leading element of the country", meaning the towns.
- **The map was shown at the peace talks.** Dániel Segyevy ([2019](https://doi.org/10.5194/ica-abs-1-328-2019)) writes that Albert Apponyi showed it to the Entente's representatives in
  Paris on 16 January 1920. Now recorded as `cc-apponyi-teleki-1920`.
- **The first edition is of 21 February 1919**, not 1920 (the same source). Segyevy counts 12 editions.
- **A reusable copy exists** at the Boston Public Library, printed in 1922. Recorded as `cr-map-teleki-boston-1922`, and chosen as the Teleki map to show.
- **Kaba gives population figures by county and race** in his report, but in running text and as estimates. They are not a table and were not used.
