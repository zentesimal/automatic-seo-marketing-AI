# GEO checklist (100 points)

The GEO score of `blog-review`. It scores the fields a post needs to be found and cited (title, slug, excerpt, SEO fields, alts, quick summary, FAQ, author, dates, internal links) before it gets published. The substance of the body is scored in `content-standards.md`.

- **Source**: `<posts_folder>/<slug>/fields.json` and `article.md`; for an update, also the live post (with `cms.store` `sanity`: the Sanity draft, project and dataset in `cms`; with `markdown`: the post's file in `blog.markdown_folder`), read with read-only queries.
- **Field names** are those of the default post schema. When `cms.field_map` maps a field to another name (a Sanity field, or a Markdown front matter key), read that one.
- **Fields your store doesn't have.** A field that `cms.field_map` maps to nothing (with either store) is not scored; with the Markdown store and no map, every field counts. A skipped field is not scored: its points come out of the maximum and the score is rescaled to 100 (for example, no `quickSummary` field: the rest is scored out of 90 and shown as a percentage). Name the skipped fields once in the report, so a site without a FAQ field can still reach `review.min_score`. A field that exists but is empty still loses its points.

## How to score

Score every row. The point value is what the post loses if the field is missing or weak, not a suggestion.

For each row that loses points, propose the patch with the actual value: not "improve the excerpt" but the replacement text. In the `blog-review` report these go into the single fix list.

The checklist runs twice:

- **Full mode**, on the text before images: the two image rows are "pending images" and the score is `N/85, images pending`.
- **Final mode**, after the images: every row is scored (`N/100`). Also confirm that the cover and the OG image are the same asset and that every body image has alt text.

Report the result as `GEO score: N/100` (or `N/85, images pending` before the image step).

## Checklist

| Points | Check                                                                                                                                                                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 10     | Unique title (not a generic LLM listicle); slug matches the title, lowercase, hyphenated.                                                                                                                                                        |
| 10     | `excerpt` and `seoDescription` ≤ 160 characters, specific, not keyword-stuffed.                                                                                                                                                                  |
| 10     | `seoTitle` present, or `title` already works as a good `<title>` tag.                                                                                                                                                                            |
| 10     | `coverImage.alt` set; `ogImage` is the same asset as the cover, with its own alt. Not scored before the image step (images come after text approval): mark it "pending images".                                                                  |
| 5      | Every body image has alt text. Not scored before the image step: mark it "pending images".                                                                                                                                                       |
| 10     | `author` set with a name (plus `url`/`sameAs` when available); `publishedAt` set.                                                                                                                                                                |
| 10     | `quickSummary` present (empty is only acceptable on legacy posts that predate the field): a list of 2 to 5 plain-text lines, each a concrete claim, not a restatement of the excerpt.                                                            |
| 10     | At least one `faq[]` item when the post actually answers questions (this is what enables the FAQPage JSON-LD).                                                                                                                                   |
| 10     | First-party claims, metrics, or named customer or product details, not generic advice that could belong to any company. The same standard applies inside `quickSummary`: a real stat there is worth full marks, a restated generic point is not. |
| 10     | Internal links to the pages in `blog.internal_links` (features, use cases); not a thin stub (under 400 words).                                                                                                                                   |
| 5      | Cadence reads human: specific nouns, short sentences, none of "in today's fast-paced world" and its cousins.                                                                                                                                     |

## Duplicate summaries

While reading the post, flag (but don't fix on your own) any body section that duplicates `quickSummary`, for example a "Quick summary" H2 with its own bullets. Two summaries on the same page confuse readers and AI engines; ask the person before removing either one.

## JSON-LD

Structured data belongs in the site's post template, not in the CMS. If the site's post template emits `Article` schema (and `FAQPage` whenever `faq[]` is not empty), never add JSON-LD fields to the post by hand; check the live page when there is one. If the live page has no such schema, report it as a template problem, not a gap to fill in the document.
