---
name: fact-check
description: Makes sure every figure, price, date, capability or claim about a company in a piece of content is backed by a checked source before it goes out. Looks first in content-flow/facts.csv (the canonical facts), then on the primary source on the web for facts about other companies, and only asks the person for what it can't find, saving every answer in facts.csv so it is never asked again. Use from any content-flow step that writes or updates content (blog posts, updates, landings, help articles), or when asked to "check these facts", "verify this figure", "is this price still right" or "add a canonical fact".
---

# Fact check

Content never states a figure, price, date, capability or claim about a company that nobody checked. This skill finds the check, or asks for it once.

**A person approves every fact about your own company before content uses it.** An `own` fact the flow finds by itself (on your site, in your docs, in a post) goes into `facts.csv` as `pending` and becomes usable only when a person says yes in the local flow (this chat or the daily run's session). Approval never happens in a pull request review: a pull request or a publish only ever carries approved own facts. Facts about other companies and studies (`external`) need no person: checked on their primary source, they are used and kept up to date on their own.

Flow diagram: `fact-check.png` (source: `fact-check.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`.

| Setting                             | Default                  | What it is                                                                                     |
| ----------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| `site.facts_file`                   | `content-flow/facts.csv` | The canonical facts                                                                            |
| `site.brand`                        | see config               | Facts about the brand are `own` facts                                                          |
| `advanced.facts.recheck_after_days` | `90`                     | Age after which a fact must be checked again, unless the fact has its own `recheck_after_days` |

## facts.csv

```
fact_id, owner, entity, fact, value, source, verified_on, recheck_after_days, notes, approved, approved_on
```

- `owner`: `own` (about your company: your prices, what your product does, your customers' results) or `external` (other companies: competitor prices, certifications, integrations).
- `source`: a URL or a named document. For `own` facts, who confirmed it ("confirmed by the user in chat") or the internal document.
- `approved`: for `own` facts, `yes` (a person confirmed it), `pending` (found by the flow, waiting for a person) or `no` (the person rejected it: never use it, and don't propose the same value again); `approved_on` is the date of that yes or no. For `external` facts, `auto`: the flow checked it on its primary source, no person needed.
- A fact is **usable** when `approved` is `yes` or `auto` and it is **current**: `verified_on` + `recheck_after_days` is in the future.

## Process

Input: the list of facts a piece of content needs, each as a short question ("Does Zendesk AI let the agent issue refunds?", "What does Acme charge per seat?").

1. **Look in `facts.csv`.** A usable fact (approved and current) answers the question: use its value and source. A `pending` own fact is unresolved until a person approves it (step 4). An expired one goes to step 2 (external) or step 3 (own) to be checked again; a new value of an own fact needs a new approval.

2. **External facts: check the primary source.** The company's own page for that fact: pricing page, trust or security center, documentation, integration directory, official announcement. Read it, take the value as written, and add or update the row (`verified_on` = today, `source` = the URL, `approved` = `auto`, `approved_on` empty). It is usable right away. Don't use third-party blogs or review sites as the source of a figure. If the primary source doesn't say it clearly, treat it as not found.

3. **Own facts, and anything still not found: ask.** An own fact the flow reads on your own site, docs or posts (a customer's result on a success story, what a feature does) is saved with `approved` = `pending` and goes to step 4. For the rest, collect every open question for this piece of content into one short list and ask the person once, saying where each answer will be used. Save each answer as a row (`owner` = `own` for facts about your company, `source` = "confirmed by the user in chat" and the date, `approved` = `yes`, `approved_on` = today: the person gave it, so it is approved). An answer like "we don't share that" is saved too, as `value` = `not public`, so content leaves it out without asking again.

4. **Ask for approval of own facts, locally.** Show every `pending` own fact this piece needs in one list: entity, fact, value and the source link. The person answers yes, no or a correction for each. Yes: `approved` = `yes`, `approved_on` = today. No: `approved` = `no`. A correction: save the corrected value as approved. Then look in `topics.csv` for notes that say `left out (fact <fact_id>)` for each fact just approved, and list those pieces in the same reply: the topic, its live URL and what was left out. Only list them: the person decides whether any is worth an update, and nothing is queued on its own. When nobody is in the session (the scheduled run), don't wait: the facts stay `pending` and go in the run's summary under what waits for the person.

5. **Report back to the step that called it**, for each question: the value and its source, or `unresolved` (not found, pending approval, or rejected).

## When a checked fact contradicts what is published

Only a usable fact can correct a page: an own fact a person approved (or just gave), or an external fact checked on its primary source. If it contradicts what a live page says, the page is wrong. Search the site's content for the old statement (the published blog posts in the store: the CMS, or `blog.markdown_folder`; and the live landing pages, read from the site) and queue every page that states it: an existing topic for that page gets `priority` = `urgent`, `reason` = `outdated`, the correction in its `proposal` and `fact <fact_id>` in its `notes`; a page with no topic gets a new row with `source` = `fact_check`, `status` = `needs_update`, `priority` = `urgent`, `type` = `modify_existing`, `reason` = `outdated`, `fact <fact_id>` in its `notes` and the routing of step 2. The `fact <fact_id>` note ties every page of one correction together. Blog posts get the update through `blog-post-update`; landing pages aren't edited by this version of the flow, so their topics wait in the queue for a person, with the correction ready in `proposal`. Say in the chat which pages were queued. A pending own fact never queues anything.

## What the calling step does with unresolved facts

- **With a person in the loop**: the topic waits. Set its `status` to `waiting_input`, write the open questions in its `notes`, and leave it; the scheduler moves on to the next topic. When the person answers, the answers go to `facts.csv` and the step continues from where it stopped.
- **In autopilot** (no one to ask): leave out the parts that depend on the unresolved facts (a table row or column, a sentence) and continue. If the piece can't stand without them (a page built on an own fact that waits for approval), it waits: `waiting_input` with the facts to approve in its `notes`. Never publish or upload anything with an own fact that isn't approved, and never an empty cell. Write what was left out in the topic's `notes` as `<date> left out (fact <fact_id>): <what>`, one per fact, so it can be found when the fact is approved.

## In the chat

The facts used with their source, what was checked on the web this time, the own facts waiting for approval, and the questions still open.
