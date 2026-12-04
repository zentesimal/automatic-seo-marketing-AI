---
name: blog-post-publish
description: What happens after a blog post goes live. Asks search engines to crawl it when the SEO data connector (Manifold) is set up (Bing by URL, Google by resubmitting the sitemap, both free), and makes older posts point to it, by queuing in content-flow/topics.csv a small update for the closest published posts (a link in the body and a place in their related articles). Runs once per published post and records it in the topic's notes. Usually run from the daily run or the seo-blog skill. Use after topic-sync marks a post published, or when asked to "index the new post", "get it crawled", "link the new post from older ones" or "what's left after publishing".
---

# Blog post publish

A new post links to older ones, but nothing points to it yet, and search engines may take days to find it. This step closes both gaps, once per post.

Flow diagram: `blog-post-publish.png` (source: `blog-post-publish.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`. A setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`.

| Setting                                          | What it is                                       |
| ------------------------------------------------ | ------------------------------------------------ |
| `site.domain`, `site.topics_file`                | The live site and the topic queue                |
| `cms.store`, `blog.markdown_folder`              | Where the posts live (read only here)            |
| `cms.project_id`, `cms.dataset`, `cms.field_map` | Sanity store: project and the user's fields      |
| `seo.source`                                     | Crawl requests only with `manifold`              |
| `blog.language`, `advanced.site_paths.blog_path` | Language and URL prefix of the blog              |
| `advanced.post_publish.links_from_older_posts`   | How many older posts get a link to each new post |

## Which posts

Run `topic-sync` first. Take every topic with `status` `published` whose `notes` have no `post-publish` line yet and whose `published_at` (or, for an update, the update date in its notes) is at most 14 days old. An older post is never picked up on its own: add the line "<date> post-publish: skipped, published before this step ran" to its notes, unless the person names it.

- `destination` `blog_new`: everything below.
- `destination` `blog_update`: only step 1 (the page changed, so it is worth a recrawl; its links already exist).

## Process

1. **Ask for a crawl** (free), only when `seo.source` is `manifold`. Otherwise skip it and write "crawl not requested (no SEO data connector); search engines find it through the sitemap" in the record below; with `gsc_csv`, suggest once in the summary that the person can request indexing by hand in Search Console (URL Inspection). Find the property of `site.domain` with `console_list_properties`.
   - **Bing**: `console_submit_urls` with the post's `page_url`. If the daily quota is spent, try again on the next run.
   - **Google** has no per-URL API: `console_submit_sitemap` with `engine` `google` and the sitemap that `console_get_sitemaps` lists, once per run however many posts were published.
2. **Choose the older posts that should point to it.** Read the published posts in `blog.language` (title, slug, topics, `relatedArticles`, quick summary): with the Markdown store, the front matter of the files in `blog.markdown_folder` with `draft: false`; with Sanity, through `cms.field_map`, skipping the fields mapped to empty and choosing with the rest. Take the `advanced.post_publish.links_from_older_posts` closest to the new post: the posts it links to and that link to each other, then shared topics, then the same question seen from another angle. Never a post the new one already gets a link from.
3. **Queue the change for each one** in `topics.csv`, as a small update that `blog-post-update` will make:
   - Find the row of that post (`topic_id` `blog/<slug>`, or its `page_url`). If there is none, add one with `source` `cms` and `destination` `blog_update`.
   - Set `status` `needs_update` (if it was `published`), `type` `strengthen_existing`, and add to `proposal`: "Link to <new post URL> from the section about <section>, with a natural anchor; add it to `relatedArticles` (replace the least related if there are already 5)." Leave out the `relatedArticles` part when that field is mapped to empty, and say so once in the summary. If the row already had a proposal, keep it and add this one after it.
   - Add a line to its `notes`: "2026-11-26: link to /blog/<new-slug> queued by blog-post-publish."
4. **Record it** in the new post's `notes`: "2026-11-26 post-publish: Bing requested, Google sitemap resubmitted, links queued from <slug>, <slug>, <slug>." (or "crawl not requested", as step 1 says).

Never edit a published post here: the change goes through `blog-post-update`, its review and its checkpoints like any other update. Link updates are small, so they don't count toward `automation.posts_per_day`.

## In the chat

One line per post: the URL, the crawl requests and their result, and which older posts will link to it.
