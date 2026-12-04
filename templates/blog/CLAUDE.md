# Blog workspace

You draft the marketing blog posts of the site in `site.domain`. Settings come from `content-flow/config.json`; a setting missing there takes the default in the plugin's `templates/content-flow/config.example.json` (setup writes only what the person changed). The ones this loop uses: where posts go (`cms.store`, and for Sanity `cms`: project, dataset, document types, Studio), the blog (`blog`: guidelines, context file, posts folder, Markdown folder, language, time zone, internal links, image model), the SEO data source (`seo.source`), how much to ask (`automation.autonomy`) and the product voice (`product`). Never use a value written here instead of the config.

Audience: the readers in `icps.list`. Voice, writing rules and structure: the file in `blog.guidelines_file`. Product context, use cases and positioning: the file in `blog.context_file`.

## Loop

Topics live in `content-flow/topics.csv`, the single source of truth of the content flow (see `content-flow/SETUP.md`). They come from Search Console gaps (with `seo.source` `manifold` or `gsc_csv`), competitor analysis (`manifold` only), the content map and topics a person asks for in the chat (`human-topic-request`). Nobody edits it by hand: `topic-sync` moves each topic's status from what it sees in the store (CMS drafts and published documents, or the Markdown files in `blog.markdown_folder`) and the live sitemap. Everything the workflow produces for a post goes in `<posts_folder>/<slug>/`, with its record in `meta.json`. `<posts_folder>` is `blog.posts_folder`: a folder outside the repository (`~` is the home folder), so working files never go into git. `post-files` copies a post's folder to Google Drive, or downloads posts from the CMS into it.

Flow diagram: `blog/blog-flow.png` (source: `blog-flow.mmd`).

**How much it asks** (`automation.autonomy`):

| Autonomy                | Stops at ⏸                                                                        |
| ----------------------- | --------------------------------------------------------------------------------- |
| `checkpoints` (default) | `topic_choice`, `text_approval`, `publish`                                        |
| `hands_on`              | every ⏸: `topic_choice`, `first_party_data`, `text_approval`, `images`, `publish` |
| `autopilot`             | none                                                                              |

A config made before `autonomy` existed uses `automation.mode` and `automation.checkpoints` as they are (look at `content-flow/config.json` itself: the example's default `checkpoints` doesn't count, so an old `mode: autopilot` stays autopilot). When the person writes a post by hand they can pick another level for that post in plain words ("just do it" is autopilot, "check everything with me" is hands-on), name a profile from `automation.profiles`, or say "like last time" (the level and settings of the last post, from its `meta.json`). A notice (a fact only the person knows, a review below `review.min_score`) always reaches them, whatever the level. In the daily run (`content-flow-daily-run`) a ⏸ never waits in place: the piece goes to `waiting_input` and the question goes in the summary.

**When there is no SEO data** (`seo.source` `none`, or a step that needs Manifold with `gsc_csv`): nothing stops. The brief is written from the topic, the product context and the site, and says "demand not measured" at the top; the review scores the keyword rows against the brief's own terms. Never invent search volumes.

**Local until the upload.** Steps 1 to 8 work only on the files in `<posts_folder>/<slug>/` (`article.md`, `fields.json`, `meta.json`, `images/`, `review.md`). The store is written once, in step 9, with everything ready. Reading the store (authors, topics, other posts) is fine at any step.

1. Pick the topic ⏸ `topic_choice`. Run `topic-sync` first. Take the topic the person names, or the next `pending` topic with destination `blog_new`. Topics with `priority` `urgent` go first; then requests (`human_request`, urgent first), then the Search Console list, then the competitor list, each by `source_rank`. Pass over a topic whose notes say `answer topic_choice: skipped` in the last 30 days: the person turned it down for now. Run `topic-overlap-check` on it: if another post already answers the same question, it becomes an update of that post and you pick the next topic. Set its `status` to `in_progress`, choose the `slug`, store it in the topic, and create `<posts_folder>/<slug>/` with `meta.json` (record the autonomy level used in it).
2. Write ⏸ `first_party_data` → `blog-write`, with the topic as the brief (run `topic-ai-demand-research` first when the topic has no brief yet; without SEO data it writes the brief with "demand not measured"). It uses the approved rows of `content-flow/first-party.csv` and the product context, asks the person for the first-party data it lacks (at most 5 questions, all at once) only when the level stops here, and saves the answers in `first-party.csv`. Otherwise it asks nothing, leaves no markers, and notes in `writing-notes.md` what first-party data would have made the post stronger. Every figure goes through `fact-check`; never invent figures, customers, cases or sources. Skip this step if the person brings a finished article.
3. Fields → `blog-draft` in **pack** mode: every field the post will have besides the body (title, slug, excerpt, SEO title and description, quick summary, FAQ, topics, related articles, author, dates, alts) saved as `fields.json`, with `publishedAt` today or the planned launch date in `notes` (12:00 in `blog.timezone` if no time). Nothing is written to the store.
4. Review → `blog-review` in **full** mode on `article.md` and `fields.json`: the content, AI search readiness and GEO scores, the field check of every mapped field (images pending) and a single fix list, most points first. It applies its fixes and re-checks on its own, up to `review.max_rounds` rounds or until every score reaches `review.min_score` (see Iterating in that skill). If it stops below the minimum or with something blocking, the person is told (at the text approval when the level stops there; otherwise the topic goes to `waiting_input` with a notice).
5. Text approval ⏸ `text_approval`. Run `blog-local-preview`: the person reads the text with every field (SEO title and description, quick summary, FAQ, topics, related articles…), sees the scores and the fixes the review applied (and can undo any), and approves or asks for changes. No images before this.
6. Images → `blog-image` (model in `blog.image_model`, PNG), when `OPENAI_API_KEY` is in `.env`; without it, skip with a notice and go on. In `<posts_folder>/<slug>/images/`: `cover.png` (also the OG) plus 1 or 2 explanatory body images, placed in `article.md`.
7. Image approval ⏸ `images`. Re-run `blog-local-preview`; the person accepts the images or asks for new ones.
8. Final check → `blog-review` in **final** mode on the local files: it re-checks only what changed since the full review, plus the publish checks (cover = OG, alts, no `[OWN DATA]`, `[EXAMPLE]` or `[OBSERVATION]` markers, every figure sourced), and iterates with the same rules.
9. Upload → `blog-draft` in **upload** mode, only when nothing blocks and every score reaches `review.min_score`. With `cms.store` `markdown`: writes `<blog.markdown_folder>/<slug>.md` with `draft: true` and every field in its front matter, and copies the images next to it. With `sanity`: uploads the images and creates the Sanity draft with everything at once, then checks the draft matches the local files and stores `sanity_draft_id`. `topic-sync` moves the topic to `review`.
10. Publish ⏸ `publish`. In `autopilot` (or when the level doesn't stop here) the daily run publishes it itself, without asking: `blog-draft` in publish mode sets `draft: false` and the date (Markdown), or `publish_documents` (Sanity). Otherwise the person publishes it from the panel (`dashboard.app_name`, Blog Desk by default), the CMS editor (`cms.editor_url`), or by asking ("publish <slug>"). A Markdown post goes live when the person's site is built and deployed from that folder (the run only sets `draft: false` and commits locally; it never pushes or deploys); `topic-sync` sees it in the sitemap (or the published document) and sets the topic to `published` with its `page_url`.
11. After publishing → `blog-post-publish`: asks search engines to crawl the post (Bing and Google through Manifold; without it, it only checks the sitemap lists the post) and queues a small update in the closest older posts so they link to it.
12. Files to Drive → `post-files` in **drive** mode, when `blog.drive_upload` is `after_publish`: copies the post's folder to Google Drive.

Updates of published posts (topics with `status` `needs_update` and destination `blog_update`) follow `blog-post-update` instead: it reads the live post (the Markdown file, or the published CMS document), proposes concrete changes with before and after, and saves them as a draft of the published post without touching the slug: a Sanity draft, or, with Markdown, `<posts_folder>/<slug>/update.md` outside the repository (the live file is never edited until the update is published, when `update.md` is copied over it).

By hand, never publish unless the person explicitly asks in that turn: `create_documents` writes drafts, and a Markdown post keeps `draft: true`. Only the daily run publishes on its own, and only when `automation.autonomy` says so. If a live slug changes, keep the old URL working: a Sanity `redirect` from `/blog/old` to `/blog/new`, or, with Markdown, a line in the summary asking the person to add the redirect their site uses.

Notes in `topics.csv` and anything else the panel shows say "the CMS" ("CMS draft", "the CMS editor"), never the CMS vendor's name.

Authors must already exist in the store (a Sanity author document, or `blog.author` style front matter the site already uses: copy it from an existing post). Do not invent an author. Language for public posts: `blog.language`.

## Internal links

When a post touches one of the pages in `blog.internal_links`, link it with a natural anchor in the body. Only link where it fits; do not force links in.

Linking a success story does not make a number citable. Only quote figures that the linked page actually shows.

Do not paste JSON-LD into the CMS or the Markdown body.

## Sanity (only with `cms.store` `sanity`)

MCP server name `Sanity`, URL `https://mcp.sanity.io`. Tools you need: `query_documents`, `create_documents`, `get_document`, and a file upload for images. If they are missing, run `claude mcp add Sanity -t http https://mcp.sanity.io --scope user`, authorize in the browser (the project and dataset in `cms`), and restart.
