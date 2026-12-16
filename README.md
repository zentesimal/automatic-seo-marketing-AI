# Self-Healing Autopilot SEO Blog: an AI SEO blog writer for Claude Code

[![skills.sh](https://skills.sh/b/zentesimal/automatic-seo-marketing-AI)](https://skills.sh/zentesimal/automatic-seo-marketing-AI)

**Open-source Claude Code skills that run your company blog: they find what your buyers search for, write and review the posts, publish them as Markdown files or to Sanity, and keep what's already published up to date.** Start with one post in a few minutes; turn on the daily run when you trust it. You decide how much it asks you: at every step, at a few checkpoints, or nothing at all.

Built and used in production by [Zentesimal](https://zentesimal.com/?utm_source=github&utm_medium=oss&utm_campaign=self-healing-autopilot-seo-blog), AI agents for customer support. We run our own blog with it. Free and MIT-licensed.

[Quickstart](#quickstart) · [Use cases](#use-cases) · [Alternatives](#how-it-compares-with-outrank-koala-ai-and-claude-seo) · [FAQ](#faq) · [Requirements and costs](#requirements)

![A finished post with every SEO field in the local preview, next to the topic queue, from the invented Acme Desk example](docs/preview.png)

## Quickstart

1. **Install** in Claude Code:

   ```
   /plugin marketplace add zentesimal/automatic-seo-marketing-AI
   /plugin install self-healing-autopilot-seo-blog@self-healing-autopilot-seo-blog
   ```

   Or with the [skills CLI](https://skills.sh/docs):

   ```bash
   npx skills add zentesimal/automatic-seo-marketing-AI
   ```

   Or clone this repo and run `claude --plugin-dir <path-to-the-clone>`.

2. **Ask** in your website's repository (or any folder under git):

   ```
   write a blog post about <your topic>
   ```

   The first time, it asks whether to set up first or write one post right away:
   - **Set it up (recommended, about 5 minutes):** one question with four choices (your site, where posts go, where SEO data comes from, how much to check with you), then one summary of everything it drafted from your site for you to confirm or change. It ends by writing your first post.
   - **Just one post now:** a Markdown or HTML file in the current folder, written from your site and what you typed. Search demand isn't measured and facts it can't check are marked unconfirmed, so it is a starting point, not a finished post.

3. **Go daily** when you're ready: say `set up the daily run`. It adds the scheduled run, the publish times and the **Blog Desk** panel (in the Claude desktop app, on your computer and your phone).

Try it with no data of your own: [`examples/acme/`](examples/acme/) is a fictional store with a config, a topic queue and one finished post.

## What you get

- `content-flow/topics.csv`: one queue of every topic, with where it came from (Search Console, competitors, a person), who it's for, its status and the page that covers it. Open it in any spreadsheet.
- Each post, worked on locally in `blog.posts_folder` (outside git): `article.md`, `fields.json` (every SEO field), `review.md` (three scores and what was fixed) and `images/`.
- The published post:
  - **Markdown** (default): `content/blog/<slug>.md` with front matter (title, slug, excerpt, SEO title and description, quick summary, FAQ, author, dates, image alts), ready for any static site or framework that reads Markdown.
  - **Sanity**: a draft in your project, mapped to your own schema's fields, published from Studio, the panel or the run.
- `content-flow/runs/<date>.json` and one summary per run: what was written, published and updated, what waits for you, and what it spent.
- `content-flow/map/<week>.json`: your themes by buyer stage, what's covered and the weakest spots.

## What it does

- **Finds topics** where you already rank without a page that answers (Search Console, through Manifold or a free CSV export), where competitors rank and you don't (Manifold, paid, optional), and from anyone on your team who asks. Every topic is checked against your ICPs and ranked into one queue.
- **Writes posts with visible effort**: real numbers and cases from your own evidence (`first-party.csv`), every claim checked against `facts.csv` or a primary source, and, with SEO data, the words people actually use in Google and AI answers.
- **Reviews every post** with three scores at once (content standards, AI search readiness, SEO and publish fields) and fixes it in rounds until it passes your minimum. Fields your schema doesn't have are left out of the score.
- **Illustrates** each post with a cover and explanatory body images in your style (OpenAI Images API, optional).
- **Publishes** at the times you choose, and asks search engines to crawl it when Manifold is connected.
- **Heals what's published**: posts that lose positions, miss searches or carry outdated facts get a reviewed update, and older posts get links to the new ones.
- **Commits locally** what each run did. It never pushes or merges.

## Use cases

- **A startup or SaaS blog on autopilot:** one post a day from what your buyers search for, written to your Next.js, Astro, Hugo or other static site as Markdown.
- **A company blog in Sanity:** drafts mapped to your own schema, published from Studio, the panel or the daily run.
- **Search Console quick wins:** queries you already show up for without a page that answers them become the next posts.
- **Refreshing old posts:** posts that lose positions, miss searches or carry outdated facts get a reviewed update.
- **Writing for AI search (GEO):** every post is scored for AI answer engines as well as Google before it goes out.
- **One post, right now:** ask for a post about a topic; setup can wait.

## How it compares with Outrank, Koala AI and claude-seo

| Option                                                   | What it is                                                                                                  | Runs where, and cost                                          | Best when                                                                                                                                    |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| [Outrank](https://www.outrank.so)                        | Hosted AI SEO tool: finds keywords, writes and publishes an article a day, builds backlinks                 | Hosted, subscription                                          | You want a hands-off service publishing to WordPress, Webflow or Shopify                                                                     |
| [Koala AI](https://koala.sh)                             | Hosted AI writer: articles from a keyword with SERP research; an SEO agent plans topics from Search Console | Hosted, free tier and subscriptions                           | You want one-click articles in a web app, published to WordPress, Shopify, Webflow or Ghost                                                  |
| [claude-seo](https://github.com/AgricIDaniel/claude-seo) | Open-source Claude Code plugin for SEO audits (technical, schema, AI search) and content briefs             | Your computer, MIT                                            | You need a site audit rather than posts; it works alongside this one                                                                         |
| Claude or ChatGPT by hand                                | A chat you paste a brief into                                                                               | Your plan                                                     | An occasional post you edit yourself                                                                                                         |
| **This repo**                                            | Claude Code skills that find topics, write, fact-check, review, illustrate, publish and update posts        | Your computer, MIT; you pay only for the services you turn on | You want the topic queue and posts in your own repo, as Markdown or in Sanity, written from your own evidence, with the approvals you choose |

What this one doesn't do: WordPress, backlinks or a hosted version. Reviewed in December 2026 from each project's own page.

## The skills

Start from `seo-blog`; it sends each request to the right step. The others can also be called by name.

| Skill                                                                          | Job                                                                                    |
| ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `seo-blog`                                                                     | The entry point: setup, one post now, the next post, today's run, what's waiting       |
| `content-flow-setup`                                                           | First run: one question, one summary, the first post; later, the daily run and panel   |
| `content-flow-daily-run`                                                       | The daily run: sync, publish what's due, write and update, refill the queue, summarize |
| `search-console-gap-analysis`, `competitor-keyword-gap`, `human-topic-request` | Topic sources                                                                          |
| `topic-filter-and-rank`, `topic-sync`, `topic-overlap-check`                   | The queue: ranked, in step with what's published, no two posts for one question        |
| `topic-ai-demand-research`, `blog-write`, `fact-check`                         | The brief, the post and its facts                                                      |
| `blog-draft`, `blog-review`, `blog-image`, `blog-local-preview`                | Fields, review, images, local preview, and the one upload or Markdown write            |
| `blog-post-publish`, `blog-post-update`, `post-files`, `content-map`           | After publishing: crawl and links, updates, post files and Drive, the coverage map     |

## How much it asks you

`automation.autonomy`, chosen at setup and changeable for one run ("write the next post on autopilot"):

| Level                       | What happens                                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `checkpoints` (recommended) | Stops to confirm the topic, approve the text and publish; decides the rest. You answer in the chat or in the panel.                          |
| `autopilot`                 | Asks nothing. A post that passes its final review is published; one that doesn't stays a draft with a notice. Paid steps stay within budget. |
| `hands_on`                  | Stops at every checkpoint: topic, your own data, text, images, publishing.                                                                   |

Saved profiles (`automation.profiles`) let you name a setup and reuse it ("write the next post with the quick profile").

## Configuration

`content-flow/config.json` holds **only what you changed**; every other setting uses its default from [`templates/content-flow/config.example.json`](templates/content-flow/config.example.json), where each one is documented. Setup writes it; you can change it later in the panel (Settings) or by hand. The ones people change most:

| Setting                                       | Default                                   | What it decides                                                |
| --------------------------------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| `site.domain`, `site.brand`, `site.language`  | drafted from your site                    | Your site and brand                                            |
| `product.description`, `voice`, `competitors` | drafted from your site                    | What the posts say about you and how they sound                |
| `icps.list`                                   | one ICP, drafted                          | Who you write for; topics that fit nobody are dropped          |
| `cms.store`                                   | `markdown`                                | `markdown` files in `blog.markdown_folder`, or `sanity`        |
| `blog.markdown_folder`                        | `content/blog`                            | Where Markdown posts are written                               |
| `seo.source`                                  | `none`                                    | `manifold`, `gsc_csv` (a Search Console export) or `none`      |
| `automation.autonomy`                         | `checkpoints`                             | How much it asks                                               |
| `automation.posts_per_day`, `publish_times`   | `1`, `[]`                                 | New posts per day, and when each goes live (empty: when ready) |
| `automation.blog_updates_per_day`             | `2`                                       | Updates of published posts per day                             |
| `blog.image_model`, `blog.image_style`        | `gpt-image-2.5-sunburst`, a neutral style | How covers and body images look                                |
| `budget.*`                                    | asks before paid calls                    | What each paid step may spend                                  |
| `review.min_score`, `review.max_rounds`       | `80`, `4`                                 | When a post is good enough                                     |
| `dashboard.app_name`, `dashboard.credit`      | `Blog Desk`, `true`                       | The panel's name, and its one credit line                      |

Your voice and rules go in `blog/guidelines/guidelines.md` and your product context in `blog/guidelines/context.md`; setup drafts both from your site. Your own evidence goes in `content-flow/first-party.csv` and your canonical facts in `content-flow/facts.csv`.

## Set up (each part optional)

Setup asks about each of these; you can add any of them later by asking for it.

### Where posts go

- **Markdown** (default): nothing to connect. Point `blog.markdown_folder` at the folder your site builds its blog from. "Published" means `draft: false` in the front matter, committed locally; the post goes live when your site builds and deploys (the flow never pushes). Setup reads your existing posts and keeps their front matter key names (`description`, `date`, …).
- **Sanity**: connect the Sanity MCP (`claude mcp add Sanity -t http https://mcp.sanity.io --scope user`, or `npx sanity@latest mcp configure`) and sign in. Setup reads your project, dataset and blog post type and proposes `cms.field_map`: which of your fields holds each part of a post. A field your schema doesn't have is skipped and named, never invented. No blog schema yet? [`templates/sanity/`](templates/sanity/) has a starter one. Or create a new site with [launch-site-skill](https://github.com/zentesimal/launch-site-skill): the site it makes for you comes with its own Sanity Studio that already has this schema. At least one author document must exist.

### SEO data

- **None**: topics come from you and your team, and briefs say demand wasn't measured.
- **Search Console CSV export** (free): in Search Console, Performance › Search results › Export › Download CSV, unzip it into `content-flow/gsc-export/` (`seo.gsc_export_folder`). Export again to refresh.
- **Manifold** (an SEO data connector): connect it in Claude's connectors and connect Search Console inside it. Search Console reads and crawl requests are free; demand research costs about 14 credits per new post and competitor gaps about 30 per run. Every paid call shows its estimate first and stays within `budget`.

### Images

Copy [`templates/.env.example`](templates/.env.example) to `.env` at your project root and add `OPENAI_API_KEY`. Put 2 to 4 images in your style in `blog/guidelines/image-style/`, or describe the style in `blog.image_style`. Without a key, posts go out without images, with a notice.

### The daily run, publish times and the panel

Say `set up the daily run`. In the Claude desktop app it creates:

- a scheduled task at `automation.run_at`, which runs while the app is open (or when it next opens);
- one recurring publish task per time in `automation.publish_times`, which puts live the posts waiting for that time;
- **Blog Desk**, the panel: today's run, what waits for you, the queue, settings, posts and the map, installed as an app on your computer and reachable from your phone.

A scheduled run has nobody there to approve a tool, so to let runs publish (autopilot, or checkpoints without the publish stop) the needed tools go in `permissions.allow` of `.claude/settings.local.json` (personal, never committed). Setup shows the exact lines and writes them when you confirm; the panel's **Allow what the daily run needs** button does the same and can take them back.

### A copy in Google Drive

With the Google Drive connector, each post's files are copied to Drive after it goes live (`blog.drive_upload: "after_publish"`).

## Requirements

### Required

| What                | Why                                                       | Install / check                                |
| ------------------- | --------------------------------------------------------- | ---------------------------------------------- |
| Claude Code         | Runs the skills                                           | The CLI or the Claude desktop app              |
| A git repository    | The workspace, and each run's local commit                | `git init` in your site's repo or a new folder |
| Node.js 20 or later | The preview, map and panel-copy scripts (no npm packages) | `node --version`                               |

That's enough for one post, setup and Markdown publishing.

### Optional

| What                          | Turns on                                                                       | Cost and network                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| Claude desktop app            | The daily run, publish times, the Blog Desk panel and phone notifications      | Free. The CLI does everything else; the daily run needs the app open at its time                    |
| Sanity and its MCP            | Posts as Sanity drafts instead of Markdown                                     | Your Sanity plan. Calls `mcp.sanity.io` and your project                                            |
| Search Console CSV export     | Topics where you rank without a page that answers, and update candidates       | Free, offline                                                                                       |
| Manifold (SEO data connector) | Search Console and Bing live, crawl requests, demand research, competitor gaps | Search Console and Bing free; about 14 credits per new post brief, about 30 per competitor run      |
| `OPENAI_API_KEY` in `.env`    | Cover and body images                                                          | Billed by OpenAI per image (`budget.image_price_usd` shows it in the panel). Calls `api.openai.com` |
| `sips` (macOS) or ImageMagick | Cropping images from models that can't make 16:9 directly                      | Free. Without it the image keeps the model's size, with a note                                      |
| Google Drive connector        | A copy of each post's files in Drive                                           | Free                                                                                                |

No account with us, no telemetry. The only network calls are the ones each step needs: your site and sitemap, and the services above that you turn on.

**How long to the first post:** about 5 minutes for "just one post now"; with setup, about 5 minutes of questions and drafts to read, then the post itself (writing, review rounds and images take 10 to 20 minutes, most of it unattended). Going daily adds about 10 minutes.

## What's not in this version

- Landing pages. The sources still flag comparison and product searches as landing topics; they wait in the queue for you.
- CMSs other than Sanity. Markdown covers most static sites; adding a CMS is mostly the upload and the sync (see [CONTRIBUTING](CONTRIBUTING.md)).
- A hosted version.

## FAQ

**Is it free?**
The skills are MIT-licensed. They run in Claude Code, which needs a Claude plan. Optional services bill you directly: Manifold credits for SEO data, OpenAI for images.

**Does it work with WordPress?**
Not in this version. It writes Markdown files for any static site or framework, or drafts in Sanity.

**Do I need Search Console or an SEO tool?**
No. It works with topics you give it, with a free Search Console CSV export, or with live data through Manifold.

**Will it publish without asking me?**
Only on `autopilot`. The default, `checkpoints`, stops to confirm the topic, approve the text and publish.

**Does it write for ChatGPT, Perplexity and AI Overviews?**
Every post gets an AI-search readiness score (a summary block, self-contained sections, specific and direct claims, defined terms, structured data) alongside its SEO and publish-field score.

**Does it send my data anywhere?**
No account with us and no telemetry. It calls only your site and the services you turn on.

## Built by Zentesimal

[Zentesimal](https://zentesimal.com/?utm_source=github&utm_medium=oss&utm_campaign=self-healing-autopilot-seo-blog) builds AI agents that answer and resolve customer support conversations. We built this flow to run our own blog, and we open-sourced it because the hard part of a company blog isn't writing, it's doing it every day without losing quality.

The hooks in this repo, and how to turn each off:

- This README credit. It stays in the repo; it never reaches your site.
- One line at the bottom of the panel, "Open source by Zentesimal". `dashboard.credit: false` removes it. Nothing is ever added to your posts.

## More from Zentesimal

- [self-updating-help-center-skill](https://github.com/zentesimal/self-updating-help-center-skill): plan, write and keep a help center up to date from your support tickets.
- [faceless-youtube-video-creator-skill](https://github.com/zentesimal/faceless-youtube-video-creator-skill): whole faceless YouTube videos, made locally.
- [launch-site-skill](https://github.com/zentesimal/launch-site-skill): no site yet? It makes you a Next.js landing page with a blog and help center in your own Sanity project, live on your Vercel account, using the same schema this blog publishes into.

## License

MIT for code and docs (see [LICENSE](LICENSE)). The Zentesimal name and logo are trademarks and aren't covered by the MIT licence. Sanity, Google, Search Console, Gemini, Claude, Perplexity, OtterlyAI and OpenAI are trademarks of their owners (see [THIRD_PARTY](THIRD_PARTY.md)); this project isn't affiliated with any of them.
