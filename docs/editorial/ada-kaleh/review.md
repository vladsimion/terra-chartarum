# Ada Kaleh: accessibility, performance and merge gates (KAN-518, KAN-519)

**Checked by AI on 23 December 2026. This is a self-review and approves nothing.** The author approves, merges and sets the date.

## Accessibility and performance (KAN-518)

In the held build, in Chromium, at desktop and phone width:

| Criterion                         | Result                                                                                                                           |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Keyboard path for every control   | Passes. The sliders and the water level use the arrow keys, Home and End. Every stop can be seen and has a focus mark            |
| Alt text on every map image       | Passes, with a test                                                                                                              |
| Contrast, dark                    | axe finds no fault. It cannot judge text that lies over images. For the slider labels, the worst case by calculation is 5.7 to 1 |
| Contrast, light                   | **Does not apply.** The site has a dark theme only                                                                               |
| Reduced motion                    | Passes. Nothing moves                                                                                                            |
| Lighthouse 90 or more             | Desktop 100 in all four categories. Phone: performance 95, the others 100                                                        |
| Large scans at sensible sizes     | Passes. 236 KB on opening and about 570 KB for the whole page. The zoom image loads on request                                   |
| No layout shift                   | Passes: 0, with a test                                                                                                           |
| Screen reader, Firefox and Safari | **Not tried here**                                                                                                               |

**Changed on the way:** a vertical swipe that began on a comparison slider did not scroll the page. Now it does. This applies to every essay that has the slider.

## Definition of done

From the [shared list](../../essay-definition-of-done.md).

| Gate                           | State                                                                                  |
| ------------------------------ | -------------------------------------------------------------------------------------- |
| Builds and validates           | Passes on the working branch: format, lint, types, unit tests, build, browser tests    |
| Argument, spelling and sources | Ready for the author. Key figures were compared with Do Paço again, and they match     |
| Outline and narrative review   | **Open.** Neither has been approved, so the package stays at `concept`                 |
| Accessibility and performance  | Passes, with the gaps above                                                            |
| Cover, metadata, gallery       | Cover and metadata are ready. There is no social image, because the title is not final |
| Links to other essays          | **None in the text.** The author should choose them                                    |

## Gates on the ticket (KAN-519)

| Gate                          | State                                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------------------- |
| Self-review                   | This page                                                                                      |
| `npm run reports:write`       | **Cannot be run.** The script is no longer in `package.json`. The ticket should drop this line |
| CI green                      | **Open.** CI runs on a pull request, and there is none yet                                     |
| Roadmap and Jira epic in step | The [roadmap](../../roadmap.md) shows the held draft. The epic stays open                      |
| Confluence proposal updated   | **Open.** It should record outcomes, and those depend on the author's decisions                |
| Build log entry               | **Open.** It comes after CI is green                                                           |

## What the author has to decide

1. ~~The date of the occupation.~~ **Decided by Vlad Simion, 24 December 2026:** occupied in May 1878, annexed on 12 May 1913. Do Paço's 1877 is in a note. Balla (1999) is now read, by AI, and supports both dates ([update](berlin-1878-omission.md#update-1-january-2027)). It gives no support to 1877.
2. Whether to wait for the satellite frame of 1968 (KAN-513), or release without it.
3. The outline, the title, the text and the date.
