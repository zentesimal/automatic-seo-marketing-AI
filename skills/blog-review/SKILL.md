---
name: blog-review
description: One review pass for a blog post that gives the three scores at once (content standards, OtterlyAI readiness and structured data, GEO/SEO fields) and a single list of fixes with no duplicates, ordered by the points each fix recovers. Two modes: full (the text before images) and final (after images, checking only what changed since the full review plus the image and publish fields). The three rubrics live in this skill's references folder (content standards, AI readiness, GEO checklist). Use when asked to "review the post", "score this draft", "is it ready to publish", "run the checks", or at the review steps of the blog flow and blog updates.
---

# Blog review

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

The three rubrics measure partly the same things (the summary, the FAQ, sources, repetition, tone, acronyms, visual elements, concrete detail). Run one after another they would read the post three times and report the same problem two or three times. This skill reads the post once, applies the three rubrics, and returns one report.

The rubrics are in `references/` in this folder:

- **Content**: the table in `references/content-standards.md` (100 points).
- **Otterly**: the 13 readiness categories and the structure and content formulas in `references/ai-readiness.md`.
- **GEO**: the checklist in `references/geo-checklist.md` (100 points, 85 before images).

Flow diagram: `blog-review.png` (source: `blog-review.mmd`) in this same folder.

## Settings

From `content-flow/config.json`: `review` and `advanced.review` (when to stop, see Iterating), `blog.guidelines_file` (the voice every proposed fix must follow), `blog.posts_folder`, `blog.internal_links`, `cms` (`cms.store` says where posts live: Sanity, or Markdown files in `blog.markdown_folder`; and the live post of an update), `product.voice` and `product.terms_to_avoid`. Facts in proposed fixes go through `fact-check`.

## Where the rubrics overlap

When the same problem fails in more than one rubric, it is **one fix**, listed once, with the points it recovers in each score.

| Shared check                       | Content                                | Otterly                               | GEO                |
| ---------------------------------- | -------------------------------------- | ------------------------------------- | ------------------ |
| Summary block at the top           | Summary + reminder                     | Summary Block                         | `quickSummary`     |
| FAQ                                | FAQ quality                            | (structure)                           | `faq[]` present    |
| Sources and first-party proof      | Sourced figures, external links        | External Link Suggestions             | First-party claims |
| Concrete detail                    | Cases with a KPI, tool, time or figure | Specificity                           | First-party claims |
| One idea per paragraph and section | One function per block                 | Section Integrity, Paragraph Cohesion |                    |
| Repetition                         | Terms repeated over 3 times            | Semantic Repetition                   |                    |
| Tone and register                  | Same register, no sales                | Tone and Language                     | Human cadence      |
| Acronyms and jargon                | Acronyms explained                     | Acronyms, Jargon                      |                    |
| Visual elements                    | One every 600 to 800 words             | Illustration Opportunities, variety   |                    |

Checks that only one rubric has (answer in the first 40 to 60 words, question H2s, readability, title, slug, meta fields, alts, author, internal links) are scored as their rubric says.

## Modes

### Full: before images

Input: `<posts_folder>/<slug>/article.md` and `<posts_folder>/<slug>/fields.json` (every field the published post will have besides the body: see the field check below). For an update, also the live post (the Sanity document, or its Markdown file). The review works on local files and never writes to the CMS or to `blog.markdown_folder`: the post goes there once, at the end.

1. Read everything once.
2. Score the three rubrics and run the **field check** below. GEO rows about images are "pending images" (`N/85`); Otterly rows that depend on the page template are "template, unchecked" unless there is a live URL.
3. Build **one fix list**: merge the failures that are the same problem (table above), then order them by the total points they recover across the three scores. Each fix has the exact replacement text (a rewritten sentence, a table, a definition, an H2 as a question, a link with its anchor, the missing source), written in the guidelines' voice. A fix that needs a fact goes through `fact-check`; never invent a source, a figure or a case.
4. Iterate as in "Iterating" below.
5. Save the report as `<posts_folder>/<slug>/review.md` and a copy of the reviewed text as `<posts_folder>/<slug>/article.reviewed.md`.

### Field check

Every field that goes out with the post (to Sanity, or into the Markdown front matter) is reviewed here, not only the body: nothing is uploaded that hasn't passed this list. With Sanity, rules from the `cms.blog_document_type` schema are **blocking** (Studio would reject or flag the post); the rest are **improvement** fixes that count in the scores as their rubric says.

**Fields the store doesn't have** (the ones `cms.field_map` maps to nothing, with either store; with the Markdown store and no map, every field counts) are not scored: their points come out of each rubric's maximum and the score is rescaled to 100, as `references/geo-checklist.md` says. The report names them once. Without this, a site with no FAQ or summary field could never reach `review.min_score`.

| Field                            | Blocking                                                                   | Improvement                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `title`                          | Missing                                                                    | Unique, not a generic listicle, answers the topic's `primary_term`                                          |
| `slug`                           | Missing, not lowercase with hyphens, or already used by another post       | Matches the title                                                                                           |
| `language`                       | Not `blog.language`                                                        |                                                                                                             |
| `excerpt`                        | Missing or over 300 characters                                             | ≤160 characters, specific, not a copy of `seoDescription`                                                   |
| `seoTitle`, `seoDescription`     |                                                                            | `seoTitle` ≤60 characters or the title already works as `<title>`; `seoDescription` filled, ≤160 characters |
| `quickSummary`                   | Not a list, more than 5 lines, or only 1 line                              | 3 to 5 lines, each a concrete claim with its source, not the excerpt again; figures match the body          |
| `faq`                            | An item without question or answer                                         | 3 to 6 items, self-contained, no sales language, figures match the body                                     |
| `topics`                         | A reference that doesn't exist in the CMS                                  | 2 to 3 topics that fit                                                                                      |
| `relatedArticles`                | More than 5, repeated, the post itself, another language, or not published | 5 posts that a reader of this one would open next                                                           |
| `author`                         | Missing, or not an existing author                                         |                                                                                                             |
| `publishedAt`, `updatedAt`       | `publishedAt` missing; `updatedAt` earlier than `publishedAt`              | `updatedAt` empty on a new post                                                                             |
| `coverAlt`, `ogAlt` (final mode) | Cover alt missing                                                          | One sentence that describes the picture; OG alt title-shaped                                                |

Check the references (`topics`, `relatedArticles`, `author`) and the slug against the store: read-only Sanity queries, or the files in `blog.markdown_folder`. List field fixes in the same fix list as the rest, with the exact new value.

**A slug that changes on a post that was ever live** (an update, or a fix that renames the slug of a published post) is a blocking fix until a redirect is planned, so the old URL never returns a 404. Write `redirect: <old path> → <new path>` (with `advanced.site_paths.blog_path`) in `fields.json`. The upload step of `blog-draft` acts on it: with the Sanity store it creates a `redirect` document from the old path to the new one; with the Markdown store it can't redirect on its own, so the old and new paths go in the summary and the topic's notes for the person to add to the site's redirects.

### Final: after images, before publishing

Input: `article.md`, `fields.json`, `meta.json` and `images/`, and the last `review.md` and `article.reviewed.md`. All local: the post isn't in the CMS or `blog.markdown_folder` yet.

1. **Only what changed**: compare `article.md` with `article.reviewed.md`. Re-score only the rules that the changed sections touch; carry the other scores over from `review.md`.
2. **Publish checks**, always: the field check again on any field that changed since the full review, cover and OG are the same file (`cover_file` = `og_file` in `meta.json`) with their alts in `fields.json`, every body image in `article.md` exists in `images/` and has alt text, the GEO image rows (now `N/100`), no `[OWN DATA]`, `[EXAMPLE]` or `[OBSERVATION]` markers are left, and every figure has its source.
3. Iterate as in "Iterating" below, and update `review.md` with the final scores.

## Report

```
Content N/100 · Otterly readiness N% · Otterly structure N/100 · Otterly content N/100 (usual ceiling 76) · GEO N/100 (or N/85, images pending)

Fixes, most points first:
1. <where> · recovers +4 content, +10% Otterly summary, +5 GEO
   Before: …
   After: …
2. …

Pending or unchecked: …
Not scored (the store has no such field, points removed and scores rescaled to 100): …
```

## Iterating

The review fixes the post itself and checks again, without asking the person each round. Settings: `review.min_score`, `review.max_rounds` and `advanced.review.min_gain_per_round` in `content-flow/config.json`.

**Two kinds of fix:**

- **Blocking**, always applied, whatever the scores: a figure or claim without a source (through `fact-check`; if it can't be sourced, the sentence goes), a `[OWN DATA]`, `[EXAMPLE]` or `[OBSERVATION]` marker left, a term from `product.terms_to_avoid`, and in final mode a missing alt or a cover that isn't the OG image. A post with a blocking failure is never ready to publish.
- **Improvement**: everything else in the fix list, applied in order, most points first.

**One round** = apply the fixes, then re-check only the rules the changed sections touch (as in final mode) and carry the other scores over. The first full pass counts as round 1.

**Stop** at the first of these:

1. All three scores (content, Otterly readiness, GEO as a percentage of its current maximum) are at or above `review.min_score` and nothing blocks.
2. `review.max_rounds` rounds are done.
3. A round recovered fewer than `advanced.review.min_gain_per_round` points across the three scores.

**Fixes the review can't make alone** (first-party data, a fact only the person knows) are not round work: they wait for the person, all in one list (see the blog loop, step 2).

**When it stops:**

- **Ready** (rule 1): the post moves on. Improvements left unapplied go to the topic's `notes` in `topics.csv` in one line ("2026-11-26 review: left 2 fixes, +3 content: …"), for a future update.
- **Below the minimum or still blocked** (rules 2 or 3 without rule 1): tell the person, with the scores, the minimum and what is left. With a person in the loop, it goes in the text approval, where they decide. In autopilot the post is not published: the topic goes to `waiting_input` with the scores and the fixes left in `notes`, the daily summary says so, and the run moves to the next topic.

In both modes, show the person the fixes applied in each round (before and after) together with the final scores, so they can undo any of them at the text approval.

**Updates** (`blog-post-update`): only fixes caused by the changes are rounds; failures that were already there stay under "other findings". `review.min_score` does not apply there: the update is ready when nothing blocks and no score is lower than on the live post.

## Used by

- The blog loop (`blog/CLAUDE.md`): full mode after the SEO pack, final mode after the images and before the upload.
- `blog-post-update`: full mode on the live post and on the post with the changes, to show the scores before and after; only fixes caused by the changes are added.
