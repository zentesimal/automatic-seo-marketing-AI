---
name: content-flow-setup
description: Puts the content flow to work for a new company and ends with its first post. Copies the workspace into the project, asks four questions in one go (the site, where posts go: Markdown files or Sanity, where SEO data comes from: none, a Search Console export or Manifold, and how much to check with the person), drafts every other setting from the company's own site and shows them in one summary to confirm or change, writes only the changed settings to content-flow/config.json, then writes the first post. After that post it offers "Go daily" (the panel, the daily scheduled task, the publish tasks, the permissions, the Drive copy, the Sanity field map). Records what is done in content-flow/setup-status.json, which the panel's setup checklist reads. Safe to run again: it only asks about what is still missing. Use when someone says "set up the content flow", "set up the blog", "configure the flow for my company", "what's missing in the setup", "finish the setup", "go daily", "reset my setup", or when the seo-blog skill finds no config.
---

# Content flow setup

The goal: a first post in the person's hands at the end of one short conversation, with the least typing: **four questions, then draft and confirm**. Wherever the company's site or the connected tools can answer, propose the value; ask from scratch only what nobody else can know. Everything for running on its own (the panel, the schedule, permissions) waits until after the first post.

This skill belongs to a plugin: its `templates/` folder is two levels up from this skill's folder (`<plugin>/templates/`). `content-flow/config.json` holds **only the settings the person's answers changed** (each as `{ "value": … }` alone: the descriptions stay in the example, so the file is short enough to read); every other setting is read from `<plugin>/templates/content-flow/config.example.json` (each setting is `{ "value": ..., "description": ... }`; write the same shape, `value` and the example's `description`). `content-flow/SETUP.md` lists every manual action and its time.

## Rules

- **One question, then one summary.** Step A is one `AskUserQuestion` (four questions at most, recommended option first). Step B is one summary and one `AskUserQuestion`. Never ask what you can check or draft.
- **Never spend without a yes.** Steps that cost Manifold credits or images say the estimate first, whatever `budget` says.
- **Never write a secret.** The image key goes in `.env` by the person; check that the file and the variable exist, never print or copy the value. No passwords or tokens in chat or in files.
- **Never publish content or merge.** Setup writes the first post as a draft (`draft: true`, or a CMS draft) and stops there.
- **Idempotent.** Read `content-flow/setup-status.json` first and skip what is `done`, unless the person asks to redo it ("reset my setup" redoes Steps A and B). Record every step as you go: `{ "<step id>": { "status": "done" | "skipped" | "todo", "checked_at": "<date>", "note": "" } }`. The step ids are in each step below; the panel reads them.

## Steps

### 0. Workspace (`workspace`)

If `content-flow/` doesn't exist in the project root, copy the plugin's templates into the project, without overwriting anything that is already there:

- `templates/content-flow/` → `content-flow/` (the scripts, the panel in `dashboard/`, `SETUP.md`, `README.md`, the CSV files with their headers), **except** `config.example.json`: create `content-flow/config.json` as `{}` and fill it in the steps below;
- `templates/blog/` → `blog/` (the blog loop in `CLAUDE.md`, `preview.mjs` and the guideline templates in `guidelines/`);
- `templates/.env.example` → `.env.example` at the project root (the person copies it to `.env` and adds their image key, only if they want images).

Then add `.env`, `content-flow/.daily-run.lock` and `content-flow/.mirror/` to the project's `.gitignore`. Record `workspace` as `done`.

If the folder has no website in it and no git repository, say so in one line: the flow needs a git repository (`git init` is enough) to commit its runs.

### A. Four questions, in one `AskUserQuestion`

Before asking, look: read the project (a `package.json`, a site framework, a `content/` or `posts/` folder, a sitemap) and the connectors that answer (a Sanity tool, a Manifold tool). Put what you found in the options' descriptions and make it the recommended option when it fits.

1. **"Which site is the blog for?"** Options: the site found in this repository (its domain, from its config or sitemap), and "Another site" (the person types the URL in Other). Fills `site.domain`.
2. **"Where should finished posts go?"**
   - `Markdown files in this repository (recommended)`: one `.md` per post with front matter, in `content/blog/` (or the folder found). No account needed.
   - `Sanity`: a Sanity draft per post through the Sanity MCP. Needs a Sanity project and one author document.

   Fills `cms.store` (and `blog.markdown_folder` when a different folder was found).

3. **"Where should search data come from?"**
   - `None for now (recommended to start)`: topics come from you and the content map; briefs say "demand not measured". Free.
   - `A Search Console export (free)`: you drop the Performance CSV in `content-flow/gsc-export/`.
   - `Manifold`: Search Console, Bing, keyword and AI-search demand, competitor gaps. Needs a Manifold account; some steps cost credits, always estimated first.

   When a Manifold tool already answers, recommend `Manifold` instead. Fills `seo.source`.

4. **"How much should I check with you?"**
   - `Checkpoints (recommended)`: I stop to confirm the topic, approve the text and publish.
   - `Autopilot`: I ask nothing and publish what passes the review.
   - `Hands-on`: I stop at every step, also for your own data and the images.

   Fills `automation.autonomy` (`checkpoints`, `autopilot`, `hands_on`).

Then check only what the answers need, and record each check:

| Step id          | When       | Check                                                                      | If missing                                                                                        |
| ---------------- | ---------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `cms`            | `sanity`   | The Sanity tools answer (`list_projects`, then the project's datasets)     | SETUP action 5. Meanwhile the first post is written as Markdown, and the upload waits             |
| `manifold`       | `manifold` | A Manifold tool answers (`console_list_properties`)                        | SETUP action 8. Meanwhile use `none`, and say so                                                  |
| `search_console` | `manifold` | A Google property is listed (more than one: ask which, fill `site.domain`) | SETUP action 9                                                                                    |
| `bing`           | `manifold` | A Bing property is listed                                                  | Optional: Bing crawl requests                                                                     |
| `gsc_export`     | `gsc_csv`  | `seo.gsc_export_folder` holds a Queries and a Pages CSV                    | SETUP action 11. The first post doesn't need it: go on, and the gaps run when the files are there |
| `image_key`      | always     | `.env` exists and defines `OPENAI_API_KEY` (the variable name only)        | Optional: posts go out without images, with a notice                                              |

Record the checks that don't apply (`manifold`, `search_console` and `bing` without Manifold, `cms` with Markdown) as `skipped`, with the reason in `note`, so the panel shows them as optional.

### B. One settings summary

Read the company's home page and two or three key pages (product, pricing, about) and the sitemap. Draft every value below, then show them as one short block, one line each: **setting · value · where it came from** (the site, the repository, a connector, the example's default).

| Group       | Settings                                                                                                                                                                    | Step id       |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Site        | `site.brand`, `site.language`, `site.market`, `blog.language`, `blog.timezone` (the computer's)                                                                             | `site`        |
| Product     | `product.description` (one or two sentences), `product.angle`, `product.voice` (one paragraph, from the site's own copy), `product.product_terms`, `product.terms_to_avoid` | `product`     |
| Readers     | one to three ICPs in `icps.list` (roles, kind of company, the problems they search about, a weight)                                                                         | `icps`        |
| Competitors | 5 to 10 in `product.competitors` (`name`, `domain`), closest first                                                                                                          | `competitors` |
| Themes      | 4 to 8 clusters in `content_map.clusters` (id, name, pillar URL, one line of what belongs), from the sitemap's sections and the product's use cases                         | `clusters`    |
| Links       | `blog.internal_links`: product, use case and success story pages from the sitemap                                                                                           | `site`        |
| Daily       | `automation.posts_per_day` 1, `automation.blog_updates_per_day` 2, `automation.run_at` 09:00, `automation.run_timezone` (the computer's); used only after Go daily          | (none)        |

Leave out `product.citable_customers` unless the site names customers publicly; then list them as a proposal the person must confirm.

Then one `AskUserQuestion`, **"Use these settings?"**:

- `Looks right (recommended)`: write them.
- `Change a few things`: one `AskUserQuestion` (multiSelect), "What do you want to change?" with the groups above; ask only those, in one more message, and show the final values in one line.
- `Ask me everything`: go through the groups one message at a time, each with the draft as the proposed answer.

Write to `content-flow/config.json` only the values that differ from `config.example.json`, plus the four answers from Step A. Record `site`, `product`, `icps`, `competitors` and `clusters` as `done`.

Then draft `blog/guidelines/guidelines.md` and `blog/guidelines/context.md` from the voice, the angle and the product (the guidelines' structure: voice, writing rules, data and sources, structure), save them over the templates, and say in one line that the person can read and edit them (`guidelines`). If an image key exists, draft `blog.image_style` from the site's look and say the person can drop 2 to 4 example images in `blog.image_style_folder` (`images`, `todo` until they do).

With `markdown`: if `blog.markdown_folder` already holds posts, read the front matter of two or three of them. The flow writes `blog-draft`'s field names (`title`, `slug`, `excerpt`, `seoTitle`, `seoDescription`, `publishedAt`, `draft`, …); when the site's posts use other keys for the same thing (`description`, `date`, `tags`), propose `cms.field_map` entries for the keys that differ (for example `seoDescription` → `description`, `publishedAt` → `date`) as one line of the summary, write them with the other confirmed values, and set `cms.field_map_confirmed` to `true`. Keys with no match stay as the flow names them. Never rename keys in existing posts.

With `sanity`: read the project, dataset, blog post type and editor URL from the CMS and write them to `cms`; list the authors (at least one must exist; never create one). The field map waits for Go daily: until it is confirmed, the upload uses the example's default field names and skips fields the schema doesn't have, naming them.

### C. The first post (`first_post`)

Ask for nothing more. Pick the topic:

- the one the person named when they asked for setup, if any;
- else, with `manifold` or a Search Console export, run `search-console-gap-analysis`, `topic-filter-and-rank` and `topic-sync` (free) and take the top topic;
- else propose three topics from the clusters and the ICPs' problems in one `AskUserQuestion` (Other takes a typed topic), and save the choice through `human-topic-request` (free without Manifold).

Then run the blog loop in `blog/CLAUDE.md` for that one post at the autonomy the person chose, up to the upload: it ends as `<blog.markdown_folder>/<slug>.md` with `draft: true`, or as a Sanity draft. Even in autopilot, the first post is never published by setup: it is the person's first look at the quality, and publishing it is one sentence away ("publish it"). Show where it is, the review scores, and the local preview path. Record `first_post` as `done` with the slug in `note`.

### D. Go daily (offered, never forced)

After the first post, offer in one `AskUserQuestion`: **"Want it to run every day on its own?"** `Set it up now` / `Not now` (record the steps below as `todo`; "go daily" later picks up here). It needs the Claude desktop app; in the CLI, say so and stop here.

- **Facts and evidence** (`facts`, `first_party`): offer to add the company's key facts to `facts.csv` and 5 to 10 rows of its own evidence to `first-party.csv`, drafted from the site for the person to approve. Both can be added later in the panel (Evidence tab).
- **Sanity field map** (only with `sanity`; `cms` note): read the blog post type with `get_schema` and propose which of its fields holds each field the flow writes (title, slug, excerpt, SEO fields, quick summary, FAQ, topics, related articles, author, dates, cover and OG images, body). Fields their schema lacks stay empty and are skipped. With no blog schema yet, point at the plugin's `templates/sanity/` (README there). When the person confirms, write `cms.field_map` and set `cms.field_map_confirmed` to `true`.
- **Post files and Drive**: `blog.posts_folder` (default `~/blog-desk/posts`, outside the repository). Ask whether to copy each post to Google Drive after it's published (`blog.drive_upload`); if yes, check the Google Drive connector answers and ask for the link of the Drive folder (`blog.drive_folder`). Without one, the first upload creates "<dashboard.app_name> posts" in My Drive. With Sanity and existing posts, offer to download them (`post-files`, download mode).
- **The panel** (`panel`): ask what to call it (`dashboard.app_name`, default "Blog Desk"). Publish `content-flow/dashboard/content-flow-desk.html` with the `desktop` and `db` capabilities, save its link in `dashboard.artifact_url`, and tell the person to open it in the Claude desktop app and choose **Install as app**, then **Connect** with the repository folder.
- **The daily scheduled task** (`scheduled_task`): create it at `automation.run_at` (cron in local time) with the prompt "In `<repository root>`, run the `content-flow-daily-run` skill in Run mode." Say which permission mode it was saved in: it must let the run read and write files, run git and use the tools it needs without asking.
- **The publish tasks** (`publish_tasks`, only when `automation.publish_times` has times): ask for the times if the person wants posts to go live at set hours (empty: as soon as they are ready). Create one recurring task per time later than `run_at`, as `content-flow-daily-run` says under Setup (taskId `content-flow-publish-<HHMM>`, cron `<MM> <HH> * * *`, the Publish prompt). Create them here, with the person in the session: the Claude app does not let an unattended scheduled run create tasks, whatever `permissions.allow` says, so the daily run only checks they exist.
- **Permissions** (`publish_permission`, `drive_permission`): a scheduled run stops at the first permission prompt. Collect the exact lines it needs and save them in `setup-status.json`, then show them:
  - the working folder (`blog.posts_folder`'s parent, by default `~/blog-desk`) for `permissions.additionalDirectories`;
  - with `sanity` and autopilot (or a level that doesn't stop at `publish`): the Sanity connector's publish tool, as found in this session (`mcp__<id>__publish_documents`), as `rule` in `publish_permission`;
  - with Drive: the Google Drive connector's `search_files`, `create_file` and `trash_file` tools (`mcp__<id>__<tool>`), as `rules` in `drive_permission`.

  Never add them yourself: the person does, by hand in `.claude/settings.local.json` (personal, never committed), or with **Allow what the daily run needs** in the panel (Settings, Setup), which shows the exact lines, writes them after they confirm and can take them back. Say plainly that any session in this project can then use them without asking.

- **First data** (`first_data`): so the panel isn't empty, run `topic-sync` and `content-map` (free), plus `search-console-gap-analysis` and `topic-filter-and-rank` when `seo.source` isn't `none` and they didn't run in Step C. Offer `competitor-keyword-gap` with its estimate (Manifold only). Then refresh the cloud copy (`node content-flow/scripts/mirror-docs.mjs --source setup` and an `ArtifactData` batch, as the daily run does).

### E. Close

Show the checklist: every step with done, skipped or todo, and for each todo what the person does next (the SETUP action number). Record `landings` as `skipped` (this version works the blog only). Commit `content-flow/`, `blog/`, `.gitignore`, `.env.example` and, with Markdown, the first post's file and images, on the current branch (never push or merge; with Markdown the post stays `draft: true`).
