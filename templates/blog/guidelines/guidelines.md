# Acme Desk blog: article guidelines

> Template: replace Acme Desk's details with yours. Setup drafts this file from your site.

Who we write for: **store owners, heads of customer support and operations managers** at small online stores, with 2 to 20 people answering customers. They already run email, chat and a store platform. This is not a generic "AI for support" blog.

Product context, use cases and positioning: the file in `blog.context_file`. Read it before planning a post. The full loop (plan, write, fields, review, images, upload) lives in `blog/CLAUDE.md`.

Plan and write with `blog-write`, which uses `content-flow/first-party.csv` for the company's own evidence. Build the fields pack with `blog-draft` (saved locally) and review with `blog-review`. The post goes to the CMS once, at the end, with `blog-draft` in upload mode. Images: `blog-image`. Plan and status: `content-flow/topics.csv` is the single source of truth, and `topic-sync` keeps it in step with the CMS. `<posts_folder>/<slug>/meta.json` is the record of each post. Look at a draft and its images with `blog-local-preview`.

## Voice

- Conversational and plain. Write the way you would say it to a peer. Little technical language; nobody wants it.
- Short sentences. Sound like a teammate, not a listicle. Don't over-explain.
- Specific nouns: shared inbox, order lookup, saved replies, first reply time. Not "solutions" or "leverage AI".
- **Product terms only where the post is about the product.** In general sections (the market, a support problem, a strategy), use plain words. When a section explains how Acme Desk works, its terms are fine; introduce each one briefly on first use. Never use the words in `product.terms_to_avoid` (for Acme Desk: "ticketing system", "omnichannel").
- Lead with business value (faster replies, fewer repeat questions, a small team that copes with peak season), not with how the product works inside.
- Product truth: Acme Desk answers order questions from the order data and hands everything else to a person. Not "a chatbot that resolves X% of tickets".
- Each use case has its own moment of value and its own time to value. Don't treat order questions, returns, peak season and team coverage as interchangeable.
- Speak from results, never from need. No "we want to prove...", "we hope to help...", "we need teams to trust...". The company already solves a known problem.
- Metrics only with a customer in `product.citable_customers` and approved data, or "across selected stores" with volume and period. Don't invent numbers or imply analysis that was not done.

**Avoid:** "in today's fast-paced world", "unlock the power of AI", "game-changer", keyword stuffing, thin posts under about 400 words.

## Writing rules

- **Answer first.** The first 40 to 60 words of the body (aim for about 50) answer the title question. No narrative hook or warm-up before it.
- **Main idea first in every section.** It goes in the first or second sentence of the H2 or H3, never at the end.
- **H2s are the reader's question.** Phrase every H2 as the question the reader would ask, except the brand section (how Acme Desk does it).
- **Summary at the top, FAQ at the end**, both written so an AI can lift them as they are. Every post has both.
- **No dashes as punctuation.** No em dashes or en dashes in the text; use a comma, colon, full stop or brackets. Hyphens only inside compound words (long-tail, time-to-value).
- **Vary the "not X, it's Y" shape.** Use it at most once per post. Otherwise use a direct comparison ("X stays the same, Y changes"), a plain statement without the negation, or an image that does not need the mould.
- **Show cases, don't give orders.** Avoid telling the reader what to do ("review your reply times weekly"). Describe a concrete situation, what happened and the result, so readers picture their own. Concrete detail (a KPI, tool, timeframe or number) lives inside the case.
- **Impact lines.** Paragraphs, and every so often a short line on its own: an undeniable truth or a strong sentence. Someone who reads only those lines on a first scroll should want to read the rest. Spread at least three across the post.
- **Reference articles.** Before writing, read 1 or 2 published posts in the same cluster (`live_url` in `<posts_folder>/<slug>/meta.json`) and reuse the shape that works. Also read every reference URL in the topic's `notes`.

## Data and sources

- **First-party before external statistics.** Every figure names its source: the dataset, the period and the volume (invented example: "Acme Desk data, 4,812 conversations from 12 stores, 1 to 30 September 2026").
- **Don't mix datasets.** Never combine figures from different channels, features or datasets without saying which is which (an email reply time is not comparable with a chat reply time).
- **Check the numbers before delivering.** Tables add up. Figures match across the quick summary, body and FAQ, written the same way each time (77%, not "three in four"). Every percentage matches its source data.
- **Anonymous cases need volume and period.** Without them, soften the claim or cut it. No "most", "almost always" or "mainly" without a percentage next to it.
- **No company targets or forecasts** ("our goal is 95%"). Speak from the current result.
- **2 to 3 external links** to neutral sources (not vendors), each backing one claim. Only URLs you have opened; never invent one.
- **Quotes are literal and complete**, with an ellipsis where cut. At most one quote per source.
- **Name the source type.** The first time a source is named, add 2 to 4 words on what it is (industry report, academic study, framework).
- Never invent figures, customers, cases or sources. Missing first-party material is asked for or marked, as `blog-write` describes.

## What a post must do

1. **One job.** Answer one question a store owner or support lead would type into ChatGPT (for example: how to cut where-is-my-order emails, how to cover support during a holiday sale).
2. **First-party.** At least one concrete claim: a named product feature, customer or operating detail, not recycled internet advice.
3. **Internal links.** Point to live pages from `blog.internal_links` (features, pricing, success stories) where they help. No link farm.
4. **CTA.** One clear next step. For Acme Desk: Start a free trial, linking to https://acmedesk.example/pricing. Use a body **CTA** block; don't paste sales HTML.
5. **Minimum elements.** At least one real table, one quote or callout, one body image with alt, and one list.

## Structure

The body goes to the CMS as rich text: `blog-draft` turns `article.md` into body blocks at upload. Suggested shape:

1. Summary: the core message in one sentence plus 3 to 5 concrete points.
2. Direct answer to the title question in the first 40 to 60 words. The pain comes right after, not before.
3. How it works in practice, told through cases.
4. What the team still owns and what the product handles.
5. A quote or customer line (**Quote** block), a note or warning (**Callout** block) and a comparison table (**Table** block).
6. Short recap of the summary points in new words.
7. Brand section at the end: how Acme Desk does it, with the CTA.
8. **FAQ**: 5 real questions with self-contained answers. FAQ figures match the body. Don't paste schema markup.

Headings: H2 and H3 only. Every image needs **alt**. One cover image (1.91:1) is used as both cover and OG, each with its own alt. Every post has 1 or 2 explanatory body images (diagrams, not scenes), made with `blog-image` after the text is approved; files live in `<posts_folder>/<slug>/images/`. How to write those alts, and which topics to use: [Alts and topics](#alts-and-topics). Grids always become **Table** blocks; never paste HTML.

## Write for OtterlyAI (AI search readiness)

OtterlyAI, an AI search visibility tool, scores pages on AI readiness and structured data. The AI search readiness score in `blog-review` follows its categories. Draft so it passes.

**Body elements (structured data score):**

- Never put an H1 in the body (the title is the H1). Use at least one H2 **and** one H3.
- At least one bulleted or numbered list, one **Table** and one **Quote** block.
- At least one link and some **bold** on key terms (not whole sentences).
- Paragraphs average 50 to 200 characters: one to three short sentences each.
- Code and video or audio also earn points. Posts without them lose those points by design; don't add them just to score.

**Writing (readiness score):**

- Summary block at the top: the core message in one sentence plus 3 to 5 concrete points.
- Each H2 has one purpose and reads on its own. No "as we saw above" or a bare "this": name the thing.
- Say each idea once. The closing recap and FAQ restate in new words; sections don't.
- 2 to 3 external links to authoritative sources backing specific claims.
- A table, list or image wherever there is a process, a comparison or a key number.
- Define every acronym and technical term on first use, then keep the same name (don't switch between shared inbox, help desk and ticket queue).
- Direct statements. No hedges ("might", "somewhat", "basically") unless the doubt is real. No vague metaphors ("growth engine", "the glue").
- Sentences average 20 words or fewer; none over 35.
- Informative tone. Sales language only in the CTA.
- Every example or case names a KPI, tool, timeframe or number (see "Show cases, don't give orders").

## Title, slug, excerpt, quick summary

| Field                   | Rule                                                                                                                                             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Title                   | Unique; not "10 ways to...". Readable as a `<title>`.                                                                                            |
| Slug                    | Generated from the title; lowercase with hyphens. If it already went live, add a **Redirect**.                                                   |
| Excerpt                 | About 160 characters at most; specific; used as meta description unless the SEO description is set.                                             |
| Quick summary           | At most 5 strings, one concrete claim each, with a number; not a rewording of the title or a copy of the excerpt. Optional only on older posts. |
| SEO title / description | Optional override; same quality bar as the excerpt.                                                                                              |
| Author                  | An existing author document in the CMS, referenced. Name and LinkedIn when you can. Never create one.                                            |
| Published at            | The date readers see. Publishing is what makes the post live.                                                                                    |
| Language                | The one in `blog.language`.                                                                                                                      |

## Alts and topics

**Cover alt** (required):

- Describe the picture, not a keyword dump.
- One sentence; what a screen reader needs.
- If the cover is a diagram, name the axes or parts (for example: order status, who answers).

**OG alt** (the OG is the same image as the cover):

- Same scene as the cover, but lead with the article idea (title-shaped).
- Still one sentence.

Example pair (diagram cover, not a copy-paste for every post):

- Cover: Diagram of where-is-my-order emails at a small store, split into shipped, delayed and lost orders, each answered from the order record.
- OG: How to answer where-is-my-order emails fast: three order states, each answered from the order data before a person steps in.

Print both alts in the draft reply so a person can check them.

**Topics:**

- Prefer 3 topics; 5 at most. No tag farm.
- Match existing topic documents in the CMS first (title and slug).
- If none fit, **propose** title and slug in the reply; don't create topic documents unless asked.

Reuse these cluster topics when they fit:

| Title               | Slug                  |
| ------------------- | --------------------- |
| Shared inbox        | `shared-inbox`        |
| Order questions     | `order-questions`     |
| Small support teams | `small-support-teams` |
| Automation          | `automation`          |

Add one post-specific topic when needed (for example, a post on holiday staffing gets `peak-season`).

## Before Publish

- [ ] Title and slug match; the excerpt is a real snippet.
- [ ] Quick summary is 2 to 5 bullets at the top of the article, not a copy of the excerpt (optional on older posts).
- [ ] Author and published date set.
- [ ] Cover set as both cover and OG, each with alt. 1 or 2 body images with alt.
- [ ] Topics attached, or proposed in the draft reply if none exist yet.
- [ ] At least 400 words, one unique angle, at least one internal link.
- [ ] Summary at the top and FAQ (5 questions and answers) at the end.
- [ ] Tables add up; figures match across the quick summary, body and FAQ, written the same way; every figure has source, period and volume.
- [ ] No company targets or forecasts; no "most" or "mainly" without a percentage.
- [ ] Product terms only in sections about the product; nothing from `product.terms_to_avoid`. No dashes as punctuation.
- [ ] Body has H2 and H3, a list, a Table, a Quote, links and bold.
- [ ] Final `blog-review` run after the images: content, AI search readiness and GEO scores reported; status `ready to publish`.
- [ ] No JSON-LD or schema pasted into the CMS.
- [ ] **Don't publish** unless a person asks, or `automation.mode` is `autopilot`.
