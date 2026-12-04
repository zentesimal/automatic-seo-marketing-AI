---
name: blog-local-preview
description: >-
  Builds a local HTML preview of blog drafts and their images from
  content-flow/topics.csv and <posts_folder>/<slug>/. Use when the user wants to review a draft,
  check images, or see the status of every blog topic.
---

# Local preview

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

From the repo root:

```bash
node blog/preview.mjs
python3 -m http.server 4321 --directory "$(dirname <posts_folder>)"
```

No Python? Any static server works, for example `npx serve -l 4321 "$(dirname <posts_folder>)"`.

Tell the human to open `http://127.0.0.1:4321/preview/index.html`. The preview is written to a `preview` folder next to `<posts_folder>` (with the default, `~/blog-desk/preview/`), and Blog Desk opens it from each topic.

The index lists every blog topic in `content-flow/topics.csv` (destination `blog_new` or `blog_update`) with its status and source; the title comes from `<posts_folder>/<slug>/meta.json` once it exists, else the topic. Run `topic-sync` first so the statuses are current. Each slug with an `article.md` has `preview/<slug>.html` next to the posts folder, showing the markdown, the cover from `images/cover.png` and the body images.

Re-run `node blog/preview.mjs` after a draft or image change. Restart the Python server only if it is not already running.
