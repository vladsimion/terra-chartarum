# Test T-SD: when does a thin record count as a gap? (KAN-600)

**Status: approved by Vlad Simion on 24 December 2026.** Drafted by AI the same day. It completes rule 4 of
[the four rules](settlement-sources.md#the-four-rules-for-t-sd). No period had been graded when it was approved, but one rough count had been seen: see [what was known beforehand](#what-was-known-beforehand). **It does not change after counting starts.**

## The rule in short

A period has a **gap** in a region when its rate of excavated settlements per century is shown to be less
than half the rate of the periods it is compared with. If the sites are too few to show that, or to show
the opposite, the answer is **cannot tell**. "Cannot tell" is a result, and it is reported.

## Before counting: three conditions

A region is graded only if all three hold. Otherwise its answer is "cannot tell".

1. **Like with like.** Every period compared is covered by a source that set out to list all the known
   settlements of the same area. A list of cemeteries does not count as a list of settlements.
2. **Same filter.** The same reasons for leaving a site out are applied to every source. The Lăzărescu thesis
   kept 37 of 119 published sites; a period filtered that hard cannot be set beside one that was not.
3. **Enough sites.** At least 30 excavated and dated settlements in the region, over all the periods
   compared, and at least 10 of them outside the period being tested.

**The chosen sources do not meet condition 1 yet** (table updated on 24 December 2026, when Rustoiu was accepted):

| Region       | 271-450                                              | 450-650                  | 650-1100                  |
| ------------ | ---------------------------------------------------- | ------------------------ | ------------------------- |
| Transylvania | Horedt, not read; Lăzărescu for the upper Someș only | Rustoiu, 455 to 567 only | Gáll and others, from 600 |
| North-west   | **None chosen**                                      | Stanciu, to about 625    | **None chosen**           |

The annex of Gáll and others covers the nine Transylvanian counties and none of the north-west. Once Horedt has been read, 271-450 can be compared with 650-1100 in Transylvania. The period most in dispute, 450 to 650, has a list for 455 to 567 only, and is counted by [the addition at the end](#addition-a-period-that-is-only-partly-covered).

## What is counted

- **One row per site and phase.** Two sources that list the same site give one row.
- **Settlements only.** Cemeteries and stray finds are counted beside them and never added in.
- **Excavated sites only.** Fieldwalked sites are counted beside them, as a check.
- **Placing a phase in a period.** It goes to the period that holds at least two thirds of its date range.
  "7th to 8th century" (600-800) goes to 650-1100. "7th century" alone cannot be placed, because the
  boundary cuts it in half. Unplaced phases are left out, and their number is reported.
- **A site used in two periods** counts in both, if the source dates finds to each.

## The calculation

Years are counted only where a source covers them (see [the addition](#addition-a-period-that-is-only-partly-covered)). Take the number of settlements in the tested period, `x`, and in all the periods compared, `n`. With `L` the
length of the tested period and `R` the total length of the others, a rate exactly half that of the others would put
a share `p = 0.5L / (0.5L + R)` of the sites in the tested period.

- **Gap:** the chance of `x` or fewer sites, at that share, is 5% or less (one-sided binomial test).
- **No gap:** the chance of `x` or more is 5% or less.
- **Cannot tell:** neither.

With all three periods compared:

| Sites in all | 271-450: gap if / no gap if | 450-650: gap if / no gap if | 650-1100: gap if / no gap if |
| ------------ | --------------------------- | --------------------------- | ---------------------------- |
| 30           | 0 / 8 or more               | 0 / 8 or more               | 6 or fewer / 17 or more      |
| 40           | 1 or fewer / 9 or more      | 1 or fewer / 10 or more     | 9 or fewer / 21 or more      |
| 60           | 2 or fewer / 13 or more     | 3 or fewer / 14 or more     | 15 or fewer / 30 or more     |
| 80           | 4 or fewer / 16 or more     | 5 or fewer / 17 or more     | 22 or fewer / 38 or more     |
| 100          | 6 or fewer / 19 or more     | 7 or fewer / 21 or more     | 28 or fewer / 46 or more     |

**How often it would be wrong.** If settlement had really stayed level, the rule would announce a gap less than
once in a thousand. It is weaker the other way: if settlement in 271-450 had fallen to a tenth, 30
sites would show it 44% of the time, 60 sites 78% and 100 sites 98%. A small sample will usually end in "cannot tell".

## Allowing for excavation

- **Between periods in one region**, the amount of digging is the same for all periods, so it cancels out. What does not cancel
  is what archaeologists looked for, and how easily each period's pottery is recognised. No figure
  corrects for that, so it is stated beside every result.
- **Between regions or counties**, digging does not cancel. Counts are divided by the number of excavation
  reports for that county in the _Cronica cercetărilor arheologice_ (1983 to 2023). This comparison is needed for H1.4. It
  is descriptive only, because older digs are missing.

## Four repeats

A gap, or no gap, is reported only if the same answer comes back each time. If one repeat disagrees, the
answer is "cannot tell" and the disagreement is named.

1. **After 300.** Use 300-450 in place of 271-450, since H1.1 speaks of a gap after about 300.
2. **Unplaced phases** put into every period they touch.
3. **Close dates only:** phases dated to 200 years or less.
4. **Each source left out in turn**, where another covers the same period.

A repeat that has too few sites to run is reported as not run. It does not count as agreement.

## What each answer means for the hypotheses

| Answer in Transylvania    | H1.1 (stayed north)      | H1.2 (came later)                                                      | H1.4 (stayed at the margins)      |
| ------------------------- | ------------------------ | ---------------------------------------------------------------------- | --------------------------------- |
| Gap in 300-450 or 450-650 | Weakened                 | Consistent; not proved                                                 | Consistent, if the margins differ |
| No gap in either          | Not weakened; not proved | Weakened only if the settlements are shown to be Romanised, separately | Weakened, if the margins match    |
| Cannot tell               | No change                | No change                                                              | No change                         |

- **A settlement shows that people lived there.** It does not show what language they spoke.
- **A gap in the finds is not proof that people left.** Mobile herders (H1.5) would leave little to find.
- The 650-1100 result describes the later period. It bears on none of these by itself.

## Decided, and still open

- **Decided:** a gap means less than half the rate, and a region needs at least 30 sites.
- **Open:** the missing settlement lists. Where none is found, the answer is "cannot tell", and the essay says so.

### Leads for the missing lists

Searched on 24 December 2026. None of the works in this table has been opened, so
none is a chosen source yet. The Transylvanian list was found and read the same day; see below.

| Gap                   | Lead                                                                                                                            | What is known                                                                                                                                                                                                                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| North-west, 271-450   | R. Gindele, _Die Entwicklung der kaiserzeitlichen Siedlungen im Barbaricum im nordwestlichen Gebiet Rumäniens_ (Satu Mare 2010) | Stanciu ([2019](https://ephemerisnapocensis.arheologie-istoriaartei-cluj.ro/Articles/Articles%202019/01_EN_2019.pdf), p. 15, n. 25) cites it for excavations in 77 settlements. They are of the 2nd to 4th centuries, so only the phases after 271 count, and the 5th century needs another source. |
| North-west, 650-1100  | C. Cosma, _Vestul şi nord-vestul României în secolele VIII-X d. H._ (Cluj-Napoca 2002)                                          | Listed in the author's [CV](https://acad-cj.ro/acte/scosaar/conducatori/Cosma_C%C4%83lin_CV.pdf). By its title it leaves out the later 7th and the 11th centuries. Whether it has a site list is not known.                                                                                         |
| Transylvania, 450-650 | C. Cosma, "Aşezări şi tipuri de locuinţe în spaţiul Transilvaniei intracarpatice în secolele V-VI d. Ch."                       | Listed in the same CV. No copy online was found.                                                                                                                                                                                                                                                    |

### Found: a settlement list for Transylvania, 455 to 567

G. T. Rustoiu, "Habitatul în Transilvania în a doua jumătate a secolului al V-lea şi prima jumătate a secolului al
VI-lea", in Z. K. Pinter, I. M. Ţiplic and M. E. Ţiplic (eds), _Relaţii interetnice în Transilvania (secolele VI-XIII)_
(Bucharest 2005), pp. 39-84. The author of this project supplied the volume; AI read the chapter on 24 December 2026.
**Accepted by Vlad Simion on 24 December 2026 as the source for 455 to 567.** The years 567 to 650 stay marked as not covered.

- **What it lists:** 111 settlements (pp. 52-64), with the place, how each was found, what was found, and references. The
  running text says 114 on p. 43 and 111 in the English abstract. Cemeteries and stray grave goods are left out on purpose.
- **Excavated:** 31, by the abstract, against 49 found on the surface. The remaining 31 are not explained there; many
  entries give no method.
- **The entries themselves give other counts.** Copied into [a table](settlement-sources.md#the-rustoiu-table), 37 of 113 entries are
  excavated, and four of those fit 455 to 567 badly. The test will use the checked table, not the figure of 31.
- **Area:** the former Roman province inside the Carpathians, not all of modern Transylvania (p. 40).
- **Dates:** 455 to 567, the years of the Gepid kingdom (p. 40). **567 to 650 is still not covered.**
- **Its filter is strict.** Sites dated only broadly, such as "4th to 6th century" or "5th to 7th century", are left out
  (p. 40). Under condition 2, the same filter must be applied to Horedt and to Gáll and others.
- **Surface finds lean on one county.** Many entries are in Bistriţa-Năsăud, mostly fieldwalked by one archaeologist, C. Gaiu.
  This is why only excavated sites are counted.

**In the same volume, for the north-west after 650:** D. Băcueţ-Crişan, "Depresiunea Silvaniei în secolele VII-XI", pp.
85-109. It counts 88 sites from the later 7th to the 11th century, most known from surface finds only. It covers one basin in
Sălaj county, and its list (pp. 100-101) gives names without dates or methods. It cannot serve as the source for the region. It
calls Cosma 2002 a doctoral study of the north-west.

## Addition: a period that is only partly covered

**Approved by Vlad Simion on 24 December 2026.** Raised by AI the same day, after Rustoiu was accepted, because the rule did not
say what to do when a source covers part of a period.

**Rates use only the years that a source covers.** `L` and `R` in the calculation are covered years. The tested stretch is named
by those years, and the answer says nothing about the rest. Condition 1 is then met for the covered years only.

Rustoiu covers 112 of the 200 years from 450 to 650. Dividing by 200 would make settlement look thinner than it was. The result
will be given for 455 to 567, and 567 to 650 stays "cannot tell" until it has a list. If the other two periods are covered in
full, the limits for 455 to 567 are:

| Sites in all | Gap if          | No gap if  |
| ------------ | --------------- | ---------- |
| 30           | cannot be shown | 6 or more  |
| 40           | 0               | 7 or more  |
| 60           | 1 or fewer      | 10 or more |
| 80           | 2 or fewer      | 12 or more |
| 100          | 3 or fewer      | 14 or more |

## What was known beforehand

**Correction, 24 December 2026.** Earlier versions of this page said that no site had been counted by period. That was wrong.

- **Before the rule was drafted,** AI ran a rough script over Annex 1 of Gáll and others, to see how precisely its sites are
  dated. It also returned a count: about 87 excavated settlements, 7th to 11th century. The script left many entries
  unclassified, so the true figure is probably higher. The author was not told before approving the rule.
- **Before the addition on covered years,** the figure of 31 excavated sites in Rustoiu was known to both.

**What this means.** With 31 sites in 455 to 567, the rule gives "no gap" whenever the total is 278 or fewer. The likely
answer for those years can therefore be guessed already, before the filters and repeats. The rule for those years is not a blind test, and the
essay must say so. Nothing has been counted for 271 to 450.

**The author confirmed the rule again on 24 December 2026,** after reading this correction. The rule is unchanged.
