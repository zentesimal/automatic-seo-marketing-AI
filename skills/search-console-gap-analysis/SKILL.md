---
name: search-console-gap-analysis
description: Uses Search Console data (through the Manifold connector, or a Search Console CSV export, both free) to find queries a domain already ranks for without content that answers them, checks them against what's published in the sitemap, and classifies each gap as a new post, a landing page, an existing page to strengthen, or an existing page to modify (quick wins and outdated content). Usually run from the daily run or the seo-blog skill. Use when asked for "Search Console gaps", "queries without content", "what content are we missing", "quick wins" or "what should we update".
---

# Search Console gap analysis

Finds the queries the site already shows up for in Google but has no content that answers them well, plus the pages that already rank but need a small change or are out of date. Checks what's published and returns each gap classified as one of four types.

Flow diagram: `search-console-gap-analysis.png` (source: `search-console-gap-analysis.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root), the flow's control center. This skill reads the `site`, `seo` and `product` sections and `advanced.site_paths` and `advanced.search_console_gaps`. Each setting is `{ "value": ..., "description": ... }`; use `value`, and read the description when a setting's meaning isn't obvious. Don't ask anything up front, and never use a value written in this file instead of the config. If a value is missing from the project's config, use the default in the plugin's `templates/content-flow/config.example.json`; if that is empty too, use the default below (or infer it) and say in the summary which values you used and which ones you inferred.

| Setting                                                  | Default                               | What it is                                                                                  |
| -------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------- |
| `seo.source`                                             | `none`                                | `manifold`, `gsc_csv` or `none` (see Where the data comes from)                             |
| `seo.gsc_export_folder`                                  | `content-flow/gsc-export`             | With `gsc_csv`: the folder holding the export                                               |
| `site.domain`                                            | the only connected site               | Only needed when several sites are connected in Manifold; with `gsc_csv`, for the sitemap   |
| `site.brand`, `site.brand_variants`                      | inferred from the domain and the data | Branded queries to leave out                                                                |
| `site.ignore_terms`                                      | empty                                 | Unrelated names that look like the brand or a product name                                  |
| `site.language`                                          | `en`                                  | Main language; other language paths are skipped                                             |
| `advanced.site_paths.landing_templates`                  | inferred from the sitemap paths       | Landing URL patterns such as `/vs/` or `/for/`                                              |
| `site.output_dir`                                        | `content-flow/output`                 | Where the CSV is saved                                                                      |
| `product.competitors`                                    | empty                                 | `{ name, domain }` per competitor; a query naming one is a comparison or alternative search |
| `product.terms_to_avoid`                                 | empty                                 | Never used in a proposed title or heading                                                   |
| `advanced.search_console_gaps.period_days`               | `90`                                  | Days to look back, ending 3 days before today                                               |
| `advanced.search_console_gaps.min_impressions`           | `5`                                   | Minimum impressions for a query group                                                       |
| `advanced.search_console_gaps.top_positions`             | `3`                                   | At or above it, a healthy dedicated page is not a gap                                       |
| `advanced.search_console_gaps.quick_win_positions`       | `[4, 15]`                             | Position range for quick wins                                                               |
| `advanced.search_console_gaps.quick_win_min_impressions` | `50`                                  | Minimum impressions for a quick win                                                         |
| `advanced.search_console_gaps.ctr_min_clicks`            | `20`                                  | Below this many non-branded clicks, the CTR rule is skipped                                 |
| `advanced.search_console_gaps.expected_ctr`              | 28/15/11/7/3/1 % by position          | Benchmark for the CTR rule                                                                  |
| `advanced.search_console_gaps.strengthen_below_position` | `15`                                  | Below it, an existing page needs strengthening                                              |
| `advanced.search_console_gaps.stale_after_days`          | `180`                                 | Older `<lastmod>` makes a page an outdated candidate                                        |
| `advanced.search_console_gaps.freshness_terms`           | pricing, price, cost, new, latest     | Query words (plus any year) that trigger the outdated check                                 |

When a value was inferred, suggest filling it in `config.json` so the next run is deterministic. Settings under `advanced` are optional tuning: the user rarely needs to touch them. Setup steps for the user are in `content-flow/SETUP.md`.

## Where the data comes from (`seo.source`)

- **`manifold`**: the steps below as written.
- **`gsc_csv`**: a Search Console Performance export, no connector. Read the newest `Queries.csv` and `Pages.csv` in `seo.gsc_export_folder` (column names vary with the interface language: map "Top queries"/"Query", "Top pages"/"Page", "Clicks", "Impressions", "CTR", "Position"). If the folder is empty, stop and tell the person how to export: Search Console → Performance → Search results → last 3 months → Export → Download CSV, unzip it into that folder. Then:
  - Step 1 is skipped: the site is `site.domain` (ask once if empty).
  - Step 2: the export has no query × page pairs, so each query group gets its ranking page by matching it to the closest page of `Pages.csv` and the inventory (same words in the URL or title). Write `current_page` as that URL followed by ` (inferred)`, and say in the summary that pages were matched by hand, not reported by Google. Period: whatever the export covers (say which).
  - Step 3: read the sitemap at `https://<site.domain>/sitemap.xml` (or the one `robots.txt` names).
  - Steps 4 and 5 as written. `console_inspect_url` isn't available: write "check indexing in Search Console (URL Inspection)" in `proposal` instead.
- **`none`**: there is no Search Console data. Say so in one line ("no Search Console data: set `seo.source` to `gsc_csv` or `manifold` to get gaps"), write no CSV, and stop. Topics then come from people (`human-topic-request`) and the content map.

## External tools

- **Manifold** (free, only with `seo.source` `manifold`): `console_list_properties`, `console_get_search_analytics`, `console_get_sitemaps` and, when needed, `console_inspect_url`. All `console_*` tools are free, limited to 60 calls per minute. Don't use `seo_*` tools, which cost credits, unless the user asks.
- **The site itself**: the sitemap file and, for `modify_existing` candidates, the page HTML, read directly (no cost).

## Process

1. **Pick the site.** Call `console_list_properties`. If there's only one site, use it. If there are several and the user hasn't given a `domain`, ask which one and list the sites. If the same domain has both an `sc-domain:` property and a URL property, use the `sc-domain:` one. If there are none, stop and tell the user to connect their Search Console in Manifold.

2. **Queries + ranking page.** Call `console_get_search_analytics` with `dimensions: ["query","page"]` and `limit: 1000`, and page through with `cursor` until done. The response is large: save it to a file and process it with Python, without reading it whole. Normalize URLs (no `#`, no `www.`, no trailing slash).

3. **Published inventory.** Call `console_get_sitemaps` to get the sitemap URL. Download the **complete** file (if it's a sitemap index, also download each child sitemap) and extract every `<loc>` with its `<lastmod>` when present. Check that the text reaches the closing `</urlset>`:
   - Use a direct download (curl, Python, or `fetch` from a browser). Web readers that summarize the page tend to cut the file short.
   - If you can't get the complete file, say so in the summary and mark the gaps you couldn't check as "not verified against inventory". Don't classify blind.
   - Keep only the URLs in `site.language` (drop `/es/`, `/pl/`, etc., unless that is the configured language).

4. **Clean and group.**
   - Remove branded queries: use `site.brand` and `site.brand_variants`; if empty, infer the brand from the domain (its main word, plus any obvious variants and misspellings that show up in the data).
   - Also remove search operators (`site:`), queries containing any `site.ignore_terms`, and queries that land on a page only because of an unrelated name match (for example, "othertool integrations").
   - Keep a list of **doubtful matches**: names you dropped as unrelated, and names you kept that could be a misspelling of the brand or of a product name (for example "acmi desk" for a brand "Acme Desk"). Don't build a `landing` or `new_post` on a doubtful name without writing "verify first: competitor or brand misspelling?" in `proposal`.
   - **Set synthetic prompts aside.** AI visibility trackers send made-up personas to search engines, and their prompts show up as queries. They describe the asker instead of asking: "I am a 35-44 year old chief customer officer", "my main pain points are…", the company size, a budget, a list of requirements. Nobody clicks them, so they inflate impressions and make a page look stronger than it is. Leave them out of every group, count and example query, and keep them in a separate list: how many queries, how many impressions, and the pages they land on.
   - Other long, natural questions **stay**: they usually come from AI engines.
   - Group by intent. For each group, get: impressions, clicks, impression-weighted average position, the top-ranking page, and 3 to 5 example queries.
   - Drop groups below `min_impressions`.

5. **Cross-check and classify.** For each group, look in the inventory for an existing page on that topic (by slug and title). Then:
   - **`strengthen_existing`**: a page on the topic exists, but:
     - it isn't the one ranking for those queries,
     - or it ranks below `strengthen_below_position`,
     - or the group is a sub-angle it doesn't cover,
     - or it isn't indexed.

     If you suspect it isn't indexed (it's in the sitemap but never appears in Search Console), confirm with `console_inspect_url` and note it in `proposal`. Propose the concrete action: get it indexed, add an H2, add a section, or improve the title.

   - **`modify_existing`**: the right page already ranks for the group (`current_page` is the dedicated page on the topic), so it only needs a change. Set `reason`:
     - **`quick_win`**: average position inside `quick_win_positions` and at least `quick_win_min_impressions` impressions, or a CTR below half of `expected_ctr` for its position. Use the CTR rule only when the site's non-branded clicks in the period reach `ctr_min_clicks`; below that, almost every top-10 page would fail it, so use the position rule alone and say so in the summary. A page within `top_positions` with many impressions and no clicks then gets a note to check whether the impressions come from AI answers, not a title rewrite. Propose the exact new title, meta description, H1 or first paragraph, written so it answers the example queries in their own words, in `product.voice`, and without `product.terms_to_avoid`.
     - **`outdated`**: any position, `top_positions` included. The queries ask for something the page states wrong or no longer covers: a year ("2026", "latest"), a price, a version, a feature or a tool name. Candidates are, first, pages whose queries carry a year or any of `freshness_terms` (the most reliable signal), and second, pages whose `<lastmod>` is older than `stale_after_days`. Many sites regenerate `<lastmod>` on every build, so a recent date proves nothing: if every URL has a recent `<lastmod>`, say so in the summary and rely on the queries. Read the page HTML to confirm, and quote the outdated sentence in `proposal`. Never invent the current fact: if you don't know the new value, write what to verify (for example "check current pricing").
   - **`landing`**: the intent is comparative or product-led ("X alternative", "[tool] for [use case]", "<brand> vs X", or any competitor `name` in `product.competitors`) and the page doesn't exist. Use `advanced.site_paths.landing_templates`, or infer them (for example `/vs/`, `/for/`) from the paths in the inventory, and propose the slug.
   - **`new_post`**: no page on the topic exists. Propose a working title. Comparisons between two third parties ("Fin vs Zendesk AI") go here unless a page for that comparison already exists.

   If a group already ranks within `top_positions` with a dedicated page, a good CTR and nothing outdated, it isn't a gap: skip it.

## Output

A CSV `<output_dir>/gaps-<domain>-YYYY-MM-DD.csv` with one row per gap, sorted by type and then by impressions:

```
type, reason, topic, impressions, clicks, ctr, avg_position, current_page, existing_page, example_queries, proposal
```

- `type`: `new_post` | `landing` | `strengthen_existing` | `modify_existing`
- `reason`: `quick_win` | `outdated` for `modify_existing`; empty for the other types.
- `ctr`: clicks divided by impressions, as a percentage.
- `current_page`: the URL Google shows for those queries.
- `existing_page`: the inventory URL that covers the topic. Empty for `new_post` and `landing`.
- `proposal`: the post title, the landing slug, the action on the existing page, or the exact replacement text (for `quick_win`) or outdated sentence and what to change (for `outdated`).

In the chat, give a short table per type with the best gaps and state:

- how many URLs the sitemap had and whether it was read completely;
- the settings you used, marking which were inferred (brand, landing templates) and suggesting to save them in `config.json`;
- the doubtful matches, each with a suggestion: add it to `site.brand_variants` (it's the brand), to `site.ignore_terms` (unrelated), or keep it (real competitor);
- whether the CTR rule was used or skipped, and whether `<lastmod>` was useful;
- the synthetic prompts set aside: how many queries and impressions, and the pages they inflate most (a page whose impressions are mostly synthetic is not a sign that it works);
- if clicks are close to zero, that the signal is more about AI visibility than traffic.

## Notes

- Google data lags by about 2 days.
- URL inspection is limited to 2,000 calls per day per property: use it only to confirm specific pages.
