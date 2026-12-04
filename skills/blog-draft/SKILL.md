---
name: blog-draft
description: >-
  Two moments of a blog post, usually run from the seo-blog skill or the daily
  run. Pack: turns an article (paste, file, Drive text, or
  <posts_folder>/<slug>/article.md) into every field the post needs besides the
  body (title, slug, excerpt, SEO title and description, quickSummary, FAQ,
  topics, related articles, author, dates, alts, plus the keywords) saved
  locally in <posts_folder>/<slug>/fields.json. Upload: once the text, images
  and final review are done, writes the finished post where cms.store says: a
  Markdown file with front matter in blog.markdown_folder (default), or one
  Sanity draft with the body, the SEO pack and the images, and checks it
  matches the local files. Use when the user wants an SEO pack, keywords or SEO
  tags for a post, or to put a finished post in the blog. Never publishes.
---

# Marketing blog draft

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

The post is worked on locally, in `<posts_folder>/<slug>/`, from the first word to the final review. The blog is touched **once**, at the end, with everything ready: text, SEO pack and images. That way there is never a half-finished draft and nothing to keep in sync while the review changes the text.

**Where finished posts go (`cms.store`):**

- `markdown` (the default, no account): one file per post, `<blog.markdown_folder>/<slug>.md`, inside the repository, with every field in YAML front matter and the images in `<blog.markdown_folder>/<slug>/`. Any static site or framework that reads Markdown can build from it.
- `sanity`: one Sanity draft per post through the Sanity MCP.

Settings come from `content-flow/config.json` (a setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`): the CMS (`cms`: store, and for Sanity the project, dataset, document types, Studio, field map), the blog (`blog`: guidelines, context file, posts folder, language, time zone, internal links, image model) and the product voice (`product`). Never use a value written here instead of the config.

- Guidelines: the file in `blog.guidelines_file`
- Full workflow: `blog/CLAUDE.md` in your project (setup copies it from [`templates/blog/CLAUDE.md`](../../templates/blog/CLAUDE.md))
- Sanity MCP setup: "Connecting Sanity" in the [README](../../README.md#connecting-sanity)
- A schema to start from: [`templates/sanity/`](../../templates/sanity/README.md)

**Field map.** `fields.json` always uses the field names below. `cms.field_map` says which field of the user's schema each one is: with Sanity, a field of the post type (a dotted path for a field inside an object, such as `seo.metaTitle`); with Markdown, a front matter key, so a site whose posts say `description` and `date` keeps them (setup proposes the map from the existing posts; with no map, the names below are used as they are). Every read and write of a post field goes through it. A field mapped to empty, or missing from the user's schema, is skipped: not built, not uploaded, not checked, and named once in the reply or the run summary ("skipped, not in your schema: quickSummary, faq"). Never invent a field the schema doesn't have.

## Pack: after writing, before the review

1. Read the article (paste, attached file, Drive text, or `<posts_folder>/<slug>/article.md`). If there is only an idea and no text yet, write it first with `blog-write`.
2. Apply the guidelines (voice, one job, first-party claims, and the "Write for OtterlyAI" section).
3. Build the SEO pack below: **every field besides the body** (with Sanity, every mapped field), so all of them are reviewed before anything is uploaded. Find the author, the topics and the related articles: with Sanity, read them with `query_documents` (read only); with Markdown, from the front matter of the posts in `blog.markdown_folder` (authors and topics already used there; `references` are plain names and slugs, no `_ref`). If no author is known, ask; in autopilot use the author of the most recent post and say so; never invent a person.
4. Save it as `<posts_folder>/<slug>/fields.json` (format below), write `<posts_folder>/<slug>/article.md` if it came from elsewhere, record `title`, `primary_keyword` and `excerpt` in `meta.json`, and set the topic's `slug` in `content-flow/topics.csv`. Show the pack in the reply.

No writes to the blog in this mode. `blog-review`, `blog-image` and `blog-local-preview` all work on these local files.

```json
{
  "title": "",
  "slug": "",
  "language": "en",
  "excerpt": "",
  "seoTitle": "",
  "seoDescription": "",
  "quickSummary": ["", ""],
  "faq": [{ "question": "", "answer": "" }],
  "topics": [{ "_ref": "", "title": "" }],
  "relatedArticles": [{ "_ref": "", "slug": "", "title": "" }],
  "author": { "_ref": "", "name": "" },
  "publishedAt": "",
  "updatedAt": "",
  "coverAlt": "",
  "ogAlt": "",
  "primaryKeyword": "",
  "secondaryKeywords": []
}
```

With Sanity, every key except `primaryKeyword` and `secondaryKeywords` (local only) goes to the field of `cms.blog_document_type` that `cms.field_map` gives it; `coverAlt` and `ogAlt` go to the `alt` of the mapped `coverImage` and `ogImage`. Leave out the keys of skipped fields. `updatedAt` stays empty on a new post. The images and the body are not here: they come from `images/` and `article.md`.

## Upload: after the final review

Only when `blog-review` in final mode says nothing blocks and every score reaches `review.min_score`.

### Markdown store (`cms.store` is `markdown`)

1. Copy `images/cover.png` and each body image to `<blog.markdown_folder>/<slug>/`.
2. Write `<blog.markdown_folder>/<slug>.md`: YAML front matter, then the body from `article.md` with each body image as `![alt](<slug>/<file>.png)` where `article.md` places it. Front matter, in this order, leaving out empty keys, each key renamed through `cms.field_map` when it has an entry:

   ```yaml
   ---
   title: ''
   slug: ''
   language: en
   excerpt: ''
   seoTitle: ''
   seoDescription: ''
   quickSummary: ['', '']
   faq:
     - question: ''
       answer: ''
   topics: ['', '']
   relatedArticles: ['<slug>', '<slug>']
   author: ''
   publishedAt: ''
   updatedAt: ''
   coverImage: <slug>/cover.png
   coverAlt: ''
   ogImage: <slug>/cover.png
   ogAlt: ''
   draft: true
   ---
   ```

   Quote every string value so a `:` never breaks the file. If the site already has posts in that folder with other key names (`description` instead of `seoDescription`, `date` instead of `publishedAt`), follow theirs and say once which keys you mapped.

3. **Check it matches**: read the file back, parse the front matter, and compare it with `fields.json`, every H2, table and image with its alt.
4. Store `markdown_file` (the path) in `meta.json`; the topic needs nothing new, since the file is always `<blog.markdown_folder>/<slug>.md`. `topic-sync` moves the topic to `review`. The post stays `draft: true` until it is published.

**Publishing a Markdown post** (when the person asks, or the daily run publishes on its own under `automation.autonomy`): set `draft: false` and `publishedAt` (or `updatedAt` for an update of a live post) in the front matter. The site goes live when the repository is built and deployed, which happens outside this flow; the run commits locally and says so.

### Sanity store (`cms.store` is `sanity`)

0. **Check the field map** when `cms.field_map_confirmed` isn't `true`: read the schema of `cms.blog_document_type` with `get_schema` and check every mapped field exists there with a matching type (string, slug, text, array, reference, image, datetime, Portable Text). With a person in the loop, show the map with what is missing or different, propose the closest field of their schema for each, and save the answer in `cms.field_map` with `cms.field_map_confirmed` `true`. In autopilot, skip what doesn't match and name it in the run summary; don't change the config.
1. Upload `images/cover.png` and each body image with the Sanity asset upload tool (project and dataset in `cms`). If the tool is missing, stop and ask the human to drag the PNGs into Studio; with nobody to ask (`autopilot` or a scheduled run), don't create the draft: the topic stays `in_progress` with a notice in the summary, and the next run tries again.
2. `create_documents` one draft of type `cms.blog_document_type` with everything at once, each value under its mapped field name: every field of `fields.json` (references as `{_type: "reference", _ref}`, with a `_key` on each array item), `coverImage` and `ogImage` as the **same** cover asset with their alts, and `body` as Portable Text from `article.md` with each body image block (asset and alt) where `article.md` places it. Skipped fields are not sent. Run `get_schema` first if a field is unclear.
3. **Check it matches**: read the draft back and compare it with the local files, field by field, mapped fields only (every mapped key of `fields.json`, both alts, every H2, table and body image with its alt). Run `documents_validate` if available, so Studio shows no errors. Fix any difference on the draft before saying it is done.
4. Store `sanity_draft_id` in `meta.json` and in the topic; `topic-sync` moves the topic to `review`. Give the Studio link (`cms.editor_url`).

Never publish here (no `publish_documents`, no `draft: false`).

If the article is a one-off with no topic in `content-flow/topics.csv`, skip the topics.csv parts.

If the store is `sanity` and the Sanity MCP is missing, still save the SEO pack and point at the Sanity MCP setup above. Do not fake a successful create.

## SEO pack (always show in the reply)

| Field                        | Rules                                                                                                                                                                                                                                               |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primary keyword              | One phrase the reader (`icps`) would type into ChatGPT                                                                                                                                                                                              |
| Secondary                    | 3 to 6 related phrases                                                                                                                                                                                                                              |
| `title`                      | Unique; not a generic listicle                                                                                                                                                                                                                      |
| `slug`                       | Lowercase hyphens; matches title                                                                                                                                                                                                                    |
| `excerpt` / `seoDescription` | Both filled, ≤160 chars (the schema allows 300 for the excerpt), specific, not keyword stuffing                                                                                                                                                     |
| `seoTitle`                   | Good `<title>` or omit if title already is                                                                                                                                                                                                          |
| `coverImage.alt`             | Always print a paste-ready cover alt (guidelines: one sentence, describe the picture)                                                                                                                                                               |
| `ogImage.alt`                | Always print a paste-ready OG alt (same image as the cover, title-shaped)                                                                                                                                                                           |
| Topics                       | Sanity: query `topic` docs; Markdown: the topics already used in the folder. Match 3 (max 5). If none exist, propose them from the guidelines clusters. Do not create topic documents unless asked                                                  |
| `quickSummary`               | Always fill. A list of 2 to 5 lines (the schema's maximum is 5), each one concrete claim with its source, as plain text with no bullets or markdown. Shown as a list at the top of the article. Not a restatement of the excerpt.                   |
| FAQ                          | Always 3 to 6 Q&As, self-contained, no sales language                                                                                                                                                                                               |
| Related articles             | Always fill: up to 5 published posts in the same `language`, never the post itself, most related first (same question from another angle, the next step for the reader, posts this one links to). Read them from the store; never reference a draft |
| Internal links               | Pages in `blog.internal_links`, where they fit                                                                                                                                                                                                      |
| Body                         | At upload: Markdown as written, or for Sanity Portable Text from `article.md`: H2/H3, paragraphs, lists, Quote/Callout/CTA/embed, Table blocks when the source has a grid, and the body images                                                      |

Also set `language` to `blog.language` and `publishedAt` to today (12:00 in `blog.timezone`), or to the planned launch date when the topic's `notes` give one. When the daily run puts the post live at a time from `automation.publish_times`, it sets `publishedAt` to that moment itself, right before publishing. Start the title from the topic's `proposal`; change it if a better one fits.

## Sanity MCP (Sanity store only)

- Project and dataset: `cms.project_id` and `cms.dataset`.
- Pack: only `query_documents` (authors of the type the mapped `author` field references, `author` in the template, matched by the name the user gave; topics of the type the mapped `topics` field references, `topic` in the template). Skip the query when the field is skipped.
- Upload: asset upload, then `create_documents` (a **draft**). Never `publish_documents` unless the user explicitly asks in a later turn, or the daily run publishes on its own (see `automation` in the config).
- Tables in the mapped `body`: `_type: "table"`, `headerRows: 1`, nested `row` → `cells` → `cell` → `value` (array of `block` with span text). Do not paste markdown tables.
