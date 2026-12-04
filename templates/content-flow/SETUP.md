# Content flow setup

Everything a person does by hand, step by step, with what each choice needs and how long it takes. What the system does, end to end: [README.md](README.md).

**The fast way:** ask Claude to "set up the content flow" (or just "write a blog post", which offers setup first). The `content-flow-setup` skill asks four questions, drafts everything else from your site for you to confirm in one summary, and writes your first post. The daily run, the panel and the publishing permissions come after that first post, in **Go daily**, only if you want them. The panel (Blog Desk by default) shows the same checklist in its Settings tab, with what is done and what is left.

The whole flow on one page: `content-flow.png` (source: `content-flow.mmd`). The blog loop step by step: `blog/blog-flow.png`.

`config.json` in this folder holds only what you changed. Every other setting takes its default from the plugin's `templates/content-flow/config.example.json`, where each one has a `description`. Empty values fall back to a default or are inferred, and the step says which value it used.

Keep this list honest: every manual action we add to the flow goes here, so we can see how much setup it takes.

## The three choices that decide what you need

Setup asks them first. You can change any of them later in `config.json` or the panel.

| Choice                                   | Options                                                                                         | What it needs                                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Where posts go (`cms.store`)             | `markdown` (default): one `.md` file per post in `blog.markdown_folder`, in this repository     | Nothing. Your site builds the blog from that folder                                                                       |
|                                          | `sanity`: a Sanity draft per post                                                               | A Sanity project, the Sanity MCP, one author document (actions 5 to 7)                                                    |
| SEO data (`seo.source`)                  | `none` (default): topics come from you and the content map; briefs say "demand not measured"    | Nothing                                                                                                                   |
|                                          | `gsc_csv`: a Search Console export you drop in a folder, free                                   | Access to your site in Google Search Console (action 11)                                                                  |
|                                          | `manifold`: Search Console, Bing, keyword and AI-search demand, competitor gaps, crawl requests | A Manifold account connected to Claude, Search Console connected inside it, and credits for the paid steps (actions 8-10) |
| How much it asks (`automation.autonomy`) | `checkpoints` (default), `autopilot` or `hands_on`                                              | Nothing. Autopilot publishing to Sanity needs one permission rule (action 22)                                             |

## Config sections

| Section       | What you write there                                                                                               | You must fill                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| `site`        | Your website, brand, language and market                                                                           | `domain`; the rest is drafted from your site                |
| `seo`         | Where the SEO data comes from                                                                                      | Nothing: `none` works                                       |
| `product`     | What you sell, your angle, competitors, voice, words to use and avoid                                              | Drafted from your site for you to confirm                   |
| `cms`         | Where posts go; for Sanity, the project, dataset, document types and the field map                                 | Nothing for Markdown; `project_id` and `dataset` for Sanity |
| `blog`        | Guidelines and context files, the working folder, the Markdown folder, language, time zone, internal links, images | Nothing: defaults are set                                   |
| `icps`        | Who you sell to                                                                                                    | At least one ICP, drafted for you to confirm                |
| `budget`      | Whether paid steps ask first and how much each may spend (only with `manifold`, and images)                        | Nothing: defaults are set                                   |
| `automation`  | How much it asks, posts per day, publish times, minimum backlog, run time, saved profiles                          | Nothing: defaults are checkpoints, 1 post a day             |
| `review`      | When a post is good enough: minimum score and maximum review rounds                                                | Nothing: defaults are 80 and 4 rounds                       |
| `content_map` | Your clusters (themes) and the buyer stages                                                                        | 4 to 8 clusters, drafted for you to confirm                 |
| `advanced`    | Thresholds and URL paths for each step                                                                             | Nothing: optional tuning                                    |
| `dashboard`   | The panel's name, its credit line and its link                                                                     | Nothing                                                     |

## Start (every setup)

Skill: `content-flow-setup` · Free

| #   | Action                                                                                                                         | Where               | Required    | Time   |
| --- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ----------- | ------ |
| 1   | Answer the four setup questions: your site, where posts go, SEO data, how much to check with you                               | Chat                | Yes         | ~1 min |
| 2   | Confirm or change the drafted settings: brand, product, voice, one to three ICPs, competitors, clusters, language, run time    | Chat                | Yes         | ~3 min |
| 3   | Read the drafted guidelines and context files (`blog/guidelines/guidelines.md`, `blog/guidelines/context.md`) and fix anything | Your editor         | Recommended | ~5 min |
| 4   | Read your first post in the local preview and approve it, or ask for changes                                                   | Chat or the browser | Yes         | ~5 min |

## Where posts go

Skills: `blog-draft` (upload and publish), `topic-sync`, `blog-post-update` · Free

With **Markdown**, a finished post is written to `<blog.markdown_folder>/<slug>.md` (default `content/blog/`) with `draft: true` and every SEO field in its front matter, and its images next to it. Publishing sets `draft: false` and the date. Your site's build puts it live; the flow sees it in the sitemap.

With **Sanity**, the post becomes one Sanity draft, uploaded once when the text, images and final review are done. It goes live when you publish it from Studio or the panel, or when you let runs publish on their own.

| #   | Action                                                                                                                                                             | Where              | Required    | Time   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | ----------- | ------ |
| 5   | Connect the Sanity MCP (`claude mcp add Sanity -t http https://mcp.sanity.io --scope user`) and sign in                                                            | Terminal + browser | Sanity only | ~3 min |
| 6   | Confirm the project, dataset, blog post type and the field map setup proposes (which of your fields holds each part of a post). No schema yet? `templates/sanity/` | Chat               | Sanity only | ~3 min |
| 7   | Make sure at least one author document exists (the flow never creates one)                                                                                         | Sanity Studio      | Sanity only | ~1 min |

Updates of published posts (`blog-post-update`) need nothing extra: they edit the Markdown file in place, or save a draft of the published Sanity document, keeping the slug and URL.

## SEO data

### Search Console gaps

Skill: `search-console-gap-analysis` · Free · With `manifold` or `gsc_csv`

It finds searches where you already show up without a page that answers them, and published pages that lose ground.

| #   | Action                                                                                                                                                                               | Where                        | Required            | Time   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ------------------- | ------ |
| 8   | Create a Manifold account and connect it in Claude's connectors                                                                                                                      | Manifold + Claude connectors | `manifold` only     | ~3 min |
| 9   | Connect Google Search Console inside Manifold (Google sign-in, pick the property). Optional: connect Bing too, for Bing crawl requests                                               | Manifold                     | `manifold` only     | ~2 min |
| 10  | Add Manifold credits for the paid steps below                                                                                                                                        | Manifold                     | Only for paid steps | ~2 min |
| 11  | In Search Console, Performance → Search results → Export → Download CSV; unzip it into `seo.gsc_export_folder` (default `content-flow/gsc-export/`). Export again once a month or so | Search Console               | `gsc_csv` only      | ~2 min |
| 12  | After the first run, sort the doubtful names it lists: add each to `site.brand_variants` (your brand), to `site.ignore_terms` (unrelated) or leave it (a real competitor)            | `config.json`                | Recommended         | ~2 min |

### Competitor keyword gap

Skill: `competitor-keyword-gap` · Only with `manifold` · About 30 credits per run of 3 competitors at `standard` quality, about 60 at `high`, plus about 6 when it discovers competitors. Set with `budget.competitor_analysis_quality`, capped by `budget.competitor_analysis_credits`

| #   | Action                                                                                       | Where         | Required | Time   |
| --- | -------------------------------------------------------------------------------------------- | ------------- | -------- | ------ |
| 13  | After each run, add the relevant discovered competitors it suggests to `product.competitors` | `config.json` | No       | ~1 min |

### Topic requests and article briefs

Skills: `human-topic-request`, `topic-ai-demand-research`. With `manifold`, measuring a request costs about 11 to 14 credits (capped by `budget.human_request_credits`) and the brief reuses it; a topic with no measurement costs about 14 (`budget.article_brief_credits`). Without Manifold both are free: the brief is written from the topic, your product and your site, and says "demand not measured".

Nothing to set up: ask for a topic in the chat ("I want a post about X") or in the panel.

### Filter by ICP and rank

Skill: `topic-filter-and-rank` · Free. It keeps the topics that fit your ICPs and ranks them into `topics.csv`. It uses the ICPs and product description you confirmed in action 2.

## The topic queue · topics.csv

Skill: `topic-sync` · Free

`content-flow/topics.csv` is the single source of truth: what will come out, what has come out and what needs an update. **You never edit it.** The sources add topics, and `topic-sync` moves each one's status (`pending`, `in_progress`, `review`, `published`, `needs_update`, `discarded`) from what it sees in the store (the Markdown files, or Sanity drafts and published documents) and the live sitemap. It runs at the start of every step.

Landing topics (comparison and product pages the sources find) wait in the queue for a person: this version works the blog only.

## Content map

Skill: `content-map` · Free (measuring an unexplored cell needs Manifold, costs credits and asks first) · Runs weekly from the daily run, on `content_map.refresh_day`

The map shows which themes your site covers and at which stage of the buyer's journey. Its rows are your **clusters**: one theme per pillar page (for example Support, Retention, Pricing and ROI). They let the flow classify every page and topic, measure coverage per theme, name the weakest areas every week and link every new piece to its pillar. Its columns are the stages: understand, do, choose, use. You see it in the **Map** tab of the panel (with **Coverage** and **Clusters and links**), where you can also add, rename or remove clusters. Setup drafts 4 to 8 clusters from your sitemap in action 2.

## Canonical facts and your own evidence

Skills: `fact-check`, `blog-write` · Free

Every figure, price, date or claim about a company that content states comes from `content-flow/facts.csv`, a checked primary source, or your answer. You're asked only for what can't be found, once per fact. No fact about your own company is used until you approve it.

What makes a post worth reading is what only you know. `blog-write` uses the approved rows of `content-flow/first-party.csv` (figures, observations from real accounts, cases, methods, opinions) without asking, and saves there every answer you give it. Autopilot only has what is in this file and in the topic's notes. Customers are named only if they are in `product.citable_customers`.

| #   | Action                                                                                          | Where                       | Required    | Time    |
| --- | ----------------------------------------------------------------------------------------------- | --------------------------- | ----------- | ------- |
| 14  | Add your own key figures (pricing, results you can share, what the product does and doesn't do) | `facts.csv` or the panel    | Recommended | ~10 min |
| 15  | Add your own evidence you're happy to publish (start with 5 to 10 rows)                         | `first-party.csv` or panel  | Recommended | ~15 min |
| 16  | List the customers you may name                                                                 | `product.citable_customers` | No          | <1 min  |

## Images

Skill: `blog-image` · Billed by OpenAI per image (set `budget.image_price_usd` to see it in the panel)

Images follow `blog.image_style` and the example images you drop in `blog.image_style_folder`, which are sent to the image model with every image. For one post you can also give your own reference (a screenshot, a sketch). Without a key, posts go out with no images and a notice.

| #   | Action                                                                              | Where                          | Required        | Time    |
| --- | ----------------------------------------------------------------------------------- | ------------------------------ | --------------- | ------- |
| 17  | Copy `.env.example` to `.env` at the project root and add `OPENAI_API_KEY`          | `.env`                         | Only for images | ~2 min  |
| 18  | Check the image style setup drafted, and drop 2 to 4 example covers and body images | `blog.image_style`, the folder | Recommended     | ~10 min |

## How much it asks · autonomy

Every step works the same when run by hand. `automation.autonomy` decides where a post stops for you:

| Autonomy                | Where it stops                                      | Good for                                     |
| ----------------------- | --------------------------------------------------- | -------------------------------------------- |
| `checkpoints` (default) | Topic choice, text approval, publishing             | The first weeks                              |
| `hands_on`              | Every checkpoint, also your own data and the images | When you want to shape every post            |
| `autopilot`             | Nowhere: publishes what passes the final review     | Once you trust the reviews and your evidence |

| Checkpoint         | Where it stops                                                 | When it doesn't stop                        |
| ------------------ | -------------------------------------------------------------- | ------------------------------------------- |
| `topic_choice`     | Before writing: confirm the topic or name another              | Takes the next topic by priority            |
| `first_party_data` | While writing: your own figures, cases, quotes (max 5 at once) | Writes without them                         |
| `text_approval`    | After the review: text, every field, scores and applied fixes  | Goes on when the review reaches the minimum |
| `images`           | After the images, in the local preview                         | Uses the generated images                   |
| `publish`          | The post waits as a draft                                      | Publishes on its own when nothing blocks    |

Whatever the level, you always get a notice when a post can't go on: a fact only you know, or a review below `review.min_score` (a post below it is never published). When you ask for a post by hand you can pick another level for that post ("just do it", "check everything with me"), name a saved profile from `automation.profiles`, or say "like last time".

Other settings: `posts_per_day` (new posts per day), `blog_updates_per_day` (updates of published posts per day, default 2), `publish_times` (when each day's new posts go live; empty: when ready), `search_console_every_day`, `min_backlog` (below it, the run refills the queue), `review.min_score` (default 80) and `review.max_rounds` (default 4).

## Go daily

Offered after your first post, never before. It needs the **Claude desktop app** (scheduled tasks, the panel, notifications); in the CLI, run the flow by hand ("run the daily run", "write the next post").

The skill `content-flow-daily-run` is the orchestrator: once a day it syncs the queue, indexes what got published, works the day's blog pieces up to their checkpoints, refills the queue when it runs low, commits locally (never pushes) and leaves one summary with everything that waits for you. You answer in that same session or in the panel, and it carries on. Ask "what would today's run do" for a plan without changes.

| #   | Action                                                                                                                                                                                                                                                                                                                                              | Where                                  | Required                       | Time   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ------------------------------ | ------ |
| 19  | Open the panel link setup gives you in the Claude desktop app, choose **Install as app**, then **Connect** with the repository folder                                                                                                                                                                                                               | Claude desktop app                     | No                             | ~2 min |
| 20  | Let setup create the daily scheduled task at `run_at`, with a permission mode that lets it work without prompts. It runs while the app is open                                                                                                                                                                                                      | Claude desktop app                     | For the daily run              | ~2 min |
| 21  | Let setup create one daily publish task per time in `automation.publish_times` (an unattended run can't create tasks, so this happens while you're there; again whenever you change the times)                                                                                                                                                      | Claude desktop app                     | Only with publish times        | ~1 min |
| 22  | Press **Allow what the daily run needs** in the panel (Settings, Setup), or add the lines it shows to `permissions.allow` and `permissions.additionalDirectories` in `.claude/settings.local.json`: the working folder, and with Sanity autopilot the CMS publish tool. Claude can't add them for you. Any session in the project can then use them | Panel or `.claude/settings.local.json` | For runs that work without you | ~2 min |
| 23  | To keep a copy of each post's files in Google Drive: connect the Google Drive connector and paste the link of the Drive folder to use (`blog.drive_folder`, `blog.drive_upload` on `after_publish`)                                                                                                                                                 | Claude connectors + panel              | No                             | ~2 min |

## Total

**Smallest setup** (Markdown, no SEO data, checkpoints): actions 1, 2 and 4, about 10 minutes of your time. The first post then takes Claude roughly 15 to 30 minutes of work (writing, review rounds, the preview), most of it while you do something else; with an image key, add a few minutes for the images.

**Full setup** (Sanity, Manifold, images, Go daily): add actions 5 to 10, 17, 18 and 19 to 22, about 30 more minutes. Paid steps: each Manifold article brief about 14 credits, each competitor run about 30 at standard quality; images are billed by OpenAI. Everything else is free.
