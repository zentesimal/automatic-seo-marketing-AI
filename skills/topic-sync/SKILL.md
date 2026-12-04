---
name: topic-sync
description: Keeps content-flow/topics.csv, the single source of truth of the content flow, up to date on its own. Looks at where the work actually happens (the posts in the store: Markdown files in blog.markdown_folder or Sanity drafts and published documents; the live sitemap; the latest Search Console gaps) and moves each topic's status (pending, in_progress, review, published, needs_update) so nobody edits the file by hand. Never proposes topics or changes priorities; it only records documents that already exist. Run it at the start of every content-flow step and on the scheduled runs (the seo-blog skill and the daily run do). Use when asked to "sync the topics", "update the topic statuses", "what's the status of the content", "what got published", or before picking the next topic to write.
---

# Topic sync

`topics.csv` says what will come out, what has come out and what needs an update. People never edit it: they work in their blog (Markdown files or Sanity) and the chat as usual, and this skill reads those places and updates each topic's status.

Flow diagram: `topic-sync.png` (source: `topic-sync.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`. A setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`.

| Setting                                                          | Default                   | What it is                                       |
| ---------------------------------------------------------------- | ------------------------- | ------------------------------------------------ |
| `site.domain`, `site.output_dir`                                 | see config                | The live site and where step 1a leaves its gaps  |
| `site.topics_file`                                               | `content-flow/topics.csv` | The topic queue, the source of truth             |
| `cms.store`                                                      | `markdown`                | Where posts live: Markdown files or Sanity       |
| `blog.markdown_folder`                                           | `content/blog`            | Markdown store: the posts folder                 |
| `cms.project_id`, `cms.dataset`                                  | see config                | Sanity store: where posts and help articles live |
| `cms.blog_document_type`, `cms.help_document_type`               | `post`, `helpArticle`     | Sanity store: document types                     |
| `cms.field_map`                                                  | same names as ours        | Sanity store: the user's field for each field    |
| `advanced.site_paths.blog_path`, `advanced.site_paths.help_path` | `/blog/`, `/help/`        | URL prefixes                                     |

## What it reads

- **Markdown store** (`cms.store` is `markdown`): every `<blog.markdown_folder>/*.md`, its front matter only: `slug` (else the file name), `title`, `draft`, `publishedAt`, `updatedAt`. A file with `draft: true` is a draft; `draft: false` (or no `draft` key) is published, and its last commit time (`git log -1 --format=%cI -- <file>`) stands in for `_updatedAt`. An update waiting to be published is `<blog.posts_folder>/<slug>/update.md` (written by `blog-post-update`): it counts as a draft of that slug, and its disappearance after the live file changed means the update was published. A file whose front matter doesn't parse is named in the summary with its path and skipped.
- **Sanity store** (MCP `query_documents`, read only): for each topic with a `slug`, the draft (`_id` in `drafts.**`) and the published document of that slug, with `_updatedAt` and `publishedAt`. For blog posts, read `slug`, `title` and `publishedAt` through `cms.field_map` (the field it names, `slug.current` for a slug type). If `publishedAt` is mapped to empty, use the document's `_createdAt` for the first publication and say so once in the summary; if `slug` is mapped to empty, stop and ask for it, since nothing can be matched without it.
- **The live sitemap** of `site.domain`, read directly: which URLs exist.
- **The newest `gaps-<domain>-*.csv`** in `output_dir` (step 1a): pages that Search Console shows as weak.

## Status rules

Apply them to every topic, in this order. Change a status only when the evidence says so; otherwise leave it.

| From                                                                             | To             | When                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pending`                                                                        | `in_progress`  | Never here: the step that starts the work sets it and stores the `slug`, and with Sanity the `sanity_draft_id` once there is one                                                                                                                                                                                                                                        |
| `pending`, `in_progress`                                                         | `review`       | A draft exists for its `slug` (a Sanity draft, or a Markdown file with `draft: true`) and no published version is newer than the draft. For update work this is the usual case: the page is live and the draft holds the changes                                                                                                                                        |
| `pending`, `in_progress`, `review` (new content)                                 | `published`    | The page was not live before: a published document now exists for its `slug` (Sanity, or a Markdown file with `draft: false`), or its `page_url` (or `/blog/<slug>`) is in the live sitemap. With the Markdown store, a published file that isn't in the sitemap yet stays `review` with "waiting for the site to deploy" in `notes`. Set `page_url` and `published_at` |
| `needs_update`, `in_progress`, `review` (update work: the page was already live) | `published`    | No draft remains for its `slug` and the published document's `_updatedAt` (Markdown: the file's last commit time with `draft: false`) is on or after `status_changed_at`. Keep the original `published_at` and add the update date to `notes`. A live page alone never counts as a published update                                                                     |
| `review` (new content)                                                           | `pending`      | Its draft no longer exists (the `sanity_draft_id` in Sanity, or `<blog.markdown_folder>/<slug>.md`) and no published document has its `slug`: someone deleted the draft. Clear `sanity_draft_id` (Sanity), keep the `slug`, and add "draft deleted, starts again" with the date to `notes`. Mention it in the summary, so the person can discard the topic instead      |
| `published`                                                                      | `needs_update` | The newest gaps file has a `strengthen_existing` or `modify_existing` row for its `page_url`. Copy that row's `proposal`, `reason` and demand columns onto the topic                                                                                                                                                                                                    |
| any                                                                              | `discarded`    | Never here: the ICP filter or the person in the chat sets it                                                                                                                                                                                                                                                                                                            |
| `waiting_input`                                                                  | (no change)    | Never moved here: it waits for the person's answer. If a draft or a published document appears for it anyway, apply the rules above                                                                                                                                                                                                                                     |

**Keep the queue complete.** `topics.csv` must hold everything that exists, not only what the flow planned:

- **Untracked documents**: a blog post (or, with Sanity, a help article) in the store whose slug no topic has. If a `pending` or `in_progress` topic clearly is that document (same subject, or the planned launch date in its `notes` matches), give it the `slug` (and with Sanity the `sanity_draft_id`) and apply the rules above. Otherwise add a row with `source` = `cms`, `topic_id` = `blog/<slug>`, the document's title as `topic`, `destination` = `blog_new`, `type` = `new_post` and the status the rules give (`review` for a draft, `published` for a published one), and mention it in the summary, flagging any obvious overlap with a pending topic.
- **Topics for a live page** (`needs_update` and the rest) get that page's `slug` and `page_url` filled in when they are missing.

This is the only case where this skill adds rows: it records what already exists, it never proposes new topics.

Whenever a status changes, set `status_changed_at` to today. Never delete rows, never touch `priority`, `source_rank` or `score`, and never move a topic back from `published` to `pending`.

**Landing topics** (`landing_new`, `landing_update`) aren't worked in this version: they wait in the queue for a person. Apply the sitemap rule only (a landing that shows up live becomes `published`); never look for pull requests.

A published topic with no `slug` or `page_url` can't be checked: list it in the summary so the step that worked on it adds the missing key.

## Output

`topics.csv` rewritten in place, same columns and order of rows. In the chat: one line per status change ("blog/ai-support-agent-pricing-models: review → published, live since 2026-10-21"), and the count per status after the sync.
