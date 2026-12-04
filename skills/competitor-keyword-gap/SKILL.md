---
name: competitor-keyword-gap
description: Step 1b of the content flow. For a few competitors at a time (from content-flow/config.json, filled in with sites that share Google results with you), finds the keywords they rank for and you don't, with the page that ranks for each, groups them into topics, checks them against what you've published and classifies each as a new post, a landing page or an existing page to strengthen. Writes the same kind of CSV as search-console-gap-analysis so step 2 can rank both together. Needs the SEO data connector (Manifold, paid); without it, it is skipped. Usually run from the daily run or the seo-blog skill. Use when asked for "competitor analysis", "what do competitors rank for that we don't", "keyword gap", "competitor content gaps" or "big terms we're missing".
---

# Competitor keyword gap

Search Console (step 1a) only shows queries the site already appears for. This step finds the ones it doesn't appear for at all: the topics where competitors get traffic and you have nothing. Here search volume is the point: it's the only signal of demand you aren't capturing yet.

Flow diagram: `competitor-keyword-gap.png` (source: `competitor-keyword-gap.mmd`) in this same folder.

**Only with Manifold.** This step needs paid keyword data and has no free path. When `seo.source` isn't `manifold`, or the Manifold connector isn't there, say so in one line ("competitor gaps skipped: they need the Manifold connector (`seo.source` `manifold`)"), write no CSV and stop. The daily run then refills the queue from the other sources.

## Settings

All settings live in `content-flow/config.json` (project root), the flow's control center. Each setting is `{ "value": ..., "description": ... }`; use `value`; a setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`. Don't ask anything up front, and never use a value written in this file instead of the config. If a value is missing or empty, use the default below and say so in the summary.

| Setting                                                                                                                    | Default                                          | What it is                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `site.domain`, `site.brand`, `site.brand_variants`, `site.ignore_terms`, `site.language`, `site.market`, `site.output_dir` | see config                                       | Same as step 1a                                                                                |
| `product.competitors`                                                                                                      | empty: use search competitors only               | `{ name, domain }` per competitor, closest first                                               |
| `budget.competitor_analysis_credits`                                                                                       | `40`                                             | Maximum Manifold credits per run without asking                                                |
| `budget.competitor_analysis_quality`                                                                                       | `standard`                                       | `standard` or `high`: how many keywords per competitor and how high it must rank (table below) |
| `advanced.competitor_analysis.competitors_per_run`                                                                         | `3`                                              | Competitors analyzed per run                                                                   |
| `advanced.competitor_analysis.min_volume`                                                                                  | `10`                                             | Minimum monthly Google volume to keep a keyword                                                |
| `advanced.competitor_analysis.discover_competitors`                                                                        | `true`                                           | Look for more competitors in Google results, only when the config doesn't have enough          |
| `advanced.competitor_analysis.serp_discovery_limit`                                                                        | `20`                                             | Search competitors looked at for discovery                                                     |
| `advanced.competitor_analysis.min_shared_keywords`                                                                         | `3`                                              | Minimum shared keywords for a discovered competitor                                            |
| `advanced.competitor_analysis.exclude_domains`                                                                             | marketplaces, review sites, media, big platforms | Never analyzed                                                                                 |
| `advanced.site_paths.landing_templates`                                                                                    | inferred from the sitemap                        | Landing URL patterns such as `/vs/` or `/for/`                                                 |

### Quality levels

| `competitor_analysis_quality` | Keywords per competitor | Kept when the competitor ranks | Credits per competitor | Per run (3 competitors) |
| ----------------------------- | ----------------------- | ------------------------------ | ---------------------- | ----------------------- |
| `standard`                    | 100                     | top 30                         | ~10                    | ~30                     |
| `high`                        | 300                     | top 10                         | ~20                    | ~60                     |

Discovery, when it runs, adds about 6 credits. `standard` is cheaper but most of a competitor's 100 biggest keywords are broad terms unrelated to the product, so it finds fewer topics. `high` reaches the smaller, more specific searches below them and keeps only the ones that really bring the competitor traffic.

**Paid calls.** If `budget.ask_before_paid_calls` in `content-flow/config.json` is `true`, ask before every call that costs money (Manifold credits), saying the estimated cost, and wait for a yes. This applies only in `human_in_the_loop`; with nobody to ask (a scheduled run), the topic waits in `waiting_input` with the question in its notes. In `autopilot` (`automation.mode`) paid calls never ask: they run on their own up to the limits in `budget`, and a call over its limit doesn't run and goes in the daily summary.

## External tools

- **Manifold** (paid): `seo_get_serp_competitors` (about 6 credits for 20 rows, only when discovery is needed) and `seo_get_keyword_gap` (about 10 credits per competitor at `standard`, about 20 at `high`). Always pass `language` = `site.language`, `location` = `site.market` and a `max_credits` that keeps the whole run within `budget.competitor_analysis_credits`. Add up the estimates with `dry_run: true` first; if the total is over budget, analyze fewer competitors or ask the user.
- **The site itself**: the sitemap, read directly (no cost), as in step 1a.

## Process

1. **Pick this run's competitors from the config.** Take up to `competitors_per_run` domains from `product.competitors`, skipping `exclude_domains`, least recently analyzed first (look at the `competitors` column of earlier `competitors-<domain>-*.csv` files in `output_dir`; never analyzed counts as oldest, then config order). Each run covers different competitors, so the whole list gets analyzed over a few runs.

2. **Discover more, only if needed.** If step 1 found fewer than `competitors_per_run` usable domains **and** `discover_competitors` is `true`, call `seo_get_serp_competitors` for `site.domain` with `limit` = `serp_discovery_limit`. Drop `exclude_domains`, your own domain, the ones already picked and sites sharing fewer than `min_shared_keywords` keywords (on small sites those are usually sites with a similar name, not competitors). Fill the free slots with the rest, most shared keywords first, and list them in the summary, suggesting to add the relevant ones to `product.competitors`. If `discover_competitors` is `false`, or nothing usable is found, analyze only the config competitors and say so. When the config has enough competitors, this call is never made.

3. **Pull the gap.** For each picked competitor, call `seo_get_keyword_gap` with `target` = `site.domain`, `competitor` = its domain, `limit` = the keywords per competitor of the chosen quality (100 or 300). Save the responses to files and process them with Python. Each row: keyword, competitor rank, competitor URL, volume, KD, intent.

4. **Clean.**
   - Drop navigational searches for any company: keywords containing a competitor's own name (from `product.competitors` or its domain), `site.brand`, `site.brand_variants` or `site.ignore_terms`, plus searches like "login", "pricing" or "careers" that go with a brand name. Comparisons ("X vs Y", "X alternatives") **stay**: they are landing candidates.
   - Drop **off-topic** keywords: ones that have nothing to do with `product.description` or the ICP `problems`, even if a competitor ranks for them. Big competitors rank for their own glossary (telephony and voice terms such as SMS, DTMF or VoIP, generic AI terms such as tokens) and for unrelated meanings of their name ("sierra leone", "ada bathroom"); with keywords sorted by volume these fill most of the list. When unsure, keep it: step 2 filters by ICP.
   - Drop keywords below `min_volume`.
   - Drop keywords where the competitor ranks below the cut of the chosen quality (top 30 at `standard`, top 10 at `high`): further down, they get little traffic from it either.

5. **Group by intent.** Group keywords that one page would answer. For each group: `search_volume` = the **highest** monthly volume in the group, not the sum (variants of one term usually share the same volume, so adding them up multiplies it), the highest `kd`, the main `intent`, the competitors that rank, their best ranking URL per competitor (`competitor_urls`), and 3 to 5 example keywords.

6. **Cross-check and classify.** Read the published inventory from the sitemap exactly as step 1a does (complete file, main-language URLs only). For each group:
   - **`strengthen_existing`**: you have a page on the topic, but it doesn't rank in the top 100 for these keywords. Propose the concrete change: add an H2, a section, a comparison table, or retitle.
   - **`landing`**: comparative or product-led intent ("X alternative", "X vs Y" with a competitor in it, "[tool] for [use case]") and no page exists. Propose the slug following `landing_templates`.
   - **`new_post`**: no page on the topic exists. Propose a working title in `product.voice`, without `product.terms_to_avoid`. Look at the competitor URL: say in `proposal` what format wins there (list, guide, template, calculator).

   Don't judge ICP fit or rank topics here: step 2 does that, ranking these topics separately from the Search Console ones.

## Output

A CSV `<output_dir>/competitors-<domain>-YYYY-MM-DD.csv`, one row per topic, sorted by type and then by `search_volume`:

```
type, reason, topic, search_volume, kd, intent, competitors, competitor_urls, existing_page, example_queries, proposal
```

- `type`: `new_post` | `landing` | `strengthen_existing`
- `reason`: empty (kept so the columns line up with step 1a)
- `competitors`: the domains that rank, separated by `|`
- `competitor_urls`: each competitor's best ranking page for the topic, separated by `|`
- `existing_page`: your page on the topic, empty for `new_post` and `landing`

In the chat:

- the competitors analyzed this run and the ones left for the next runs;
- whether discovery ran (and why), and the discovered competitors with a suggestion for each;
- a short table per type with the biggest topics;
- how many keywords were dropped as navigational, off-topic, low volume or low rank, with a few off-topic examples;
- the quality used, credits spent and remaining.

## Notes

- `seo_get_keyword_gap` only returns keywords where you don't rank in the top 100 at all; partly covered topics come from Search Console in step 1a.
- Manifold caches results for 7 days: re-running the same week costs less.
