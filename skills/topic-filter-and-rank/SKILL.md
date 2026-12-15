---
name: topic-filter-and-rank
description: Step 2 of the content flow. Takes the topic candidates from the data sources (Search Console gaps and competitor keyword gaps), keeps only the ones that fit the ICPs and the product in content-flow/config.json, and merges them into content-flow/topics.csv, the single source of truth: new topics are added, known ones get fresh data, and each source is ranked on its own (Search Console by impressions and room to grow, competitors by search volume; topics a person requested keep their own order). Never resets a topic's status. Free: no paid calls. Usually run from the daily run. Use when asked to "filter the gaps", "prioritize topics", "update the topic queue", "what should we write next" or after search-console-gap-analysis or competitor-keyword-gap has produced a CSV.
---

# Topic filter and rank

Input: the CSVs that the data sources left in `<output_dir>`, and `topics.csv`. Output: `topics.csv` updated in place. It does not write articles, change pages or set work statuses: the work steps and `topic-sync` do that.

**`topics.csv` is the single source of truth** of what will come out, what has come out and what needs an update. This step only adds topics and refreshes their data; it never moves a topic's status after it is created. Run `topic-sync` first so statuses are current.

**Each source keeps its own ranking.** Search Console impressions and competitor search volume are on different scales, so they are never mixed. Topics a person requested (source `human_request`, added by `human-topic-request`) keep their own order: urgent first, then by request date.

**The kind of work comes from the topic.** The source already set its `type` (new post, landing, strengthen or modify an existing page). This step filters, ranks and sets the queue (`destination`).

Flow diagram: `topic-filter-and-rank.png` (source: `topic-filter-and-rank.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root), the flow's control center. Each setting is `{ "value": ..., "description": ... }`; use `value`. Don't ask anything up front, and never use a value written in this file instead of the config. If a value is missing or empty, use the default below and say so in the summary.

| Setting                                                          | Default                   | What it is                                                                                         |
| ---------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `site.domain`, `site.output_dir`                                 | see config                | Same as step 1                                                                                     |
| `site.topics_file`                                               | `content-flow/topics.csv` | The topic queue, the source of truth                                                               |
| `product.description`, `product.competitors`                     | empty                     | Help decide fit: a topic about a competitor your ICP evaluates fits (use each competitor's `name`) |
| `icps.list`                                                      | none: stop and ask        | Each ICP: `id`, `name`, `roles`, `companies`, `problems`, `weight`                                 |
| `advanced.site_paths.blog_path`, `advanced.site_paths.help_path` | `/blog/`, `/help/`        | URL prefixes used to route updates                                                                 |
| `advanced.search_console_gaps.period_days`                       | `90`                      | Turns impressions into a monthly figure                                                            |
| `advanced.search_console_gaps.top_positions`                     | `3`                       | At or above it, a page has little room to grow                                                     |
| `advanced.prioritization.top_position_upside`                    | `0.2`                     | Score multiplier for those topics                                                                  |
| `advanced.prioritization.far_position`                           | `30`                      | Beyond it, a page is far from the first page                                                       |
| `advanced.prioritization.far_position_upside`                    | `0.3`                     | Score multiplier for updates of those pages                                                        |

If `icps.list` is empty, stop: the filter can't run without at least one ICP. Ask the user for it and point them to `content-flow/SETUP.md`.

## Process

1. **Load.** `topics.csv`, the newest `gaps-<domain>-*.csv` (source `search_console`) and the newest `competitors-<domain>-*.csv` (source `competitors`) in `output_dir`. Any data file can be missing; work with what exists and say so. With no SEO data at all (`seo.source` `none`, or no file from either source), there is nothing to merge: say so in one line (topics then come from `human-topic-request` and the content map) and stop without touching `topics.csv`.

2. **Match each candidate to a topic.** The `topic_id` is the page path for updates (`blog/<slug>`, `vs/<name>`, from `existing_page` or `current_page`) and a short kebab-case name of the topic for new content. A candidate matches a topic with the same `topic_id`, or one that clearly covers the same intent (same page, or the same subject in other words). If a candidate is in both data files, use the Search Console one and add the competitor columns to it.

3. **Fits the ICP and the product?** Only for candidates that match no topic. Decide which ICP it serves, using the ICP `roles`, `companies` and `problems`, `product.description` and the example queries:
   - `icp` = the `id` of the best fitting ICP, with `icp_reason` in one short sentence.
   - `icp` = `none` when no ICP would search it or the product has nothing to say about it: add it with `status` = `discarded` and the reason, so it is never proposed again.
   - When in doubt, keep it: the score will rank it low.

4. **Merge into `topics.csv`.**
   - **New topic**: add a row with `status` = `pending` for new content (`new_post`, `landing`) or `needs_update` for work on an existing page (`strengthen_existing`, `modify_existing`); `first_seen`, `last_seen` and `status_changed_at` = today. Fill `cluster` and `stage` from the descriptions in `content_map` (what it is about; what the reader wants: understand, do, choose, use).
   - **Known topic**: refresh its data (`impressions`, `avg_position`, `search_volume`, `kd`, `example_queries`, `competitor_urls`, `proposal`, `reason`) and set `last_seen` = today. **Never change its `status`**, and keep its `source` (add the new one with `+` if it differs).
   - **`discarded` topics**: only `last_seen` changes.
   - Topics that don't show up in this run stay as they are.

5. **Score inside each source**, for topics with `status` `pending` or `needs_update`. Never compare scores across sources.
   - **`search_console`**: `monthly_impressions` = `impressions` × 30 / `period_days`; `upside` = `top_position_upside` when the topic is an update and `avg_position` is within `top_positions`, `far_position_upside` when the topic is an update and `avg_position` is beyond `far_position` (the page is far from the first page, so the flow spends its updates on pages close to it), otherwise 1; `score` = `monthly_impressions` × the ICP's `weight` × `upside`, rounded to one decimal.
   - **`competitors`**: `score` = `search_volume` × the ICP's `weight`, rounded.
   - **`human_request`**: no score.

6. **Route.** Set `destination` from the topic's `type`:
   - `new_post` → `blog_new`
   - `landing` → `landing_new`
   - `strengthen_existing` / `modify_existing` → by the path of the page: starts with `blog_path` → `blog_update`; starts with `help_path` → `help_update`; anything else → `landing_update`.

7. **Rank inside each source.** Among topics with `status` `pending` or `needs_update`, number `source_rank` from 1 within each source: requests by `priority` (`urgent` first) and request date, `fact_check` topics in the order they were found, the others by `score`. Clear `source_rank` on topics in any other status.

## topics.csv

The columns are defined once, here, in this order; every other step keeps them:

```
topic_id, status, status_changed_at, source, source_rank, priority, destination, type, reason, topic, icp, icp_reason, fit_decision, page_url, slug, sanity_draft_id, pr_branch, primary_term, secondary_terms, impressions, avg_position, upside, search_volume, kd, score, example_queries, competitor_urls, proposal, notes, first_seen, last_seen, published_at, cluster, stage
```

- `cluster` and `stage`: where the topic sits on the content map, from `content_map.clusters` and `content_map.stages` (see `content-map`).

- `status`: `pending` | `in_progress` | `waiting_input` | `review` | `published` | `needs_update` | `discarded`. `waiting_input` means the work stopped on facts only a person can give (see `fact-check`); the open questions are in `notes`.
- `source`: `human_request` | `search_console` | `competitors` | `blog_plan` (posts imported from the old blog plan), combined with `+`
- `destination`: `blog_new` | `blog_update` | `landing_new` | `landing_update` | `help_update`

## In the chat

- what this run added, refreshed and discarded;
- the top 5 of each source among `pending` and `needs_update`, in tables;
- how many topics per destination and per status;
- how many topics each ICP got, flagging an ICP with few or none.
