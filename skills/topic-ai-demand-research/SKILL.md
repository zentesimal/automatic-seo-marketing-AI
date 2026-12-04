---
name: topic-ai-demand-research
description: Given a blog topic, measure which keywords people actually search in AI engines and Google (one call to the SEO data connector, Manifold, when seo.source is manifold; otherwise a brief marked "demand not measured") and turn them into writing guidelines (the vocabulary to use and avoid, the primary and secondary keywords, the article's frame, format and sections, plus a title, H2s and FAQ), always within the product context set in content-flow/config.json. Use this whenever the user gives a topic they want to write about, or asks for keywords, prompts, search intent, AI search volume, SEO/GEO guidelines, "what terminology should we use", "how do people search for X" or how to frame a blog article, even if they don't say "keywords". Run it before writing any article.
compatibility: Measuring uses the Manifold MCP connector (seo_get_keyword_metrics). Without it, the brief is built from the site, the guidelines and the topic, and says demand was not measured.
---

# Topic AI-demand research → article guidelines

Input: a blog topic. Output: guidelines for writing the article in the words people search with, so it ranks in Google and gets cited by AI engines. One Manifold call, about 14 credits, or none when the topic was already measured when it entered the queue (a request or a content map cell): every topic is measured once.

Part of the content flow, usually run from the seo-blog skill or the daily run: it writes the brief for the article that step 2 (`topic-filter-and-rank`) put first in the blog queue. It can also run alone on any topic.

**Without an SEO data connector** (`seo.source` is `gsc_csv` or `none`, or Manifold isn't connected): skip steps 0 to 3. Build the brief from what is really there: the topic and its `example_queries` (when a Search Console export gave them, those are real searches: use them as the vocabulary), the site's own pages on the subject, `blog.guidelines_file`, the context file and the ICP problems. Output the same parts, with these changes: no data table and no numbers; the primary keyword is the phrase the reader would most plausibly type, labelled "chosen without measurement"; the brief opens with the line **"Demand not measured: keywords chosen from the topic and the site, not from search data."**, and the same line goes into the topic's `notes`. Never invent a volume, trend or KD. With `seo.source` `manifold` but the connector missing, say so once and do the same.

Not in scope: competitors, brands or sources cited by AI engines, post-publication tracking.

## Settings and product context

All settings live in `content-flow/config.json` (project root), the flow's control center. Each setting is `{ "value": ..., "description": ... }`; use `value`; a setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`. Never use a value written in this file instead of the config. Apply the context to every decision:

| Setting                                                                                                     | What it decides here                                                                                                          |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `product.description`                                                                                       | What you sell; where the product fits in the article                                                                          |
| `product.angle`                                                                                             | The idea the article lands on where the product fits naturally                                                                |
| `icps.list`                                                                                                 | Who reads: roles, companies and problems. Variants and framing come from their problems                                       |
| `site.language`, `site.market`                                                                              | Language and location of the measurement; the article is written in `site.language` and the guidelines in the user's language |
| `product.product_terms`                                                                                     | The only product names the article may use                                                                                    |
| `product.terms_to_avoid`                                                                                    | Never in the title, headings or body                                                                                          |
| `product.voice`                                                                                             | How the title, H2s and FAQ sound                                                                                              |
| `seo.source`                                                                                                | `manifold` measures; `gsc_csv` and `none` build the brief without measuring                                                   |
| `budget.article_brief_credits`                                                                              | Maximum credits for the call without asking                                                                                   |
| `advanced.demand_research.variants`                                                                         | How many terms to generate (min, max)                                                                                         |
| `advanced.demand_research.reuse_days`                                                                       | How old a saved measurement may be and still be reused instead of measuring again (default 90)                                |
| `advanced.demand_research.primary_min_ai_volume`, `primary_min_ai_volume_rising`, `secondary_min_ai_volume` | Thresholds in step 3 (defaults 20, 10 and 5)                                                                                  |

If `product.description` or `icps.list` is empty, stop and ask the user to fill them in (`content-flow/SETUP.md`).

**Paid calls.** If `budget.ask_before_paid_calls` in `content-flow/config.json` is `true`, ask before every call that costs money (Manifold credits), saying the estimated cost, and wait for a yes. This applies only in `human_in_the_loop`; with nobody to ask (a scheduled run), the topic waits in `waiting_input` with the question in its notes. In `autopilot` (`automation.mode`) paid calls never ask: they run on their own up to the limits in `budget`, and a call over its limit doesn't run and goes in the daily summary.

## Steps

### 0. Reuse the topic's measurement (free)

Every topic is measured once. Look for its measurement in `content-flow/output/demand/<topic key>.csv` (the topic key is its `topic_id` with every `/` replaced by `--`). Use it, and skip steps 1 and 2, when it exists, its `measured_at` is at most `advanced.demand_research.reuse_days` old, and the topic's angle hasn't changed since (no note after that date that reframes the topic or turns it into an update). Say so in the output ("measured on <date> by <source>, 0 credits today"). Otherwise go on to step 1.

### 1. Generate variants (free)

Write between the two `advanced.demand_research.variants` numbers (default 40 and 60) of short terms (2 to 5 words) for the topic, covering: head terms, the problem, the metric, the solution category, practitioner jargon, short questions, the AI angle, and the outcomes in `product.description` and the ICP `problems`. Keep most terms short; long phrasings split demand and return 0.

### 2. Measure in one call

Call `seo_get_keyword_metrics` once with all variants, `ai_volume: true`, `language` = `site.language`, `location` = `site.market` and `max_credits` = `budget.article_brief_credits`; above it, ask before spending. Do not call any other Manifold tool (`aeo_search_prompts` is noisy and costs 47; `aeo_run_ai_answers` is out of scope).

Save the measurement in `content-flow/output/demand/<topic key>.csv` (the topic key is its `topic_id` with every `/` replaced by `--`), one row per term with the columns `term,ai_volume,ai_trend,volume,kd,intent,measured_at,source` (`source` = `brief`), so the topic is never measured twice.

### 3. Read the data

For each term: AI volume (latest month), AI trend (last 3 months vs the 3 before: ↑ → ↓), Google volume, KD, intent. Then classify:

- **Primary candidates**: informational or commercial intent, and AI volume ≥ `primary_min_ai_volume` (or ≥ `primary_min_ai_volume_rising` and rising) or strong Google volume, and close to the topic.
- **Secondary**: right intent, AI volume from `secondary_min_ai_volume` up to the primary threshold, or useful Google volume.
- **Discarded**: AI volume under `secondary_min_ai_volume` with little Google volume, or navigational intent.
- **Ambiguous**: high volume that likely comes from another meaning (e.g. "activation emails" = account-verification emails). Flag it; don't spend credits to check it.

Never invent a number; a null stays null.

### 4. Translate data into decisions

Apply this mapping to every term:

| Data                       | What it says                           | Decision in the article                                                              |
| -------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------ |
| Primary keyword            | How the reader names the topic         | Title, H1, slug, meta and the first 2 to 3 sentences                                 |
| Secondary keywords         | The sub-questions in the reader's head | One H2 per secondary that is a distinct need                                         |
| Informational intent       | Wants to understand or learn how       | Guide or explanation                                                                 |
| Commercial intent          | Is evaluating solutions                | "How to choose" section or the product close                                         |
| Navigational intent        | Looking for a specific site            | Leave out                                                                            |
| High AI volume, low Google | Asked to AI more than searched         | Answer-first blocks: a 1 to 2 sentence definition opening the section, easy to quote |
| High Google, low AI        | Searched to copy or see examples       | Concrete examples and templates in the article                                       |
| Trend ↑                    | Growing interest                       | Give it weight and place it early                                                    |
| Trend ↓                    | Fading interest                        | Mention it, don't build on it                                                        |
| Discarded terms            | Our words, not the reader's            | Keep out of the title and H2s                                                        |
| Ambiguous term             | Can confuse AI engines                 | Define it explicitly early on                                                        |

Then look across the terms for these patterns:

- **Vocabulary**: which words the reader uses instead of ours.
- **Tension**: two competing approaches that both have demand (e.g. drip vs triggered). That calls for a comparison section, and it's usually where `product.angle` fits.
- **Outcome frame**: if outcome or metric terms (activation, conversion, churn, resolution) beat channel or tool terms, open with the outcome and present the channel as the means.
- **Format**: "examples", "templates" or "checklist" with demand means the article needs real examples, not only theory.
- **Rising**: the term growing fastest gets its own short section.
- **Avoid**: zero-volume phrasings, especially the user's original wording.

See `references/example-onboarding-emails.md` for a full worked example.

## Output

In the user's language; title, H2s and FAQ in English. Only these parts:

1. **Keywords**: primary (one, with one sentence on why) and 4 to 8 secondaries.
2. **Data table**: term · AI volume · trend · Google · KD · intent, for primary and secondary terms; discarded and ambiguous terms in one line each.
3. **Guidelines**: Vocabulary, Tension, Outcome frame, Format, Rising, Avoid. One or two lines each, citing the numbers behind them. Skip a pattern that doesn't apply.
4. **Article skeleton**: title, 4 to 6 H2s, FAQ questions from the remaining secondaries, and where `product.angle` goes. Written in `product.voice`, without `product.terms_to_avoid`.
5. **Credits** spent and remaining (0 when the measurement was reused, with its date, or when demand was not measured).

The output is the brief for writing; hand it to `blog-write` if the user wants the draft.
