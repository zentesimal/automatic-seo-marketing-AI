---
name: human-topic-request
description: Source 1c of the content flow. A person gives a topic they want researched and written; this checks it against the ICPs and the product in content-flow/config.json, and when it doesn't fit asks whether to extend the config, go ahead anyway or cancel. Then it asks if the topic is a priority or waits its turn, finds whether a page already covers it, measures its search demand once when an SEO data connector is set up (the measurement the article brief reuses later; otherwise it is marked not measured), saves it in content-flow/topics.csv, the topic queue. Use when someone says "I want an article about X", "add this topic", "write about X", "research this topic", "put X in the queue" or gives a topic idea for the blog or the site.
---

# Human topic request

The third source of topics, next to Search Console (1a) and competitors (1b). Those two find topics from data; this one takes a topic a person asks for. It goes through the same ICP and product check, so the queue stays coherent, but the person decides what to do when it doesn't fit and whether it jumps the queue.

Flow diagram: `human-topic-request.png` (source: `human-topic-request.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root), the flow's control center. Each setting is `{ "value": ..., "description": ... }`; use `value`; a setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`. Never use a value written in this file instead of the config.

| Setting                                                                                 | Default                   | What it is                                          |
| --------------------------------------------------------------------------------------- | ------------------------- | --------------------------------------------------- |
| `site.domain`, `site.language`, `site.market`, `site.output_dir`                        | see config                | Same as the other sources                           |
| `site.topics_file`                                                                      | `content-flow/topics.csv` | The topic queue, the source of truth                |
| `product.description`, `product.competitors`, `product.voice`, `product.terms_to_avoid` | see config                | Fit check, working title                            |
| `icps.list`                                                                             | none: stop and ask        | Fit check                                           |
| `seo.source`                                                                            | `none`                    | Measures demand only with `manifold`                |
| `budget.human_request_credits`                                                          | `25`                      | Maximum Manifold credits per request without asking |
| `advanced.site_paths.landing_templates`                                                 | inferred from the sitemap | Landing slugs                                       |

**Paid calls.** If `budget.ask_before_paid_calls` in `content-flow/config.json` is `true`, ask before every call that costs money (Manifold credits), saying the estimated cost, and wait for a yes. This applies only in `human_in_the_loop`; with nobody to ask (a scheduled run), the topic waits in `waiting_input` with the question in its notes. In `autopilot` (`automation.mode`) paid calls never ask: they run on their own up to the limits in `budget`, and a call over its limit doesn't run and goes in the daily summary.

## External tools

- **Manifold** (paid, only with `seo.source` `manifold`): `seo_get_keyword_metrics` with `ai_volume: true`, once per request, about 11 to 14 credits (11 is the minimum for any call with AI volume), and none when the topic comes already measured (from `content-map`). Pass `language` = `site.language`, `location` = `site.market` and `max_credits` = `budget.human_request_credits`.
- **The site itself**: the sitemap, read directly (no cost), as in step 1a.

## Process

1. **Take the request.** The topic in the person's words, plus anything else they give: notes, links, data, the angle they want. Own data they give (figures, cases, quotes) also goes to `site.first_party_file`, with `approved` as they say, so autopilot can use it; images they give for the post (a screenshot, a sketch) are kept and their paths noted in `notes`, for `blog-image`. Don't ask for more up front; if the topic is too vague to check ("something about AI"), ask one question to narrow it.

2. **Does it fit the ICP and the product?** The same check as `topic-filter-and-rank`: which ICP would search it (`roles`, `companies`, `problems`) and does the product have something to say (`product.description`).
   - **It fits**: set `icp` and `icp_reason`, `fit_decision` = `fits`, and go on.
   - **It doesn't fit**: tell the person in one or two sentences why (which ICP is closest and what's missing), then ask them to choose, with these three options:
     1. **Add it to the config and go ahead.** Propose the exact change: a new problem in an ICP's `problems`, a new role, or a line in `product.description`. Show it, apply it to `content-flow/config.json` only after they confirm, then set `icp` to that ICP and `fit_decision` = `config_extended`. Topics like this one will fit on their own from now on.
     2. **Go ahead without changing the config.** `icp` = the closest ICP or `none`, `fit_decision` = `override`.
     3. **Cancel.** Stop here; nothing is saved or spent.

   **Nobody to ask** (the daily run takes a request left in the panel, or `automation.mode` is `autopilot`): don't ask. A person asked for this topic, so take option 2 (`fit_decision` = `override`, `icp` = the closest ICP or `none`) and add to its notes why it doesn't fit, so the summary can mention it. Never change the config on your own.

3. **Priority or queue?** When the request already says it (the `priority` column of a panel request, or the person's words), use that and don't ask. Otherwise ask the person, or, with nobody to ask, use `queue`:
   - **Priority** (`priority` = `urgent`): it goes to the front of the whole queue, ahead of the Search Console and competitor lists.
   - **Queue** (`priority` = `queue`): it waits its turn in the requests list, in the order requests arrive.

4. **Is there a page on it already?** Read the published inventory from the sitemap as step 1a does and look for a page on the topic (slug and title). Set `type`:
   - a page exists → `strengthen_existing`, with `existing_page`;
   - comparison or alternative intent with no page ("X vs Y", "X alternative", a name in `product.competitors`) → `landing`;
   - otherwise → `new_post`.

   Say which one you chose; if the person asked for a specific kind of work ("a landing", "update the pricing post"), use theirs.

5. **Measure the demand, once.** Every topic is measured once, and the article brief (`topic-ai-demand-research`) reuses this measurement later instead of paying for it again.
   - **Already measured?** If `content-flow/output/demand/<topic key>.csv` (the topic key is its `topic_id` with every `/` replaced by `--`) exists and is at most `advanced.demand_research.reuse_days` old (`content-map` leaves one when it proposes an unexplored cell), use it: no call.
   - **No SEO data connector** (`seo.source` isn't `manifold`, or Manifold isn't connected): don't measure. Set `primary_term` to the phrase the reader would most plausibly type (from the person's words and the ICP problems), leave the volume columns empty (never 0, never a guess), and add "demand not measured" to `notes`. With `gsc_csv`, if the newest export has queries on this subject, copy up to 5 into `example_queries` and their impressions into `impressions`: those are real. Then go to step 6.
   - **Otherwise, one call.** Write the same variant set the brief would (`topic-ai-demand-research`, step 1: between the two `advanced.demand_research.variants` numbers of short terms, 2 to 5 words, from the person's words, the ICP problems and the product's outcomes) and measure them in one `seo_get_keyword_metrics` call. Save the result in that file, one row per term with the columns `term,ai_volume,ai_trend,volume,kd,intent,measured_at,source` (`source` = `human_request`).

   From the measurement, keep for each term Google `volume`, `kd`, `intent`, `ai_volume` (latest month) and `ai_trend`. Then:
   - `primary_term`: among the terms that match the topic's intent, the one with the highest `ai_volume + volume`, leaving out bare brand names. A bigger term with another intent (a software category when the topic is a how-to, a navigational search for a tool) goes in `secondary_terms` with a note, not as the primary;
   - `secondary_terms`: up to 4 more with demand.
   - If every term comes back 0 or null, say so: the topic has no measurable search demand, and it goes ahead only because a person asked for it.

   Here the measurement only names the topic and sizes it. The vocabulary, H2s and FAQ come from `topic-ai-demand-research` when the article is written, from this same measurement.

6. **Save it in the topic queue.** Add one row to `site.topics_file` (`topics.csv`, the single source of truth) with the columns defined in `topic-filter-and-rank`: `topic_id` (the page path for an update, else a short kebab-case name), `source` = `human_request`, `status` = `pending` (or `needs_update` for work on an existing page), `priority`, `destination` (same routing as step 2), `fit_decision`, `icp`, the keyword columns, `proposal`, `notes` (what the person gave, and the request date) today's date in `first_seen`, `last_seen` and `status_changed_at`, and `cluster` and `stage` from `content_map` (see `content-map`). Then renumber `source_rank` among pending `human_request` topics: urgent first, then by request date. If the topic is already in `topics.csv`, don't add a second row: set its `priority`, add `human_request` to its `source` and its notes.

## Fields this source fills

- `fit_decision`: `fits` | `config_extended` | `override`
- `priority`: `urgent` | `queue`
- `proposal`: a working title for `new_post`, a slug for `landing`, or the change for `strengthen_existing`, in `product.voice` and without `product.terms_to_avoid`.

Cancelled requests are never saved. The status moves on its own after this: the work step sets `in_progress`, and `topic-sync` sets `review`, `published` and `needs_update`.

## In the chat

One short block: the topic, the ICP decision (and the config change if there was one), priority, type and destination, primary term with its AI and Google volume (or "demand not measured"), the rank it got in the queue, and credits spent.
