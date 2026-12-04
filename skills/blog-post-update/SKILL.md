---
name: blog-post-update
description: The blog update queue of the content flow. Takes a published blog post that content-flow/topics.csv marks as needs_update, pulls the live version from the store (a Markdown file in blog.markdown_folder, or Sanity), and proposes concrete changes with before and after (a quick win on the title, meta and intro; a new section, table or FAQ to cover the searches it misses; or an outdated fact corrected with a source), keeping the rest of the post, its slug and its URL untouched. Applies the accepted changes as a draft of the published post. Usually run from the daily run or the seo-blog skill. Use when asked to "update a post", "refresh an article", "work the update queue", "fix an outdated post", "improve a post that doesn't rank" or for the next blog_update topic.
---

# Blog post update

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

Updates a post that is already live and has search demand. The post already ranks for something, so the rule is to **change only what the topic asks for**: every change is shown with before and after, and the rest of the post stays as it is. The slug and URL never change.

Flow diagram: `blog-post-update.png` (source: `blog-post-update.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`. A setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`. Never use a value written in this file instead of the config.

| Setting                                                                             | What it is                                  |
| ----------------------------------------------------------------------------------- | ------------------------------------------- |
| `site.domain`, `site.topics_file`                                                   | The live site and the topic queue           |
| `cms.store`, `blog.markdown_folder`                                                 | Where the post lives                        |
| `cms.project_id`, `cms.dataset`, `cms.blog_document_type`, `cms.field_map`          | Sanity store: project and the user's fields |
| `product.voice`, `product.terms_to_avoid`, `product.product_terms`, `product.angle` | How new text sounds and what it may say     |
| `advanced.site_paths.blog_path`                                                     | The blog URL prefix                         |

Writing rules: the file in `blog.guidelines_file`.

Every post field below (`title`, `seoTitle`, `excerpt` and the rest) is a front matter key with the Markdown store; with Sanity it is read and written through `cms.field_map`. A field mapped to empty or missing from the schema is skipped: no change is proposed for it, and it is named once in the reply or the run summary. Never add a field the schema doesn't have.

## Process

1. **Pick the topic.** Run `topic-sync` first. Take the topic the person names, or the next topic with `status` `needs_update` and `destination` `blog_update`. Topics with `priority` `urgent` go first, whatever their source; then requests (`human_request`) first, then the Search Console list, then the competitor list, each by `source_rank`. Set its `status` to `in_progress` and `status_changed_at` to today, and fill `slug` from its `topic_id` if empty. Link updates queued by `blog-post-publish` (a link and a related article to a new post) are small: do them alongside, without counting them toward `automation.posts_per_day`.

2. **Pull the live post.** Read the published version of that slug (title, `seoTitle`, `excerpt`, `seoDescription`, `quickSummary`, `body`, `faq`, `updatedAt`): with the Markdown store, `<blog.markdown_folder>/<slug>.md` as committed (`git show HEAD:<file>`); with Sanity, the published document. Write its body as markdown to `<posts_folder>/<slug>/article.md` (create the folder and `meta.json` if missing). If a local `article.md` already exists and differs from the store, the store wins: it is what readers see.

3. **Decide the changes from the topic.** The topic already says what to do (`type`, `reason`, `proposal`) and why (`example_queries`, `impressions`, `avg_position`, `competitor_urls`). Use the example queries as the words to cover; don't run a keyword search.
   - **Quick win** (`modify_existing`, `quick_win`): the title, `seoTitle`, meta description (`excerpt`, `seoDescription`) and the first paragraph, rewritten so they answer the example queries in their own words.
   - **Strengthen** (`strengthen_existing`): what the post misses for those queries, as an H2 with its section, a comparison table, or new FAQ entries, placed where it fits in the current structure. When `competitor_urls` is set, look at what those pages cover that this post doesn't. When the proposal asks for a link from another post, that edit on the other post is one more change in the list.
   - **Outdated** (`modify_existing`, `outdated`): find the outdated sentence and get the current fact through `fact-check`.

   **Every figure, price, date or claim about a company in the new text goes through `fact-check`**: canonical facts first, then the primary source, then one question to the person. If facts stay unresolved, follow `fact-check`: with a person in the loop the topic goes to `waiting_input` with the questions in `notes`; in autopilot the parts that depend on them are left out.

   Write new text in `product.voice`, following the blog guidelines, using only `product.product_terms` for the product and never `product.terms_to_avoid`. Never invent figures, customers or sources. Never change the slug.

4. **Show the change list.** One numbered item per change: where (field or section), **before**, **after**, the source of every fact it states, and which queries it answers or which fact it fixes.

   **Score before and after.** Run `blog-review` in full mode on the live post and on the post with the changes, and show both sets of scores. The scoring is a safety check, not a source of new work: if a rule loses points because of a change, fix that change; failures that were already there and have nothing to do with the changes are listed once under "other findings", not added to the change list.

5. **Save as a draft of the published post.** Apply the accepted changes to `article.md`, then to the store.
   - **Markdown**: the live file is what the site builds, so never edit it here. Write the updated post, with `updatedAt` set to today, to `<posts_folder>/<slug>/update.md` (outside the repository). `topic-sync` treats that file as the draft of the update. Publishing the update means copying it over `<blog.markdown_folder>/<slug>.md` (keeping `publishedAt`).
   - **Sanity**: a draft of the published document: write to `drafts.<published id>` (create it from the published document if it doesn't exist), never patch the published document itself (the live page doesn't change until someone publishes), and set `updatedAt` to today (when it is mapped) so the page tells search engines it was updated. Store `sanity_draft_id` in the topic. `topic-sync` moves it to `review`, and to `published` once the draft is published.

   Add to the topic's `notes` one line with the date and the changes applied ("2026-11-25: new H2 'Which AI agents work with Zendesk?' and comparison table"), so its history stays in `topics.csv`.

6. **Publish, when `automation` says so.** In the daily run with autonomy `autopilot` (`automation.autonomy`, or the older `automation.mode`), or the `publish` checkpoint off, an update whose review after the changes reaches `review.min_score` is published right away without asking (Sanity: `publish_documents` on that draft; Markdown: the update file moved over the live one, committed locally); `topic-sync` then marks it `published`. Below the minimum it stays a draft, with a notice. In `human_in_the_loop` with the `publish` checkpoint on, and whenever the skill is run by hand, it stays a draft for the person to publish (from Blog Desk, Studio, or by moving the update file).

## In the chat

The post and its live URL, why it needed an update (the queries and position), the change list with before and after and their sources, the scores before and after, other findings, what was applied, and where the draft is (the Studio link, or the update file's path).
