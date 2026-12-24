# Hiatus: the held essay and its timeline

**KAN-350. Drafted by AI on 23 December 2026. Held. The author approved the text and the room (Archive) on 24 December 2026.**

The essay is [`hiatus.mdx`](../../src/content/essays/hiatus.mdx), with `releaseAt: 2099-01-01`. See it with `npm run dev:held`.
The figure is [`HiatusTimeline.astro`](../../src/components/islands/HiatusTimeline.astro).

## What it argues

A gap in the maps is not yet a silence. The essay explains six kinds of gap and shows which kind each group of sources has now.
It claims no silence, because no source group has been reviewed.

Only two uses of the word stand on the timeline. A person has reviewed both in the name-use ledger: Hereford, about 1300, and Ortelius, 1595.
The three labels of 1570 are left out until they are reviewed.

The section "Maps that name it" was reworded on 24 December 2026, with the author's approval. It now says that many
medieval maps carry the name and that their makers had it from books. Source: Dan Dana and Măriuca Radu, "Transilvania pe
harta de la Hereford (sec. XIII)?", _Studii și Materiale de Istorie Medie_ XX, 2002, pp. 256-257 and 260-262, read by
the author. The maps are not on the timeline: none has a reviewed row in the ledger except Hereford.

## How a gap is drawn

| Class              | Shown as          | Mark             |
| ------------------ | ----------------- | ---------------- |
| `not_named`        | Silent            | S, solid         |
| `named_elsewhere`  | Named elsewhere   | E, half filled   |
| `not_asked`        | Wrong question    | Q, stripes       |
| `extra_muros`      | Outside its frame | F, empty outline |
| `survival_unknown` | Perhaps lost      | L, broken line   |
| `not_surveyed`     | Not read yet      | N, dots          |

Only `not_named` may be solid. A test holds that rule. All six stay in the key, even with a count of zero.

## Against the ticket

| Criterion                                            | State                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Silence, irrelevance, loss and frame look different  | Done                                                                                        |
| A missing map is never shown as missing evidence     | Done                                                                                        |
| Filters and panels lead to **reviewed** records      | **Open.** They lead to records. All five are candidates, and each panel says so.            |
| Argument, rights, room and cross-links complete      | Drafted. There are no reproductions, so no image rights are needed. Approved by the author. |
| Keyboard, reduced motion, mobile, Playwright and axe | Checked in the held build, in Chromium only                                                 |

## Before release

1. Choose a sample in one group and read it. The [notary's acts](./hiatus-notarial-scoping.md) need a decision first: could such a text use the word at all?
2. Promote the state with a named reviewer, and freeze the package again.
3. Review the three labels of 1570, or leave them out for good.
4. Rewrite the sentences that count groups. "Four of the five" is written by hand.
5. Set a date. The text was approved on 24 December 2026; approve again any sentence that step 4 changes.
