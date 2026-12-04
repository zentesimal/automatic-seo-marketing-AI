---
name: content-map
description: Step 4 of the content flow. Builds the content map, which shows which themes (clusters) the site covers and at which stage of the buyer's journey, and where the gaps are. It keeps an inventory of every live page in content-flow/pages.csv, assigns every page and every topic in content-flow/topics.csv to one cluster and one stage from content_map in content-flow/config.json, adds Search Console results per page, and writes the map as content-flow/map/<week>.json, with coverage, changes since last week and the weakest cells with a proposal for each. Free; measuring an unexplored cell costs credits and asks first. Runs weekly from the daily run, or by hand. Use when asked for "the content map", "where are we covered", "what are we missing", "coverage by cluster", "content gaps by theme", "recalculate the map", or after adding or renaming a cluster.
---

# Content map

The queue says what comes next; the map says where the site stands. It answers two questions at a glance: which themes and stages already have content that performs, and which have nothing. The rows are the clusters in `content_map.clusters`, the columns the stages in `content_map.stages`.

Flow diagram: `content-map.png` (source: `content-map.mmd`) in this same folder.

## Why the clusters matter

A cluster is a theme with a pillar page that the other pieces of the theme hang from. Defining them is what makes four things possible:

1. **Classify everything**: every page and every topic belongs to one cluster, so coverage can be counted.
2. **Measure coverage per theme and stage**: how much of the demand in each cluster already has content.
3. **Prioritize**: the weakest cells are named every week, with what to do about each.
4. **Link**: every new piece links to its cluster's pillar page and the pillar back to it (`blog-post-publish`).

## Settings

All settings live in `content-flow/config.json`. Each setting is `{ "value": ..., "description": ... }`; use `value`.

| Setting                                               | What it is                                                                    |
| ----------------------------------------------------- | ----------------------------------------------------------------------------- |
| `content_map.clusters`                                | The rows: id, name, pillar URL, and what belongs in each                      |
| `content_map.stages`                                  | The columns: understand, do, choose, use                                      |
| `content_map.strong_position`, `content_map.top_gaps` | When a covered cell counts as performing; how many weak cells to name         |
| `site.domain`, `site.language`, `site.locales`        | The live site and the language the map counts (other locales are skipped)     |
| `advanced.site_paths`                                 | The blog and help prefixes, to tell page kinds apart                          |
| `budget`                                              | Measuring an unexplored cell is paid: asks first when `ask_before_paid_calls` |

## Files

- `content-flow/pages.csv`: one row per live page in the site's main language. Columns `url,title,kind,cluster,stage,assigned_by,clicks,impressions,position,first_seen,last_seen,indexed,index_state,index_checked,bing,status,notes`. `kind` is `blog`, `landing`, `help` or `other`; `assigned_by` is `auto` or `person` (a person's assignment, from the dashboard or the chat, is never changed by this skill); `status` is `live` or `removed`.
- `content-flow/topics.csv`: gets two columns, `cluster` and `stage`, filled for every topic.
- `content-flow/map/<YYYY>-W<ww>.json` and `content-flow/map/latest.json`: the map (format below).

## Process

1. **Clusters.** Read `content_map.clusters` and `content_map.stages`. A page or topic whose cluster no longer exists is assigned again.
2. **Inventory.** Read the live sitemap of `site.domain`. Keep the pages in `site.language` (skip the other locales of `site.locales` and legal pages such as privacy, cookies and terms). Add new URLs to `pages.csv` with `first_seen` today; mark URLs that left the sitemap as `removed`; refresh `last_seen` and `title` (from Sanity for blog and help pages, from the page's `<title>` otherwise). Free.
3. **Assign.** Every page and every topic without a cluster and stage gets them, from the cluster descriptions and the stage descriptions: the cluster is what the piece is about, the stage what the reader wants from it (understand, do, choose, use). A comparison or pricing page is `choose`; a help article is `use`; a post that teaches a method is `do`. When a piece fits two clusters, pick the one its pillar should link to. Never change a row with `assigned_by` `person`.
4. **Links.** Run `node content-flow/scripts/crawl-links.mjs` (free): it fetches every live page, keeps the links inside the content (menus and links that most pages share are dropped) into `content-flow/links.csv`, and checks each pillar URL (live, redirected or missing) into `content-flow/map/pillars.json`. The map then knows, for each page, how many pages link to it (none: an **orphan**), whether it links to its pillar and whether the pillar links to it. A pillar URL that redirects to a live page counts as live.
5. **Indexing.** For each live page not checked in the last 7 days, `console_inspect_url` (free; Google allows 2,000 a day per property, so check new and unindexed pages first, then the oldest checks): set `indexed` (`yes` or `no`), `index_state` (Google's sentence, for example "Discovered - currently not indexed") and `index_checked` (today) in `pages.csv`. A page that isn't indexed can't rank or be cited by AI answers built on Google; the usual fixes are links from indexed pages with traffic and a manual indexing request in Search Console, which the API doesn't offer.
   **Bing** has no URL inspection, so it gets two indirect signals, both free: `console_get_search_analytics` with `engine` `bing` and dimension page (a page with Bing impressions is indexed there: `bing` = `visible`) and `console_get_crawl_issues` (a URL Bing failed to crawl: `bing` = `crawl_error: <issue>`). Otherwise leave `bing` empty: no data, which is common in the first weeks after connecting Bing.
6. **Results.** Search Console (`console_get_search_analytics`, dimension page, the last 90 days, free): clicks, impressions and average position per page, written to `pages.csv`.
7. **Cells, changes and gaps: run `node content-flow/scripts/build-map.mjs`.** It applies the rules below deterministically and writes the map files; then edit only the proposals of `unexplored` cells (in English, like the rest of the map, which feeds the dashboard) in `top_gaps` (both files) with the two or three searches to measure.

   **Cells.** For each cluster and stage, collect its live pages and its topics (not `discarded`, not `published`: those are pages already), and give it one state:

   | State        | When                                                                                                 |
   | ------------ | ---------------------------------------------------------------------------------------------------- |
   | `strong`     | At least one page with clicks, or with an average position at or above `content_map.strong_position` |
   | `weak`       | Pages exist but none performs                                                                        |
   | `queued`     | No page yet, but topics in `pending`, `in_progress`, `waiting_input` or `review`                     |
   | `unexplored` | No page, no topic, and the cell was never measured                                                   |
   | `no_demand`  | No page, no topic, and the cell was measured with no meaningful searches                             |

   The cell's **demand** is the impressions of its pages plus the demand of its open topics (`impressions` or `search_volume`). **Coverage** is the share of cells (all but `no_demand`) that have at least one page; next to it, how many perform and the demand still waiting in the queue. Check whether each pillar URL is live.

   **Changes and gaps.** Compare with the previous map: cells that changed state, coverage up or down. Then name the `content_map.top_gaps` weakest cells, giving `unexplored` and `queued` cells of a cluster with a missing pillar the most weight, then the highest demand among `weak` and `queued`. Each gets one proposal in plain words:
   - `queued`: the next topic of the cell in the queue, and whether it is far down the order.
   - `weak`: the page to strengthen, as an update for `blog-post-update` (a blog post) or a landing topic that waits for a person (a landing page; this version doesn't edit landings) (queue it as `needs_update` only if `topic-sync` and the gaps don't already have it).
   - `unexplored`: the topic a reader at that stage would search for, measured once: the variant set of `topic-ai-demand-research` (step 1) in one `seo_get_keyword_metrics` call, saved in `content-flow/output/demand/<topic key>.csv` (the topic key is its `topic_id` with every `/` replaced by `--`) with `source` = `content-map`. That one measurement serves the whole way: `human-topic-request` and the article brief reuse it and don't call again. That is paid: with `budget.ask_before_paid_calls` in `human_in_the_loop`, it is a question for the person, never a call on its own; in `autopilot` it runs within `budget`. With their yes (or in autopilot), the results go through `human-topic-request` into the queue, or mark the cell `no_demand`.
   - A missing pillar page: propose it as a landing (`landing_new`) for the cluster; it waits in the queue for a person.

   The map never reorders the queue: it says where the gaps are, and the person or the queue's own rules decide.

8. **Write.** `pages.csv` and the new columns in `topics.csv` (keep their line endings) before running the script; the script writes `content-flow/map/<YYYY>-W<ww>.json` and `latest.json`, with `missing_pillars` listing the clusters whose pillar page isn't live.

## Map format

```json
{
  "week": "2026-W48",
  "generated_at": "2026-11-26T12:00:00+01:00",
  "clusters": [
    { "id": "support", "name": "Support", "pillar_url": "/support", "pillar_live": true }
  ],
  "stages": [{ "id": "understand", "name": "Entender" }],
  "cells": [
    {
      "cluster": "support",
      "stage": "understand",
      "state": "strong",
      "demand": 2100,
      "pages": [
        { "url": "", "title": "", "kind": "blog", "clicks": 0, "impressions": 0, "position": 0 }
      ],
      "topics": [{ "topic_id": "", "topic": "", "status": "pending", "demand": 0 }]
    }
  ],
  "coverage": {
    "cells": 0,
    "cells_with_pages": 0,
    "cells_strong": 0,
    "percent": 0,
    "demand_open": 0
  },
  "changes": [{ "cluster": "", "stage": "", "from": "queued", "to": "strong" }],
  "top_gaps": [{ "cluster": "", "stage": "", "state": "unexplored", "why": "", "proposal": "" }]
}
```

## Two views

Blog Desk shows the same map two ways in its Map tab: **Coverage** (the matrix: what to write) and **Clusters and links** (radial: each pillar with its pages, the links between them, orphans and pillars that don't link to their cluster).

## In the chat

Coverage and its change since last week, orphan pages and pillar link gaps, the cells that changed, the weakest cells with their proposals, missing pillar pages, and any question about measuring unexplored cells (with the estimated credits).
