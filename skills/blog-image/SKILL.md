---
name: blog-image
description: >-
  Generates the blog cover (also used as OG) and 1 to 2 explanatory body images
  with the OpenAI Image API (the model in `blog.image_model`) and saves them in
  <posts_folder>/<slug>/images/. Use when the user asks for a cover, OG image, body
  image, or illustration, and only after the text is approved.
  Do not use Claude image generation.
---

# Blog image (OpenAI)

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

Generate images by calling the OpenAI Image API. Do not use Claude’s built-in image tool.

Read `OPENAI_API_KEY` from `.env`. If it is missing, stop and ask the human to add it; with nobody to ask (`autopilot` or a scheduled run), make no images: the post waits at the image step with a notice that the key is missing, and the run goes on with other work. Never print the key.

## When

Only after the text is approved (blog loop, step 5): `blog-review` in full mode has run on `article.md` and `fields.json`, and the human (or, without that checkpoint, the review rules) accepted the text. If not, stop and say which step is missing. Images are made from the final text, so they match it.

**Paid calls.** If `budget.ask_before_paid_calls` in `content-flow/config.json` is `true`, ask before every call that costs money (each image generated with the OpenAI Image API), saying the estimated cost, and wait for a yes. This applies only in `human_in_the_loop`; with nobody to ask (a scheduled run), the topic waits in `waiting_input` with the question in its notes. In `autopilot` (`automation.autonomy`, or the older `automation.mode`) paid calls never ask: they run on their own up to the limits in `budget`, and a call over its limit doesn't run and goes in the daily summary. If it is `false`, or in `autopilot`, generate without asking up to `budget.images_per_post` images for the post (cover and body images, retries included). One more needs a yes in `human_in_the_loop`; in `autopilot` it isn't generated, and the post goes on with the images it has (a post with no cover waits, with a notice).

## What to make

All files go in `<posts_folder>/<slug>/images/`:

| File         | What                                                        | Final size                                      |
| ------------ | ----------------------------------------------------------- | ----------------------------------------------- |
| `cover.png`  | Cover, also uploaded as OG (one image, same asset for both) | `1536x804` (1.91:1, the usual Open Graph ratio) |
| `body-1.png` | First body image                                            | `1536x864` (16:9)                               |
| `body-2.png` | Second body image, only for long or dense posts             | `1536x864` (16:9)                               |

The size to ask the API for depends on the model: see Model sizes below.

**How many body images:** 1 by default. 2 when the article has more than ~1,200 words, or two separate processes, comparisons or frameworks that each need explaining.

## Reference images

Two kinds, and both are **sent to the image model**, not only looked at:

- **Style references**, when there are any: the images the person put in `blog.image_style_folder` (by default `blog/guidelines/image-style/`). Files named `cover-*` go with the cover, `body-*` with body images, any other image with both (at most 4 per image). They set the look. With none, the look comes from `blog.image_style` alone.
- **Post references**, optional: images the human gives for this post (a product screenshot, a sketch of the diagram, a photo of a whiteboard), saved in `<posts_folder>/<slug>/images/refs/`. They set the content: what the scene or the diagram shows. The human can drop them in the chat at the text approval or the image checkpoint, or give them when requesting the topic. In autopilot, use only those already there.

Look at all of them before writing the prompt, and say in the prompt what each one is for: "Images 1 to 3 are style references: copy their look, not their content. Image 4 is the product screen to draw, simplified, in that style."

## Shared style

Every prompt includes `blog.image_style` from `content-flow/config.json`, word for word.

## Cover

Goal: someone scrolling LinkedIn stops and wants to know more.

- **Title (required):** not the post title. The most striking, shareable idea of the post in 4 to 9 words: a bold claim, a surprising contrast, or a number that is in the article. Large and easy to read at thumbnail size, top left, in the lettering, colours and emphasis that `blog.image_style` and the style references describe (for example one or two key words in the accent colour).
- **Subtitle (optional):** one short line under the title saying what the post covers. Skip it when the title already says it.
- **Scene:** the brand's character or mascot, if `blog.image_style` or the style references have one (otherwise a simple person or object), acting out the post's idea (at a laptop, before and after, climbing steps), with 2 to 4 labeled cards or icons tied to the topic on the right side. Background as `blog.image_style` and the references describe it; keep it simple when they say nothing.
- Keep all text and the character inside the middle 85% of the height, because top and bottom get cropped.
- Never put invented metrics in the image. Numbers only if they are in the article with a source.

Show the human the proposed title and subtitle before generating, only when a person is in the loop (`human_in_the_loop` with the `images` checkpoint on, or run by hand); in `autopilot` or a scheduled run, pick them and go on, and write them in the post's notes.

## Body images

Goal: explain, not decorate. They go with a section of the text and teach its content.

- Format: diagram, flow, before/after comparison, framework, steps, matrix, or annotated example (like a chat with and without context).
- Same palette and lettering as the cover. The brand's character may appear small, as a guide or as the actor in the diagram, never as a staged scene.
- Short title at the top, in the cover's lettering, stating the idea of the image.
- Labels are short (2 to 6 words) and match the words used in the text.
- Each image stands on its own: a reader who only sees the image understands the idea.
- Pick the section where the image explains most: a process, a comparison, or a key number. Never repeat a table that is already in the text.

## Request

With reference images (the usual case), `POST https://api.openai.com/v1/images/edits` as multipart, one `image[]` per reference (style references first, then post references). With none, `POST https://api.openai.com/v1/images/generations` with a JSON body.

| Field           | Value                                                                       |
| --------------- | --------------------------------------------------------------------------- |
| `model`         | `blog.image_model` from `content-flow/config.json`                          |
| `prompt`        | The image prompt, with `blog.image_style` and what each reference is for    |
| `image[]`       | Edits only: each reference file                                             |
| `output_format` | `png`                                                                       |
| `background`    | `opaque`                                                                    |
| `quality`       | `high` unless the human names another value the model accepts (Model sizes) |
| `size`          | From Model sizes. Never `auto`.                                             |
| `n`             | `1`                                                                         |

### Model sizes

| `blog.image_model`                         | `size` to ask for | `quality` values                        | Then                                                       |
| ------------------------------------------ | ----------------- | --------------------------------------- | ---------------------------------------------------------- |
| `gpt-image-2.5-sunburst` (default)         | `1536x864`        | `low`, `medium`, `high`, `xhigh`, `max` | crop the cover to `1536x804`                               |
| `gpt-image-1` and any other or older model | `1536x1024`       | `low`, `medium`, `high`                 | crop the cover to `1536x804` and body images to `1536x864` |

If the API rejects the size or the quality (an error that names it), retry once with the row for older models and say so in the post's notes. A newer model that isn't in the table: try the first row, then the second.

### The call

`IMAGE_MODEL`, `SIZE` and `QUALITY` come from the table above. Add one `-F "image[]=@<file>"` per reference you picked (style references first, then post references); with no references at all, use `generations` instead (below).

```bash
set -a && source .env && set +a
curl -sS https://api.openai.com/v1/images/edits \
  -H "Authorization: Bearer $OPENAI_API_KEY" \
  -F model="$IMAGE_MODEL" \
  --form-string prompt="$(cat /tmp/blog-image-prompt.txt)" \
  -F "image[]=@<first reference file>" \
  -F output_format=png -F background=opaque -F quality="$QUALITY" -F size="$SIZE" -F n=1 \
  | node --input-type=module -e '
import { writeFileSync } from "node:fs";
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const json = JSON.parse(Buffer.concat(chunks).toString("utf8"));
const b64 = json.data?.[0]?.b64_json;
if (!b64) {
  console.error(JSON.stringify(json.error ?? json));
  process.exit(1);
}
const out = process.argv[1];
writeFileSync(out, Buffer.from(b64, "base64"));
console.log(out);
' -- <posts_folder>/<slug>/images/cover.png
```

The reference paths are the files found in the folders above, never names you expect to be there. With no references, `POST https://api.openai.com/v1/images/generations` with the same fields minus `image[]` as a JSON body (`curl -sS ... -H "Content-Type: application/json" -d @/tmp/blog-image-request.json`), and the same Node snippet to save the file. If the edits call fails because the model doesn't take reference images, make the image with `generations` and the prompt alone, and tell the human the references were not used.

Write the prompt to `/tmp/blog-image-prompt.txt` first (for `generations`, the JSON body to `/tmp/blog-image-request.json`) so it is not shell-escaped by hand. Replace the output path with the real one.

Crop to the final sizes (centered), with whichever tool the machine has:

```bash
# macOS (built in)
sips -c 804 1536 <posts_folder>/<slug>/images/cover.png
# Linux, Windows or macOS with ImageMagick
magick <posts_folder>/<slug>/images/cover.png -gravity center -crop 1536x804+0+0 +repage <posts_folder>/<slug>/images/cover.png
```

Body images made at `1536x1024` (older models) crop the same way to `1536x864` (`sips -c 864 1536 …`, or `-crop 1536x864+0+0`). If neither `sips` nor `magick` is there, keep the images uncropped, say so in the post's notes and the summary (the CMS or the site may crop the cover itself), and go on: a missing crop never stops a post.

Open each PNG with Read and check it: text spelled right, nothing cut by the crop, style matches the references. Regenerate if not.

## Place body images in the article

In `<posts_folder>/<slug>/article.md`, add each body image right after the paragraph it explains:

```markdown
![Alt text: one sentence that says what the diagram shows](images/body-1.png)
```

Write the alt like the live ones: describe what the diagram compares or shows, with its labels. Then set `cover_file` and `og_file` (both `images/cover.png`, relative to the post's folder) in `<posts_folder>/<slug>/meta.json`, and run `blog-local-preview`.

Everything stays local: the images leave `<posts_folder>` only with the rest of the post, in the upload step of `blog-draft` (to Sanity, or next to the post in `blog.markdown_folder` with the Markdown store), after the preview and the final review.
