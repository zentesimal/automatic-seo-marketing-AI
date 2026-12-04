---
name: seo-blog
description: The front door of the Self-Healing Autopilot SEO Blog. Runs a company blog end to end (finds topics, writes, fact-checks, reviews, illustrates, publishes as Markdown files or to Sanity, keeps published posts up to date) by sending each request to the right step skill. With no setup yet, offers to set it up (about five minutes, then the first post) or to write just one post now, as Markdown or HTML, with no account. Use whenever someone asks to write a blog post or an article for their site, set up or run the blog, "write the next post", "what should I write next", "run today's blog work", "update an old post", "what's waiting for me", or anything about the SEO blog flow, even if they don't name a skill.
---

# SEO blog (the whole flow)

One blog, one flow, many small skills. This one is where every request starts: it checks the setup, then hands the work to the step that does it.

```
Setup (first run) → Topics → for each post: Brief → Write → Fields → Review → Images → Review → Upload → Publish → After publishing
                                  ↑                                                                                  │
                                  └──────────── Updates of published posts (Search Console, facts, links) ←────────┘
```

| Step                   | Skill                         | Job                                                                                |
| ---------------------- | ----------------------------- | ---------------------------------------------------------------------------------- |
| Set up                 | `content-flow-setup`          | four questions, a settings summary, the first post; later "Go daily"               |
| Run the day            | `content-flow-daily-run`      | the scheduled run: sync, publish what's due, work the day's posts, refill, summary |
| Keep the queue         | `topic-sync`                  | moves each topic's status from the store and the sitemap                           |
| Topics: Search Console | `search-console-gap-analysis` | searches you show up for without a page that answers (Manifold or a CSV export)    |
| Topics: competitors    | `competitor-keyword-gap`      | what competitors rank for and you don't (Manifold, paid)                           |
| Topics: people         | `human-topic-request`         | a topic someone asks for, checked against your ICPs                                |
| Rank                   | `topic-filter-and-rank`       | keeps what fits your ICPs and ranks it in `topics.csv`                             |
| Brief                  | `topic-ai-demand-research`    | the words people search and the post's frame (measured, or "demand not measured")  |
| No duplicates          | `topic-overlap-check`         | turns a topic into an update when a post already answers it                        |
| Write                  | `blog-write`                  | the article, with your own evidence                                                |
| Facts                  | `fact-check`                  | every figure from `facts.csv`, a primary source or you                             |
| Fields and upload      | `blog-draft`                  | every SEO field, then one Markdown file or one Sanity draft; publishing            |
| Review                 | `blog-review`                 | three scores and one fix list, in rounds until the minimum                         |
| Images                 | `blog-image`                  | cover and body images with the OpenAI Images API (optional)                        |
| Preview                | `blog-local-preview`          | a local HTML preview of the post and every field                                   |
| After publishing       | `blog-post-publish`           | crawl requests, links from older posts                                             |
| Updates                | `blog-post-update`            | a reviewed update of a published post, same URL                                    |
| Files                  | `post-files`                  | the working files outside git, the Drive copy, downloads from Sanity               |
| Map                    | `content-map`                 | your themes by buyer stage, coverage, the weakest spots each week                  |

Ask what the person wants when it isn't clear, then do only that part, through its skill:

| They say                                                      | Do                                                                                                |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| "set it up", "set up the blog", "reset my setup"              | `content-flow-setup`                                                                              |
| "write a post about X", "I want an article on X"              | `human-topic-request` for X, then the loop in `blog/CLAUDE.md` for that topic                     |
| "write the next post", "what should I write next"             | the loop in `blog/CLAUDE.md` from step 1                                                          |
| "run today", "run the daily run", "what would today's run do" | `content-flow-daily-run` (Run or Plan only)                                                       |
| "publish <post>", "publish what is due"                       | `blog-draft` publish (by hand, only when asked in that turn), or `content-flow-daily-run` Publish |
| "update <post>", "this post is outdated"                      | `blog-post-update`                                                                                |
| "what's waiting for me", "what got published"                 | `topic-sync`, then the latest run record in `content-flow/runs/`                                  |
| "go daily", "run it every day"                                | `content-flow-setup`, Go daily                                                                    |
| "show me the map", "where are we weak"                        | `content-map`                                                                                     |

## Settings

Every setting is read from `content-flow/config.json` in the project root; a setting missing there takes the default in this plugin's `templates/content-flow/config.example.json` (two levels up from this skill's folder), where each one is described. Setup writes only what the person changed, so a short `config.json` is normal. Each setting is `{ "value": ..., "description": ... }`; use `value`.

The three settings that decide what a run can do:

- `cms.store`: `markdown` (posts as files in `blog.markdown_folder`, no account) or `sanity`.
- `seo.source`: `none` (no SEO data; briefs say "demand not measured"), `gsc_csv` (a Search Console export, free) or `manifold` (Search Console, Bing, demand, competitors; some steps cost credits, always estimated first).
- `automation.autonomy`: where a post stops for the person.

  | Autonomy                | Stops at                                                      |
  | ----------------------- | ------------------------------------------------------------- |
  | `checkpoints` (default) | `topic_choice`, `text_approval`, `publish`                    |
  | `hands_on`              | every checkpoint: also `first_party_data` and `images`        |
  | `autopilot`             | none: publishes what passes the final review, within `budget` |

  An older config without `autonomy` uses `automation.mode` and `automation.checkpoints` as they are (look at `content-flow/config.json` itself: the example's default `checkpoints` doesn't count, so an old `mode: autopilot` stays autopilot). For one post or one run, the person can say another level in plain words ("just do it" is autopilot, "check everything with me" is hands-on), name a profile from `automation.profiles`, or say "like last time" (the settings in the last post's `meta.json`).

## 1. No setup yet

If `content-flow/config.json` doesn't exist, nothing else happens until the person picks one of these, in one `AskUserQuestion`:

- **"Set it up first (recommended)"**: about five minutes of questions, then the first post. Every post after that knows the company's voice, readers, evidence and published posts, gets checked facts and a review, and can go out as Markdown or to Sanity, every day if they want.
- **"Just one post now, as Markdown"** and **"Just one post now, as HTML"**: say plainly in their descriptions that without setup the post is a generic first draft (no voice or readers confirmed, no search data, no checked facts, no review against your other posts), so it needs a careful read before it goes anywhere.

Never offer the plugin's example company (Acme Desk, in the templates and `examples/`) as the blog to work on. A folder with no website in it gets the same question; setup then asks for the site.

**One post without setup** (only when the person picked it):

1. The topic: the one they asked for, else ask for it in one question. Ask for the site's URL in the same question if it isn't obvious from the folder; read its home page and one or two key pages for the product and the voice.
2. Write it with the rules of `blog-write` that need no files: a clear stance, a direct answer in the first lines, sections that answer real questions, a short FAQ, a quick summary. Every figure, price or claim about a company you can't confirm on its primary source is left out or written as unconfirmed, never invented. No first-party data, no customer names.
3. One file in the current folder: `<slug>.md` (front matter: `title`, `slug`, `description`, `date`, `draft: true`, `faq`) or `<slug>.html` (one self-contained page with inline CSS, readable on a phone, no external scripts). It opens with a visible notice: "Written without setup: search demand not measured, facts unchecked, no review. Set up the SEO blog skill for posts built on your voice, readers and evidence."
4. The reply repeats the warning in one line and offers setup. Nothing else: no `content-flow/`, no config, no `.env` or `.gitignore` changes, no images, no Manifold or Sanity calls, no publishing.

## 2. With setup

Read the config (with the defaults), run `topic-sync` when the request touches topics or posts, and hand over to the skill in the table above. Each skill follows its own rules; this one adds none. When a step can't run with the current settings (a Manifold step with `seo.source` `none`, a Sanity step with `cms.store` `markdown`), it is skipped with one line saying what it would add and how to turn it on, never a failure.
