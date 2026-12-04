# AI readiness (the Otterly scores)

The Otterly scores of `blog-review`. They predict the grade that OtterlyAI, a third-party AI search visibility tool, would give the article, before it measures the live page. Otterly runs two checks: **Readiness** (13 categories, 0 to 100% each) and the **Structured Data Check** (Structure 30%, Content 35%, static vs. dynamic content 35%). The rubric follows Otterly's categories and formulas; you don't need an Otterly account to use it.

- **Source**: `<posts_folder>/<slug>/article.md`, what the person pastes, or the CMS draft (with `cms.store` `sanity`: the Sanity draft, project and dataset in `cms`; with `markdown`: the post's file in `blog.markdown_folder`).
- **Rendered HTML** (optional): if the post has a `live_url` in `<posts_folder>/<slug>/meta.json`, or the person gives a URL, fetch the HTML (`WebFetch` or `curl`) and count the real tags. With no HTML, score only what the body controls and mark the rest "template, unchecked".
- **Voice**: the file in `blog.guidelines_file` in `content-flow/config.json`. Rewrites follow it.

Never invent a source, a figure or a case to raise a category. When a fix is already in the content standards list, it is the same fix: list it once (see "Where the rubrics overlap" in `SKILL.md`).

## How to score

1. Read the whole article.
2. Score the 13 Readiness categories (0 to 100% each) with the "How to score" column.
3. Score Structured Data with Otterly's exact formulas (below).
4. Report:
   - `Otterly Readiness: N%` (the simple average of the 13; Otterly doesn't publish weights, so it is an estimate) and the category table.
   - `Otterly Structure: N/100`, `Otterly Content: N/100 (usual ceiling 76)` and `Static vs. dynamic: OK / unchecked / problem`.
   - Below, each concrete fix (rewritten sentence, link with anchor, table, quote), most impact first. In the `blog-review` report these go into the single fix list.

## Readiness (13 categories, 0 to 100% each)

| Category                     | What Otterly measures                                                            | How to score                                                                                                                                                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Semantic Repetition          | Ideas repeated or worded almost the same way in several sections.                | List the ideas that appear in more than one section (not counting the opening summary, the closing reminder and the FAQ, which repeat on purpose but in other words). Take off 15% for each idea repeated without adding anything new. |
| Summary Block                | A short, extractable summary with the central message.                           | 100% if there is a block at the start with the central idea in 1 sentence and 3 to 5 concrete points. 50% if it exists but is vague or restates the title. 0% if it doesn't exist.                                                     |
| Section Integrity            | Each section has one purpose, stays on topic and closes the idea.                | For each H2: can its purpose be said in one sentence, and does all the text serve it? Proportion of sections that pass.                                                                                                                |
| Modular Content Enhancements | Self-contained sections that can be reordered and reused in an AI answer.        | For each H2: does it make sense read alone, without "as we saw above", "this", "the above"? Proportion that pass. Propose replacing each cross-reference with the concrete noun.                                                       |
| External Link Suggestions    | Links to authoritative external sources where they help.                         | 100% with 2 or 3 external links that back specific claims. Take off 35% for each missing link. For each gap, propose the claim, the anchor and the kind of source (study, standard, official documentation).                           |
| Illustration Opportunities   | Where a diagram, chart or screenshot would help.                                 | 100% if every process, comparison or key figure already has a table, list or image. Take off 20% for each point that calls for a visual and doesn't have one; propose the visual and its alt.                                          |
| Jargon and Metaphors         | Needless jargon, vague metaphors, abstract language.                             | Count unexplained jargon terms and empty metaphors ("growth engine", "lever", "the glue"). Take off 10% for each one.                                                                                                                  |
| Readability                  | Sentence length and structure, flow, scannability.                               | 100% if the average is 20 words per sentence or fewer and none goes over 35. Take off 10% for each sentence over 35 words and 15% if the average is over 20.                                                                           |
| Paragraph Cohesion           | The sentences of a paragraph build toward one point; it is not a disguised list. | For each paragraph of 2 or more sentences: is there a lead sentence, with the others developing it through connectors? Proportion that pass.                                                                                           |
| Tone and Language Check      | A clear, confident, informative tone; neither promotional nor robotic.           | Take off 10% for each sales sentence outside the CTA (superlatives, "revolutionary", "leading") and for each AI template sentence ("in today's world", "it is important to note").                                                     |
| Clarity and Assertiveness    | Direct claims, with no hedging or filler.                                        | Count hedges and filler: "could", "perhaps", "in a way", "basically", "somehow", "tends to". Take off 5% for each one that doesn't express a real uncertainty.                                                                         |
| Acronyms and Terminology     | Acronyms and terms defined at first use and always used the same way.            | Proportion of acronyms and technical terms defined at their first use. Take off an extra 10% for each term that changes name partway through the text (for example "assistant" / "agent" / "bot" for the same thing).                  |
| Specificity                  | Concrete explanations and actionable detail, not generic sentences.              | Proportion of examples, cases and claims with a KPI, tool, time frame or figure. Same as the matching rule in `content-standards.md`. Fixes are proposed as a concrete case, not as an order to the reader.                            |

Watch the tension between Semantic Repetition and the synonyms rule in `content-standards.md`: rotating synonyms for a verb is fine; repeating the same idea in other words in another section is not.

## Structured Data Check

Otterly's formulas, as is. Three parts: Structure (30%), Content (35%) and the static vs. dynamic content analysis (35%).

### Content analysis, static vs. dynamic (weighs 35%)

Otterly checks whether the content comes in the HTML (static) or is generated by JavaScript in the browser (dynamic), because that changes what an AI can read. This depends on the site's post template, not on the article. Check the live page when there is one: fetch the HTML without running JavaScript (`curl`) and confirm that the first paragraph and the FAQ appear in it. If they do, report `OK`. If they don't, report `problem` and say it is a template problem, not an article problem. With no live page, report `unchecked`.

### Structure (100 points, weighs 30%)

| Points | Element                      | Formula                                                                               | Who controls it                                                                           |
| ------ | ---------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 30     | Heading hierarchy            | A single H1: 15 (several H1s: 5). Has H2: 10. Has H3: 5.                              | H1 = the title (template). The body never has an H1. It needs at least one H2 and one H3. |
| 25     | Semantic HTML                | (tags found among `main, article, section, header, footer, nav, aside` / 7) × 25      | Template. Only checkable with rendered HTML.                                              |
| 20     | Lists and structured content | ul/ol list: 10. Table: 5. Blockquote: 5.                                              | Body: at least one list, one table block and one quote block.                             |
| 15     | Paragraph structure          | Average of 50 to 200 characters per paragraph: 15. Average over 20: 10. Otherwise: 5. | Body. Work out the average characters per paragraph of `article.md`.                      |
| 10     | Navigation                   | Has `<nav>`: 5. Has internal anchor links (`#...`): 5.                                | `<nav>`: template. Anchors: template (table of contents) or body; check them in the HTML. |

### Content (100 points, weighs 35%)

| Points | Element       | Formula                                                                                                                    | Who controls it                                                                                                      |
| ------ | ------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 60     | Rich elements | 12 for each type present: image (`img`), link (`a`), emphasis (`strong/b/em/i`), code (`code/pre`), media (`video/audio`). | Image: the cover counts if the template renders it as `img`. Link and emphasis: body. Code and media: see the notes. |
| 40     | Variety       | (types present / 4) × 40 among: list, quote (`blockquote/q`), table, media (`img/video/audio`).                            | Body + cover.                                                                                                        |

Notes for proposing fixes:

- **Code and video/audio (12 + 12 points)**: this is how Otterly scores, not a fix to propose. If the article has no `code`/`pre` and no `video`/`audio`, those 24 points are lost and that is expected: report it as "doesn't score (no code / no video or audio)", without proposing to add them. A YouTube embed is an `iframe`, not a `video`, so it doesn't count either.
- **Usual Content ceiling**: with no code and no video/audio, the maximum is 76/100 (36 from rich elements + 40 from variety, with the cover as `img`). Compare the score against 76, not 100.
- **Paragraphs**: 200 characters is about 30 to 35 words. If the average is over that, propose where to split paragraphs.
