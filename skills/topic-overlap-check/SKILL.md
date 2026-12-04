---
name: topic-overlap-check
description: Before writing a new blog post, checks that no other post already answers the same question, live, in a draft (a Markdown file with draft: true or a Sanity draft) or in progress in content-flow/topics.csv. When one does, the topic becomes an update of that post instead of a second post that would compete with it in search. Free, read only except topics.csv. Usually run from the seo-blog skill or the daily run, at the start of the blog loop. Use at the start of the blog loop, before picking a topic to write, or when asked "do we already have a post on this", "is this a duplicate", "check overlap" or "cannibalization".
---

# Topic overlap check

The sources check for an existing page when a topic enters the queue, by slug and title. Weeks later, other posts may have been written, and a slug says little about the question a post answers. This check runs right before writing, on the topic about to be written.

## Settings

From `content-flow/config.json` (a missing setting uses the default in the plugin's `templates/content-flow/config.example.json`): `site.topics_file`, `cms` (read only; `cms.store` says where the posts are), `blog.markdown_folder`, `blog.language`, `advanced.site_paths.blog_path`, and the `automation` mode and checkpoints.

## Process

1. **Gather the candidates**: the published posts and drafts in `blog.language` (title, slug, excerpt, quick summary, H2s): with the Markdown store, the files in `blog.markdown_folder` (front matter and H2s); with Sanity, its posts and drafts; with either, the posts in the live sitemap under `advanced.site_paths.blog_path` that neither has (read their page title and H2s), and the topics in `topics.csv` with `status` `in_progress`, `review` or `waiting_input`.
2. **Compare questions, not words.** For each candidate, decide whether it answers the same question for the same reader as the topic (`topic`, `proposal`, `primary_term`, `example_queries`). Sharing a term is not an overlap; answering the same question is. Keep at most the 3 closest, with one sentence each on what they share.
3. **Decide:**
   - **No overlap**: say so in one line and go on.
   - **A live post answers it**: the topic becomes an update of that post. Set `destination` `blog_update`, `type` `strengthen_existing`, `status` `needs_update`, `slug` and `page_url` of that post, and rewrite `proposal` as what that post should add to cover the topic's angle and queries. Add a note with the date and the reason. Then pick the next topic.
   - **A draft or a topic in progress answers it**: don't write it now. Leave the topic `pending` with a note ("2026-11-26: overlaps with blog/<slug>, in review; check after it is published") and pick the next one.
   - **Partial overlap** (same subject, different question): write it, and give the writer the overlapping posts, so the new one links to them and doesn't repeat them.
4. **With a person** (checkpoint `topic_choice` on, or run by hand), show the overlap and the proposed decision and let them choose: update the existing post, write it with a different angle, or skip it. In autopilot, apply the decision above and list it in the daily summary.

Never discard a topic here and never delete rows.
