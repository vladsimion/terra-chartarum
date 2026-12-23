# The emergence of Romanian: plans and word registers

Moved from `docs/research/transylvania/romanian-emergence/` in the archived
`terra-chartarum-next` on 23 December 2026 (KAN-540, KAN-555, KAN-556). The essay these
serve is KAN-562: see its
[brief](../../editorial/the-emergence-of-romanian-and-the-dacian-question/brief.md).

**These are working papers.** Nothing here is published or cited. Locators are `pending`
until a person has read the page.

| File                                                                           | What it holds                                   | Current home of the data                                            |
| ------------------------------------------------------------------------------ | ----------------------------------------------- | ------------------------------------------------------------------- |
| [romanian-emergence-review-and-plan.md](romanian-emergence-review-and-plan.md) | The plan, and what each work package is for     |                                                                     |
| [wp1-corpus.md](wp1-corpus.md)                                                 | The full reading log for the sources            | [Sources](../romanian-emergence-sources.md) (KAN-557)               |
| [wp2-dacia-moving-name.md](wp2-dacia-moving-name.md)                           | Reading notes on the name "Dacia"               | [Nomen Errans ledger](../../dacia/nomen-errans-ledger.md) (KAN-560) |
| [wp3-hydronym-forms.md](wp3-hydronym-forms.md)                                 | Plan and readings for the river names           | [Danube lands](../../danube-lands/README.md) (KAN-559)              |
| [wp4-vlach-mentions.md](wp4-vlach-mentions.md)                                 | Plan and readings for the Vlach mentions        | [Danube lands](../../danube-lands/README.md) (KAN-558)              |
| [wp5-substrate-consensus-register.md](wp5-substrate-consensus-register.md)     | Plan for the substrate register                 | [wp5-register/](wp5-register/README.md) (KAN-555)                   |
| [wp5-essay-integration-concept.md](wp5-essay-integration-concept.md)           | Three versions of the essay section, by outcome |                                                                     |
| [tlx-lexical-test.md](tlx-lexical-test.md)                                     | Plan for the Romanian-Albanian lexical test     | [tlx-register/](tlx-register/README.md) (KAN-556)                   |

Where a plan and the current data disagree, the data wins: several rows were corrected after
the plans were written.

## Running the registers

The scripts need R; the tests also need `testthat`. They are not part of `npm run build` or
CI. From this folder:

```bash
cd wp5-register && Rscript R/validate.R data && Rscript -e 'testthat::test_dir("tests/testthat")'
```

```bash
cd tlx-register && Rscript R/validate.R data && Rscript -e 'testthat::test_dir("tests/testthat")'
```

Both passed on 23 December 2026, after the move.

## Left in the archive

`wp5-register/tools/locator_raw.csv` and `orel_hits_raw.csv` hold lines of OCR text from
books still in copyright, so they were not copied. The page numbers they gave are already in
`wp5-register/data/`. The scripts in `tools/` need the author's own copies of the books, and
would write both files again.
