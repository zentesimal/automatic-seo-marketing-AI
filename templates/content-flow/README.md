# Content flow

A self-healing blog. Every day it finds what your buyers search for and you don't answer yet, writes and reviews the pieces, keeps what is already published up to date, and leaves for a person only the decisions that need one. It runs inside Claude Code on the computer that holds this repository, and you follow and steer it from **Blog Desk**, an app in the Claude desktop app (Mac or Windows) and on your phone.

- **Set it up:** ask Claude to "set up the content flow" (skill `content-flow-setup`). Every manual action, with its time and cost, is in [SETUP.md](SETUP.md).
- **The whole flow on one page:** [content-flow.png](content-flow.png) (source: `content-flow.mmd`), and each skill's own diagram next to its `SKILL.md`.
- **The control center:** `config.json`, created by setup. It holds only the settings you changed; every other value comes from [config.example.json](config.example.json), where each setting has its default and a description. No skill keeps its own values.
- **Three choices shape everything:** `cms.store` (where posts go: Markdown files in this repository, the default, or Sanity), `seo.source` (where the SEO data comes from: Manifold, a free Search Console CSV export, or none) and `automation.autonomy` (how much it checks with you: `checkpoints`, `autopilot` or `hands_on`).
- **The single source of truth:** [topics.csv](topics.csv), the topic queue. Nobody edits it by hand: the steps and the app write it, and `topic-sync` keeps it in step with the CMS and the live site.

## How a day goes

A scheduled task in the Claude desktop app starts the daily run at `automation.run_at` (skill `content-flow-daily-run`). In order:

1. **Start.** Reads Search Console when `seo.source` gives it (Manifold or the CSV export; free, every day when `search_console_every_day` is on): new gaps become topics, and published pages that lose ground or miss searches are marked to update. Syncs the queue with the CMS and the sitemap. Applies what was done from the phone and the topic requests left in the app.
2. **Take stock.** What waits for you, what is in progress, and how many topics are left in each queue.
3. **After publishing.** For every post that went live since the last run: asks Bing and Google to crawl it and queues links to it from the closest older posts.
4. **Landings.** Not in this version: landing topics the sources find wait in the queue for a person.
5. **Blog.** Up to `posts_per_day` new posts and `blog_updates_per_day` updates of published posts, each through its whole loop: brief, writing, fact check, fields, review, images, final review, upload (a Sanity draft, or a Markdown file with `draft: true`), publish. What doesn't fit today waits for tomorrow. With more than one post a day, `publish_times` spreads them: each new post goes live at its time (the first at the first time, and so on), and a post ready earlier waits as a CMS draft, and the run creates a one-time scheduled task that puts it live at its time. Set the times in Blog Desk, Settings.
6. **Refill.** When the blog queue drops below `min_backlog`, runs the competitor analysis (with Manifold only; paid, within the budget) and ranks the new candidates. On `content_map.refresh_day` it also recalculates the content map.
7. **Commit** locally what the run wrote. It never pushes.
8. **Summary.** A message you can read from the phone, a run record in `runs/`, and a fresh cloud copy for the app.

## You decide how much it asks

- **`automation.autonomy`:** `checkpoints` (recommended) stops to confirm the topic, approve the text and publish; `hands_on` stops at every checkpoint (topic choice, first-party data, text approval, images and publish); `autopilot` asks you nothing: it goes from topic to published post on its own, new posts and updates alike, and spends within the limits in `budget`. Switch it from the app's top bar, or name another level or a saved profile (`automation.profiles`) when you start a run by hand. Older configs with `automation.mode` keep working.
- **Checkpoints don't block the day.** A piece that reaches one waits in "Waiting for you" with its question, and the run moves on to the next piece. You answer in the app, where each question says what Claude needs and its buttons say what happens ("Write it", "Discard the topic", "Approve the spend"…), or in the run's session; the next run carries on from your answer.
- **Paid steps** (Manifold credits, generated images): in human in the loop they ask first while `budget.ask_before_paid_calls` is on ("Don't stop at paid steps" unticked). In autopilot they never ask: they spend on their own up to the limits in `budget`, and anything over a limit doesn't run.
- **Notices always reach you**, whatever the mode: a fact nobody could check, a review below `review.min_score`, a paid step over budget. In autopilot they are notices, not questions: the fact is left out, the post below the minimum isn't published, and the run goes on.
- **How you hear about it:** every run ends with a Claude notification (on the computer and, with Remote Control, on the phone). A run stuck at a permission or a question can't warn about itself: Blog Desk shows that warning wherever you open it.
- **Permissions for the daily run.** Claude Code asks before some actions, and a scheduled run with nobody there stops at the question. The run needs up to three: publishing to the CMS (Sanity store, autopilot), writing the post files outside the repository (`permissions.additionalDirectories`) and Google Drive (when posts are copied there). The publish tasks for `publish_times` are recurring tasks created once at setup, with you there, so the run never has to create one. Allow them with **Allow what the daily run needs** in the app (Settings, Setup, in the desktop app): it shows the exact lines, writes them in `.claude/settings.local.json` when you confirm and can take them back. Without the publishing one, finished posts stay as drafts for you to publish from the app.

## Where topics come from

| Source                                                           | Skill                         | Cost                                               |
| ---------------------------------------------------------------- | ----------------------------- | -------------------------------------------------- |
| Searches you already appear for without a page that answers them | `search-console-gap-analysis` | Free                                               |
| Keywords your competitors rank for and you don't                 | `competitor-keyword-gap`      | Manifold credits                                   |
| Topics a person asks for (chat, the app's request form)          | `human-topic-request`         | One keyword measurement, paid, reused by the brief |
| The weakest cells of the content map                             | `content-map`                 | Free; measuring an unexplored cell is paid         |

`topic-filter-and-rank` keeps only what fits your ICPs and product and ranks each source on its own. Every topic gets a cluster and a stage from the content map.

## What happens to each piece

| Piece                      | How                                                                                                                                                                                                                  | Ends as                                                                                   |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| New blog post              | The loop in `blog/CLAUDE.md`: `topic-overlap-check`, `topic-ai-demand-research`, `blog-write`, `fact-check`, `blog-draft` (fields), `blog-review` (full), `blog-image`, `blog-review` (final), `blog-draft` (upload) | A complete draft (Sanity, or Markdown with `draft: true`), published by you or by the run |
| Update of a published post | `blog-post-update`, with `blog-review` before and after                                                                                                                                                              | A draft of the published post, same slug and URL                                          |
| Links from older posts     | Queued by `blog-post-publish` after a post goes live                                                                                                                                                                 | Small updates of those posts                                                              |

Rules every piece follows: every figure and claim goes through `fact-check` (canonical facts in [facts.csv](facts.csv)); the company's own evidence comes from [first-party.csv](first-party.csv) and is never invented; a post below the review minimum is never published; the store (the CMS or `blog.markdown_folder`) is written once per piece, at the end.

## Blog Desk

One app, the same link on the computer (the Claude desktop app) and the phone ([dashboard/content-flow-desk.html](dashboard/content-flow-desk.html), link in `dashboard.artifact_url`). On the computer it reads and writes these files directly; on the phone and the web it reads a cloud copy and queues what you do there until the computer or the next run applies it.

- **Today:** what waits for you, with the answer buttons; the queues; the last run. If today's run didn't happen or looks stuck, a warning says what to do, and the desktop app (Mac or Windows) sends a notification once you allow it.
- **Read draft:** any post waiting to be published opens as it will look, with its search and sharing fields. You can edit its text and publish it from there, with your own CMS connector (Sanity store; with the Markdown store you read it here and publish by setting `draft: false`, or let the run do it).
- **Read post:** any published post opens the same way, read-only, from its topic.
- **Queues:** every topic by queue, with urgent, discard and reopen, and a form to request a topic.
- **Map:** coverage by cluster and stage, the weakest cells, and a radial view of clusters, internal links, orphan pages and indexing in Google and Bing.
- **Settings:** the setup checklist, the daily essentials, paid steps, and every setting grouped by the part of the flow that uses it.
- **History:** every run and what it did, and what the flow spent this month by provider (Manifold credits by step, OpenAI images, with dollars if `budget.image_price_usd` is set).
- **Evidence:** your first-party data and canonical facts, with forms to add them.

## Files in this folder

| File                             | What it holds                                                                | Written by                               |
| -------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------- |
| `config.json`                    | The settings you changed (defaults in `config.example.json`)                 | You, the app, the setup                  |
| `topics.csv`                     | The topic queue                                                              | The steps, the app, `topic-sync`         |
| `first-party.csv`, `facts.csv`   | Your own evidence and canonical facts                                        | You, the app, `blog-write`, `fact-check` |
| `requests.csv`                   | Topic requests left in the app                                               | The app; the daily run processes them    |
| `pages.csv`, `links.csv`, `map/` | Inventory of live pages, internal links, the weekly content map              | `content-map` and its scripts            |
| `runs/`                          | One record per daily run                                                     | The daily run                            |
| `setup-status.json`              | What the setup checked                                                       | `content-flow-setup`                     |
| `output/`                        | The raw source files (gaps, competitor keywords)                             | The source skills                        |
| `scripts/`                       | `build-map.mjs`, `crawl-links.mjs`, `mirror-docs.mjs` (the app's cloud copy) |                                          |
| `dashboard/`                     | Blog Desk                                                                    |                                          |

## Post files

Each blog post is worked in its own folder inside `blog.posts_folder` (by default `~/blog-desk/posts/<slug>/`: article, fields, review, notes, images), **outside the repository**, so articles and images never weigh on git. The local preview goes in `~/blog-desk/preview/`.

- **Google Drive:** with `blog.drive_upload` on `after_publish`, the daily run copies each post's folder to Google Drive once it's live (skill `post-files`, with the Google Drive connector), into the folder you choose in `blog.drive_folder` (paste its link from Drive; empty, it creates "<app name> posts" in My Drive, after `dashboard.app_name`, "Blog Desk posts" by default).
- **From the CMS** (Sanity store): `post-files` (or Blog Desk, Settings, Post files) downloads the published posts into the folder: the body as `article.md`, the fields and the images. Folders that already hold an article are left alone.
- **In Blog Desk:** Settings, Post files (open the folder, Drive on or off, the Drive folder's link, download everything, copy everything to Drive) and, on each topic, Open files, Upload to Drive or Download from CMS.

## What it never does

- Push, merge, force-push or commit to the main branch.
- Publish without your yes, unless you chose autopilot and allowed it to publish.
- Spend over the budget, or, in human in the loop, spend at all without asking while `ask_before_paid_calls` is on.
- Invent figures, customers, cases or sources.
- Print or copy secrets: the image key lives in `.env`, read only by the image step.

## Not covered yet

- Landing pages: the sources flag them and they wait in the queue for a person.
- CMSs other than Sanity (the Markdown store works with any site that builds from Markdown).
