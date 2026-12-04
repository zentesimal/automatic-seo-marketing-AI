---
name: blog-write
description: Step 2 of the blog loop. Plans and writes a blog post with visible effort (first-party data, real examples, editorial curation, how each conclusion is reached, a clear stance) from a topic in content-flow/topics.csv, the article brief, the product context and content-flow/first-party.csv, the library of the company's own evidence. With a person in the loop it asks for the first-party data it lacks (at most 5 questions, all at once) and saves the answers so they're never asked again; in autopilot it uses only what's already there. Writes <posts_folder>/<slug>/article.md. Usually run from the seo-blog skill or the daily run. Use when asked to "write the article", "write a post about X", "plan this post", "make this less generic", or at the writing step of the blog flow.
---

# Blog write

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

A post has effort when the page itself shows value that exists nowhere else: own data, real examples, judgment in what is chosen and in what order, the path to each conclusion, and a clear stance. A reader, a search engine and an AI engine can all see it. This skill plans the post with that in mind, gets the material it lacks, and writes it.

Flow diagram: `blog-write.png` (source: `blog-write.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`.

| Setting                                                                                           | What it is                                                      |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `blog.guidelines_file`                                                                            | Voice, structure and writing rules (answer first, summary, FAQ) |
| `blog.context_file`                                                                               | Product context: use cases, positioning, cases                  |
| `blog.language`, `blog.posts_folder`, `blog.internal_links`                                       | Language, where the post goes, pages to link                    |
| `site.first_party_file`                                                                           | The company's own evidence (`first-party.csv`)                  |
| `site.facts_file`                                                                                 | Canonical facts, through `fact-check`                           |
| `product.voice`, `product.angle`, `product.product_terms`, `product.terms_to_avoid`               | How it sounds and which words to use                            |
| `product.citable_customers`                                                                       | The only customers that may be named, with data they approved   |
| `automation.autonomy` (or the older `automation.mode`), `automation.checkpoints.first_party_data` | Whether it may ask the person                                   |

## Inputs

- **The topic** (its row in `topics.csv`): `topic` and `proposal` say what to cover and the starting title; `primary_term`, `secondary_terms` and `example_queries` are the words people search; `notes` holds material and reference articles given with the request (open every URL: use them for research and, when neutral and authoritative, as external links).
- **The brief** from `topic-ai-demand-research`. Run it first when the topic has none. Without an SEO data connector the brief says "Demand not measured": write with its keywords as given, never state or imply search volumes, and keep that line in `writing-notes.md`.
- **Overlapping posts** found by `topic-overlap-check`: link to them, don't repeat them.

## Process

### 1. The question and the reader

- One sentence with the main question, as an ICP reader (`icps`) would type it into Google or an AI assistant.
- What that reader already knows, and what decision they want to make after reading.
- The short answer, 40 to 60 words. If it doesn't come out clear, the angle is too broad: narrow it first.

### 2. Inventory of first-party material

Everything that belongs to the company and appears in no other article of the sector:

- the topic's `notes` and anything the person gives in the chat,
- the rows of `site.first_party_file` that fit the topic (only those with `approved` = `yes`),
- the product context in `blog.context_file`.

Classify each piece: **figure**, **observation** (a pattern seen in real accounts), **example** (a concrete case), **method** (how something is done or measured), **opinion** (the company's stance).

### 3. Gaps

The minimum to write the post:

- at least 1 own figure or observation that supports the central idea,
- at least 1 concrete example (a customer in `product.citable_customers` with approved data, or a real anonymized account),
- a clear stance on the main question.

**With a person** (run by hand, or `human_in_the_loop` with checkpoint `first_party_data` on): if something is missing, don't write yet. Ask at most 5 concrete questions, all at once, each naming the section it would improve and why. For example: "Do you have a figure for how many accounts got no proactive contact before the automation was on? It would turn section 2 from a claim into a case." Save every answer in `site.first_party_file` (with `approved` as the person says), so it's never asked again. If the person says to write anyway, leave visible markers where the material goes: `[OWN DATA: what is needed]`, `[EXAMPLE: what kind of case]`, `[OBSERVATION: what to confirm]`.

**Without a person** (autopilot, or the checkpoint off): ask nothing and leave no markers. Write with the material there is; where a section would need what's missing, give it a method, a nuance or a curated choice instead, or cut it. Note in `writing-notes.md` what first-party data would have made the post stronger; it goes to the daily summary.

Never fill a gap with an invented figure, customer, result or source.

### 4. The angle

One sentence with the post's stance: what the company thinks (`product.angle`) that any article of the sector wouldn't say. Compare it with the dominant view. If they match completely, find the nuance: when it doesn't apply, what is usually forgotten, what is measured wrong.

### 5. The skeleton

For each section: the main idea (in its first or second sentence), the effort element that supports it (own figure, example, method, nuance or opinion) and the format if it adds something (table, timeline, before and after, checklist). Every section has an effort element; one with only general knowledge is merged, cut, or gets material. What solves the reader's problem goes in the first third; context comes after.

With a person, show the skeleton first (question, short answer, angle, sections with their effort element, open gaps) unless they ask for the full post directly.

### 6. Write

Follow `blog.guidelines_file`, `product.voice` and these principles:

- **First-hand before generic statistics.** With an own figure and an external one, open with the own one and use the external as backing.
- **Show the path.** After each important conclusion, one sentence on how it is known: what was seen, in what kind of account, for how long.
- **A case instead of advice.** What happened in a concrete situation and with what result, so readers picture theirs.
- **Nuance and edge cases.** At least one "this changes when…" per post.
- **No filler.** Each paragraph adds a fact, an example or an argument. One that only rephrases is cut.
- **Curation, not a dump.** If a list would have 10 generic points, keep the 3 the company would defend and say why those.
- **A stance.** Decision sections close with a clear recommendation; if it depends, say on what and how to decide.
- **Words.** Only `product.product_terms` for the product, never `product.terms_to_avoid`. Name only `product.citable_customers`, only with approved data. Speak from results, never as a company that needs customers or validation.
- **Facts.** Every figure, price, date or claim about a company goes through `fact-check`.
- **Links.** The pages in `blog.internal_links` where they fit, and the overlapping posts.

Write in `blog.language`, to `<posts_folder>/<slug>/article.md`.

### 7. Self-check

Before handing over: is there something here that can't be found elsewhere? Does each main conclusion show where it comes from? Is the most useful part in the first third? Does the reader end knowing what the company thinks? Are any markers left?

Then write `<posts_folder>/<slug>/writing-notes.md`: **How to strengthen it**, at most 5 suggestions by impact (where an own figure would replace an external one, what example or visual proof would add evidence, which section is closest to filler, which stance can be firmer, who on the team to ask), and the list of open markers. With a person, show it in the chat too.

## Examples

**Generic claim → own observation.** Generic: "Many SaaS companies can't serve all their customers, and churn grows." With effort: "At <citable customer>, accounts with no assigned CSM were [OWN DATA: % of the base]. None got proactive contact: the first sign of trouble was the cancellation ticket."

**Advice → case.** Generic: "Review adoption metrics every week." With effort: "An account that drops off in its first onboarding week and is reviewed at month end has gone three weeks without the key feature when someone notices. By then it's no longer activation, it's recovery."

**Dumped list → curated choice.** Generic: "10 best practices for AI in Customer Success." With effort: "Of everything usually recommended, three things make the difference in the accounts we see, and one very popular one barely moves anything. Here's why."
