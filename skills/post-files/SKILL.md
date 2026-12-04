---
name: post-files
description: Where each blog post's working files live and how they get to Google Drive. Post files (article, fields, review, notes, images) stay outside the repository, in blog.posts_folder. Two modes. Drive: copies a post's folder to Google Drive with the Google Drive connector, one subfolder per post, after it goes live (the daily run does it on its own when blog.drive_upload is after_publish). Download (Sanity store only): brings posts from the CMS into the local folder (article.md from the body, fields.json, meta.json and the images), and optionally on to Drive. Use when asked to "upload the post to Drive", "back up the posts", "download the posts from the CMS", "bring the articles to my computer", "where are the post files", or by the daily run after publishing.
---

# Post files

Post files: `<posts_folder>` is `blog.posts_folder` in `content-flow/config.json`, a folder outside the repository (`~` is the home folder). Never commit post files.

Every post is worked in `<posts_folder>/<slug>/`: `article.md`, `fields.json`, `meta.json`, `review.md`, `writing-notes.md`, `brief.md` and `images/`. Images are heavy, so none of this goes into git: the repository keeps only what coordinates the flow (`content-flow/topics.csv`, the config, the run records). This skill gives those files a second home in Google Drive, and, with the Sanity store, can rebuild them from the CMS. With the Markdown store the finished post (`<blog.markdown_folder>/<slug>.md` and its images) is already in the repository; the working files still live here.

Blog Desk does the same from its Settings (Post files) and from each topic (Open files, Upload to Drive), with the person's own connectors.

## Settings

From `content-flow/config.json` (each setting is `{ "value": ..., "description": ... }`; use `value`; a setting missing there uses the default in the plugin's `templates/content-flow/config.example.json`):

| Setting                                                   | What it decides                                                            |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `blog.posts_folder`                                       | The local folder, one subfolder per slug                                   |
| `blog.drive_upload`                                       | `after_publish`: the daily run uploads each post once it is live; `off`    |
| `blog.drive_folder`                                       | The Drive folder the person chose (its link or id), one subfolder per post |
| `cms.store`                                               | `markdown` or `sanity`; download mode works only with `sanity`             |
| `cms.project_id`, `cms.dataset`, `cms.blog_document_type` | Where the posts live in Sanity (download mode reads them, never writes)    |
| `cms.field_map`                                           | Which field of the user's schema holds each post field                     |
| `dashboard.app_name`                                      | Names the default Drive folder (`<app_name> posts`)                        |
| `blog.language`                                           | Which posts download mode brings                                           |

Tools: the **Google Drive** connector (`search_files`, `create_file`, `trash_file`) and, for download mode, the Sanity connector (`query_documents`). Both free. Never send a file anywhere else.

## Drive mode

Input: one slug (or every post published or updated since the last upload, in the daily run).

1. **The root folder** is the one in `blog.drive_folder`: the person pastes the folder's link (`https://drive.google.com/drive/folders/<id>`) or its id; take the id from it. If the value is there but isn't a folder link, stop and ask the person to paste the link of the folder from Google Drive. Only if it is empty, look for a folder named `<dashboard.app_name> posts` (`Blog Desk posts` by default) in My Drive (`search_files`: `title = '<that name>' and mimeType = 'application/vnd.google-apps.folder' and parentId = 'root' and trashed = false`). If there is none, create it (`create_file` with `title` and `contentMimeType` `application/vnd.google-apps.folder`, no content). Save its link in `blog.drive_folder`. Never move or change the folder the person chose.
2. **The post's folder.** A folder named after the slug inside the root (search, then create if missing), and an `images` folder inside it. Store its id in `meta.json` as `drive_folder_id`.
3. **The files.** Every file in `<posts_folder>/<slug>/` and `images/` (`images/refs/` included), except hidden files. List what the post's Drive folders already hold (`search_files` with `parentId = '<id>' and trashed = false`), then for each local file:
   - not in Drive: upload it with `create_file`: `title` = the file name, `parentId`, `contentMimeType` (`text/markdown`, `application/json`, `image/png`, `image/jpeg`, `image/webp`), `disableConversionToGoogleType` `true`, and `base64Content` as a file reference, `sha256:<hash>:<absolute path>` (the hash from `shasum -a 256`), so the content never passes through the conversation. References only work for files inside the session's scratchpad, not for `<posts_folder>`: first copy the post's folder into the scratchpad (`rsync -a --exclude='.*'`), hash and reference the copies, and delete the copies when the post is done;
   - already in Drive and changed locally since (the local file is newer than the Drive file's `modifiedTime`): move the Drive copy to the trash (`trash_file`) and upload the new one. Unchanged files are left as they are.
4. **Record it.** Add a line to the topic's `notes`: `<date> drive: https://drive.google.com/drive/folders/<post folder id>`. In the chat or the daily summary: the post, the link, how many files were uploaded and how many were already there.

If the Google Drive connector isn't connected, say so (claude.ai Settings, Connectors) and stop: the files stay safe in `<posts_folder>`.

## Download mode (Sanity store only)

With `cms.store` `markdown` there is nothing to download: the published posts are the files in `blog.markdown_folder`. Say so and stop.

Input: every published blog post of the CMS in `blog.language`, or the slugs the person names. With "drafts too", also the drafts.

1. **Read each post** with `query_documents` (`cms.project_id`, `cms.dataset`, type `cms.blog_document_type`): its fields, each read from the field `cms.field_map` gives it, and the names of its author, topics and related articles. A field mapped to empty or missing from the schema is left out of the files and named once in the reply. One answer holds at most 64 KiB, so fetch the body in slices of 20 blocks.
2. **Never overwrite local work.** If `<posts_folder>/<slug>/article.md` already exists, skip that post unless the person asked to refresh it: the local copy may hold work that isn't in the CMS yet.
3. **Write the folder** `<posts_folder>/<slug>/`:
   - `article.md`: the body as markdown. Text blocks by style (`h2` → `##`, `h3` → `###`, `blockquote` → `>`), lists (`-` or `1.`), bold, italics, code and links; images as `![alt](images/body-N.<ext>)`; tables as markdown tables; quotes, callouts and calls to action as quotes or links. Start with the title as `#`.
   - `fields.json`: the fields in the format `blog-draft` writes in pack mode, under our names whatever the user's schema calls them (title, slug, language, excerpt, SEO title and description, quick summary, FAQ, topics, related articles, author, dates, cover and OG alts). Skipped fields are left out, never filled with a guess.
   - `meta.json`: `slug`, `title`, `excerpt`, `live_url` (published posts), `sanity_draft_id` (the document id), `cover_file` and `og_file` (`images/cover.png`), `source` `cms`, `downloaded_at`.
   - `images/`: the cover (`cover.<ext>`), the OG image if it differs (`og.<ext>`) and every body image (`body-N.<ext>`, in body order), downloaded from the CMS image URLs with `curl -sfL -o`.
4. **Then Drive**, if the person asked for it or `blog.drive_upload` is `after_publish`: Drive mode for each downloaded post.

In the chat: how many posts were downloaded, how many were skipped because a local copy exists, how many images, and where (`<posts_folder>`, and the Drive link).
