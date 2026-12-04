---
name: content-flow-daily-run
description: The orchestrator of the content flow. Runs once a day from a scheduled task (or by hand) and decides the order of the other steps from the automation section of content-flow/config.json: keep topics.csv in sync, index what got published, work the day's blog pieces up to their checkpoints, refill the topic queue when it runs low, commit locally and leave one daily summary. At the checkpoints autonomy level it stops where that level says and asks everything in one message; in autopilot it goes to published on its own. It is the only block that calls the others. Use when the scheduled daily run starts, or when asked to "run the daily run", "run the content flow", "what would today's run do" (plan only) or "continue the daily run".
---

# Content flow daily run

Every other step of the content flow works alone, reads and writes its own files, and never calls another step. This skill is the one exception: it decides **what runs, in what order and how much**, from `automation` in `content-flow/config.json`. It adds no rules of its own to the steps: each step still follows its own skill.

Flow diagram: `content-flow-daily-run.png` (source: `content-flow-daily-run.mmd`) in this same folder.

## Settings

All settings live in `content-flow/config.json` (project root). Each setting is `{ "value": ..., "description": ... }`; use `value`. A setting missing from it takes the default in the plugin's `templates/content-flow/config.example.json` (setup writes only what the person changed).

| Setting                                        | What it decides                                                                                |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `automation.autonomy`                          | `checkpoints`, `autopilot` or `hands_on` (see Autonomy below)                                  |
| `automation.profiles`                          | Saved setups a run started by hand can name                                                    |
| `automation.mode`                              | Legacy: used only when `autonomy` is not set (`human_in_the_loop` or `autopilot`)              |
| `automation.checkpoints`                       | Which stops are on: topic choice, first-party data, text, images, publish                      |
| `automation.posts_per_day`                     | New blog posts started per run                                                                 |
| `automation.publish_times`                     | When each day's new posts go live (first post at the first time, and so on); empty: when ready |
| `automation.blog_updates_per_day`              | Updates of published blog posts worked per run (default 2); the rest waits in the queue        |
| `automation.search_console_every_day`          | Read Search Console at the start of every run (free), not only when the queue runs low         |
| `automation.min_backlog`                       | Topics that must wait in the blog queues; below it, refill from competitors                    |
| `automation.run_at`, `automation.run_timezone` | When the scheduled task starts (set in the task, see Setup)                                    |
| `seo.source`                                   | `manifold`, `gsc_csv` or `none`: which SEO steps can run (see SEO data below)                  |
| `cms.store`                                    | `markdown` (posts as files in `blog.markdown_folder`) or `sanity` (CMS drafts)                 |
| `budget`                                       | Whether paid steps ask first (human in the loop only), and what each may spend without asking  |
| `review`                                       | The minimum score and rounds every piece must pass                                             |

## Autonomy

`automation.autonomy` decides where the run stops for the person. It maps onto the older settings, which every step still reads:

| Autonomy                | Runs as             | Checkpoints that stop                                            |
| ----------------------- | ------------------- | ---------------------------------------------------------------- |
| `checkpoints` (default) | `human_in_the_loop` | topic choice, text approval, publish                             |
| `hands_on`              | `human_in_the_loop` | every checkpoint: topic, first-party data, text, images, publish |
| `autopilot`             | `autopilot`         | none                                                             |

When `autonomy` is set in `content-flow/config.json` itself (the example's default doesn't count) it wins over `automation.mode` and the `checkpoints` values; when it isn't (an older config), use `mode` and `checkpoints` as they are. Below, "human in the loop" means `checkpoints` or `hands_on`, and "a checkpoint that is on" means one the level stops at.

## SEO data and where posts go

- `seo.source` `manifold`: every step runs as written.
- `seo.source` `gsc_csv`: `search-console-gap-analysis` reads the newest export in `seo.gsc_export_folder` (free). Steps that need Manifold (`competitor-keyword-gap`, demand measurement in `topic-ai-demand-research` and `human-topic-request`, crawl requests in `blog-post-publish`, URL inspection in `content-map`) are skipped: each skill says what it does instead, and the summary names what was skipped once, not every day.
- `seo.source` `none`: as `gsc_csv`, and `search-console-gap-analysis` is skipped too. Topics come from people (`human-topic-request`, `requests.csv`) and the content map. Briefs say "demand not measured".
- `cms.store` `markdown`: a post's draft is its file in `blog.markdown_folder` with `draft: true`, written by `blog-draft`; publishing sets `draft: false` and the publish date (`blog-draft`, publish mode), and the post goes live when the person's site is built and deployed from that folder: the run only commits locally and never pushes, so the summary says the post is ready to deploy. An update of a live post is written to `<posts_folder>/<slug>/update.md` and copied over the live file when it is published (`blog-post-update`). There is no publish permission to allow.
- `cms.store` `sanity`: CMS drafts and `publish_documents`, as written below.

## Modes of this skill

- **Run** (default, what the scheduled task does): everything below.
- **Plan only** ("what would today's run do", "dry run"): steps 1 and 2 read only, then list what steps 3 to 7 would do (which topics, which skills, estimated credits) without writing anything, calling a paid tool or touching Sanity.
- **Continue** (the person answers a checkpoint in the run's session): go on from where each piece stopped, with the answers given.
- **Publish** ("publish what is due", and the daily publish task of each time in `automation.publish_times` after `run_at`, see Publish times): puts live the new posts that are waiting for their time. See Publish below.
- **Check** ("check the daily run"): read only. If today has no run record and there is no lock, or the lock is more than 3 hours old, tell the person with one notification (below) saying which, and what to do: open Claude, Scheduled, and answer or allow what today's run is waiting for; or keep the computer on and Claude open at `run_at`. If today's run finished, do nothing and send nothing.

## Ground rules

- **Work in the repository root** on the branch that is checked out. If it is the main branch, stop and tell the person: the run never commits to main.
- **Never push, never merge, never force-push.** Everything the run writes stays in local commits on the checked-out branch.
- **Run to the end, whatever happens.** Nobody watches a scheduled run. Every step either finishes, or leaves a notice and lets the run go on: a denied tool, a connector error, a spend limit or a missing key becomes a notice on the piece it affects, never a question that holds the run. The run always reaches the commit, the run record and the summary. Its last message never asks a question or waits for an answer: what needs the person goes in the summary as "Waiting for you", and the next run or the panel picks up their answer.
- **Helpers never publish.** When the run hands a piece to a helper agent, the helper works only on local files and CMS **drafts** (`drafts.<id>`, never the published document) and never calls `publish_documents`; the run itself publishes, from its own session, once the helper is done. Every helper prompt also says: iterate `blog-review` up to `review.max_rounds`; in autopilot, ask nothing and turn every open decision into a notice.
- **Autopilot never asks.** In `autopilot` the run asks the person nothing, not even when they are in the session: no checkpoint, no paid step, no publish. It decides with the rules of each skill, does it, and reports it in the summary. The only things that stop a piece are quality guards, and they don't ask either: a review below `review.min_score` isn't published, a fact nobody can check is left out (`fact-check`), and a paid call over its `budget` limit doesn't run. Each goes in the summary as a notice.
- **Publishing follows `automation`** and nothing else: in `autopilot`, or with the `publish` checkpoint off, a piece that passed its final review is published by the run itself with `publish_documents`, new posts and updates of published posts alike (the update's draft of the published post is what gets published). Otherwise it stays a draft (a CMS draft, or a Markdown file with `draft: true`) and waits for the person. New posts go live at their time in `automation.publish_times` (see Publish times); updates go live as soon as they are ready. With `cms.store` `sanity`, if Claude Code blocks `publish_documents` (no permission rule), the piece stays a draft and the summary says how to allow it (the plugin README, "Publishing on its own").
- **Spend within `budget`.** A paid step that would cost more than its budget does not run: it goes into the summary as a notice. In `autopilot`, paid steps within budget run without asking, whatever `budget.ask_before_paid_calls` says. In `human_in_the_loop` with `budget.ask_before_paid_calls` `true`, every paid step asks first: when the person is in the session, ask there with the estimate and wait; when nobody is (the scheduled run at `run_at`), that piece waits in `waiting_input` and the question goes in the summary, while the free work goes on.
- **One-off overrides.** When the person launches a run by hand they can change `autonomy` (in plain words: "just do it" is autopilot, "check everything with me" is hands-on), `posts_per_day` or `blog_updates_per_day` for that run only, or name a profile from `automation.profiles` (a profile named `default` applies by itself); say so in the summary.
- **Lock while working.** At the start write `content-flow/.daily-run.lock` (one line: the start time) and delete it when the run stops, at a checkpoint or at the end; Continue writes it again while it works. The dashboard reads it and stays read-only meanwhile. A lock older than 6 hours is stale: delete it and go on.
- **Say "the CMS", not its brand.** Text the person reads in Blog Desk (topic notes, the run record, the summary) names the CMS generically ("CMS draft", "the CMS editor"), never the vendor, so the flow reads the same with any CMS. Links keep their real address.
- **Leave the person's work alone.** Commit only the files this run wrote. If a flow data file (the files listed in step 7: `topics.csv`, the other CSVs, `runs/`, `map/`, `output/`) has uncommitted changes the run did not make (a session by hand the day before), don't stop: commit them first, as they are, in their own commit (`Changes left uncommitted before the daily run`), say so in the summary, and go on. Any other uncommitted change (a skill, the guidelines, a `.env`, code, anything outside those files) is the person's: never stage or commit it, leave it in the working tree as it is, don't mention it, and go on. Stop only if a flow file is broken (a CSV that doesn't parse, a merge conflict), and then write the run record with the problem as a notice before stopping.

## Run

### 1. Start

Read `content-flow/config.json`. Check the branch (ground rules). Write the lock.

If `automation.search_console_every_day` is `true` and `seo.source` is not `none`, read Search Console first (through Manifold, or the newest export with `gsc_csv`), so today's work starts from today's data: run `search-console-gap-analysis` (free), then `topic-filter-and-rank` to merge its candidates into `topics.csv` (free). New gaps become topics, and the fresh gaps file lets `topic-sync` mark the published pages that lose ground or miss searches as `needs_update` the same day. When a source step reports `skipped` (no Search Console export yet, Manifold not connected), it writes no CSV: `topic-filter-and-rank` has nothing new to merge, and the run goes on.

Then run `topic-sync`.

Then take what was queued from the phone, when `dashboard.artifact_url` is set: read the artifact's `actions` collection with `ArtifactData` (`query`, where `status` == `pending`) and apply each to the files, as the desktop app would. `topic`: set the fields in `payload.change` on the topic `payload.topic_id` and add "<date> dashboard: <payload.note> (from the phone)" to its notes. `append`: add `payload.row` to the file `payload.rel` (columns `payload.header`). `fp_approved`: set `approved` (`yes` or `no`) on that first-party row. Mark each one `applied` with `applied_at`, or `failed` with `error`, by `update` pinned to the version you read.

Then take the topic requests left in the dashboard: every row of `content-flow/requests.csv` (columns `request_id,requested_at,topic,notes,priority,status`) with `status` `new` goes through `human-topic-request` with its `topic`, `notes` and `priority` as the person's words; set the row to `done` (or `skipped`, with why in `notes`). A paid keyword check asks first, as `budget` says.

### 2. Take stock

From `content-flow/topics.csv`, count and list:

- **Waiting for the person**: topics in `waiting_input`. Their `notes` say why (a fact, a review below the minimum, or a checkpoint of an earlier run with the date and what it asks). They are not touched today unless the answer is already there (see Continue).
- **In progress**: topics in `in_progress` that no session is working on (left by a run that stopped). Pick them up first in step 5, from the step their folder shows they reached.
- **Answered from Blog Desk**: a topic whose last note is `<date> dashboard: answer <checkpoint>: …` (the person answered in the app, on the Mac or the phone, and it moved to `in_progress`). That note is the answer to that checkpoint: `approved` (with an optional angle or limit after it), `changes: <what to change>`, the data or the fact itself (save first-party data in `site.first_party_file` and facts through `fact-check`), or `skipped` (the topic is back in `pending`; see the topic choice). Treat it as Continue does: apply it and carry the piece on from the step after that checkpoint, first in step 5.
- **Blog backlog**: topics in `pending` (destination `blog_new`) plus `needs_update` (destination `blog_update`).
- **Landing topics**: `landing_new` and `landing_update` topics that the sources found. This version doesn't work them (blog only): they wait in the queue for a person, and the summary says how many there are.

### 3. After publishing

First, posts whose time has passed and that are still waiting (the publish task didn't run, for example because the computer was off): put them live now, as Publish does.

Run `blog-post-publish` for every `published` topic with no `post-publish` line in its notes: posts the person published from Blog Desk or the CMS editor since the last run get their crawl requests and their links from older posts queued. Free.

Then, when `blog.drive_upload` is `after_publish`, run `post-files` in **drive** mode for every post published or updated since the last run (its notes have no `drive:` line dated on or after its last publish): its folder is copied to Google Drive. Free.

### 4. Landings

Not in this version: landing topics stay in the queue for a person to act on (step 2 counts them). Go on to step 5.

### 5. Blog pieces

How many, in two lines of work with their own limits:

- **New posts** (`blog_new`): `automation.posts_per_day`.
- **Updates of published posts** (`blog_update`): `automation.blog_updates_per_day`. Link updates queued by `blog-post-publish` don't count: do all of them, they are small.

What doesn't fit today's limits stays in the queue for the next run. In `human_in_the_loop`, start fewer pieces in a line when earlier ones of that line are still waiting on a checkpoint, so work doesn't pile up: pieces started = that line's limit minus its pieces waiting on a checkpoint, never below 0.

Which, in each line: in-progress pieces from step 2 first; then `urgent` topics; then human requests; then the rest, by the order each loop gives (`blog/CLAUDE.md` for new posts, `blog-post-update` for updates).

How: each piece follows its own loop, step by step:

- `blog_new`: the loop in `blog/CLAUDE.md`, steps 1 to 11.
- `blog_update`: `blog-post-update`, with `blog-review` before and after.

**Finish what you start.** A piece goes through every step of its loop, its reviews included (`blog-review` before and after an update, the full and final review of a new post). The run never leaves a piece as a draft because it skipped a review it could run itself: in autopilot, or with the `publish` checkpoint off, a piece that passed its final review is published by the run (`publish_documents`), new posts and updates alike, and then goes through `blog-post-publish` in the same run. A new post goes live at its time (Publish times below); one that has to wait stays a ready CMS draft until then.

**Publish times.** When `automation.publish_times` has times and the run publishes on its own, every new post that passed its final review gets a time: the k-th new post of the day (counting the ones already published or waiting today, in today's run records) gets the k-th time, and any beyond the last time get the last one. If that time has passed, put it live now. If not, it waits: write `publish_at` (the time as ISO 8601 with its offset, in `automation.run_timezone`) in its `meta.json`, add to its notes `<date> scheduled: goes live at <HH:MM>`, leave the topic in `review`, and list it in the run record under `scheduled`. The run never creates scheduled tasks: the Claude app refuses to let an unattended scheduled run create one, whatever the permissions say. What puts the post live is the **daily publish task** of its time (see Setup), a recurring task with taskId `content-flow-publish-<HHMM>` that runs Publish mode every day and does nothing when no post is due. Check it exists and is enabled with `list_scheduled_tasks` (read only) and write its ID in the post's `scheduled` entry (`task`). If it is missing or disabled, the post still waits as a ready draft: say in the summary that it goes live with the next daily run (step 3) unless the person publishes it before, and that the person must create that task once from a session they are in (setup's Go daily step, or by asking for it). Whenever the run puts a new post live, set its publish date to the moment it goes live (its time, or now) right before publishing (`publishedAt` in the CMS draft, or the front matter date in Markdown), so the blog shows the posts in the order they went out. Steps 11 and 12 of its loop (`blog-post-publish`, `post-files`) run when it goes live. Empty `publish_times`: every post goes live as soon as it is ready.

**A paid step that needs a yes** (`budget.ask_before_paid_calls` in `human_in_the_loop`; never in autopilot): the piece keeps its place at the head of the line and waits (`waiting_input`, `paid_step`, with the estimate); ask in the session when the person is there. Meanwhile the run may use that slot for the next piece that needs no paid step, and says so in the summary; it never reorders the queue to avoid the question.

**At a checkpoint** (⏸ in those loops, only when the autonomy level stops there, see Autonomy): don't wait there. Set the topic to `waiting_input`, add to its notes "<date> checkpoint <name>: <what it asks>", and move to the next piece. When every piece is done or waiting, go on to step 6; the questions go out together in the summary.

**Notices reach the person whatever the mode**: a fact only they know, or a fact about the company that waits for their approval (`fact-check`: no own fact is used until a person approves it, in any mode; facts about other companies need no approval), a review that stopped below `review.min_score`, a paid step over budget. In `human_in_the_loop` the topic goes to `waiting_input` with the reason in its notes, as those skills say. In `autopilot` nothing waits for an answer: the piece goes on without what can't be checked (`fact-check`), or stays unpublished when its review is below the minimum, and the notice says so.

**A topic that turns out not to fit** (it isn't what its title says, it has no demand, a live post already answers it): in `autopilot` the run applies the decision the skill recommends (reframe it, turn it into an update, or set it to `discarded` with the reason in its notes) and lists it in the summary; the person can reopen it from Blog Desk. In `human_in_the_loop` it asks.

### 6. Refill the queue

**Content map first, once a week**: on `content_map.refresh_day` (or when `content-flow/map/latest.json` is missing or older than 7 days), run `content-map` before refilling. Its weakest cells go in the summary; measuring an unexplored cell is paid and follows the paid step rule (asks first in `human_in_the_loop`, runs within budget in `autopilot`).

If the blog backlog from step 2, minus what this run started, is below `automation.min_backlog`:

1. `search-console-gap-analysis` (free), unless step 1 already ran it today or `seo.source` is `none`. When it reports `skipped` (no export in `seo.gsc_export_folder` yet), there is no CSV: go on with the next source.
2. `competitor-keyword-gap` for the next competitors, only with `seo.source` `manifold` and only if its cost fits `budget.competitor_analysis_credits` (with a yes first when `budget.ask_before_paid_calls` is `true` in `human_in_the_loop`; in autopilot, on its own within budget).
3. `topic-filter-and-rank` to merge the new candidates into `topics.csv` (free).

Run it at most once a day. If the backlog is still below the minimum after it, say so in the summary: the sources have run dry for now, or the ICP filter is too narrow. With `seo.source` `none`, the queue only grows from requests and the content map: say so once, and suggest a Search Console export (`gsc_csv`, free) as the easiest next source.

Before step 6, put live any waiting post whose time has passed while the run was working, as Publish does.

### 7. Commit

Commit only what this run wrote (`content-flow/topics.csv`, `content-flow/first-party.csv`, `content-flow/facts.csv`, `content-flow/requests.csv`, `content-flow/runs/`, `content-flow/pages.csv`, `content-flow/map/`, `content-flow/output/`) on the current branch, as `Daily run <date>` (following the repository's commit conventions, if it has any). With `cms.store` `markdown`, also commit the post files this run wrote or published in `blog.markdown_folder` (the `<slug>.md` and its images): they are the posts. No push. Working files (articles, fields, reviews, images) live in `blog.posts_folder`, outside the repository, and are never committed.

### 8. Daily summary

The last message of the run, in the language the person writes in, standing on its own (they often read it from the phone):

1. **Waiting for you**, first, one block per piece: the topic, the checkpoint, the question, and where to look (the local preview path, the images, the Studio link of the draft). Every question of the run together, so one reply answers all of them. Own facts waiting for approval go here too, in one list: entity, fact, value and source link, for a yes, a no or a correction (the panel's Evidence tab shows which ones wait).
2. **Done**: what was published (live URL; with Markdown, "ready to deploy" until the site is deployed), what went to the CMS as a draft or to `blog.markdown_folder` with `draft: true`, the crawl requests and Bing quota left (with `seo.source` `manifold`).
3. **Notices**: reviews below the minimum, facts only the person knows, steps skipped for budget.
4. **What would make the posts stronger**: in autopilot, the first-party data each post lacked (from its `writing-notes.md`).
5. **Queue**: blog backlog after the run, landing topics waiting for a person, and whether the queue was refilled. Credits spent.
6. **Content map** (the weekly run only): coverage and its change, and the weakest cells with their proposals.

**The run record.** Write the same summary as data, in English (it feeds Blog Desk, which is in English; the message in the chat stays in the person's language), to `content-flow/runs/<YYYY-MM-DD>.json` before committing (a second run on the same day adds `-2`, `-3`), then delete the lock. The dashboard builds its Today and History views from these files.

**The cloud copy**, when `dashboard.artifact_url` is set, after the commit: run `node content-flow/scripts/mirror-docs.mjs --source daily-run`, read the `mirror` collection's versions (`ArtifactData` `list` with `out_dir`, so the contents stay out of the conversation), and send the files in `content-flow/.mirror/` in one `batch` of `set` writes with `file_path`, collection `mirror`, doc ids `config`, `topics`, `first_party`, `facts`, `requests`, `map`, `setup`, `runs`, `meta`, each pinned to its version (omit it for a document that doesn't exist yet). The phone and the web then show this run.

The record's format:

```json
{
  "date": "2026-11-27",
  "started_at": "2026-11-27T07:03:00+01:00",
  "finished_at": "2026-11-27T07:41:00+01:00",
  "autonomy": "checkpoints",
  "mode": "human_in_the_loop",
  "overrides": {},
  "waiting": [
    {
      "topic_id": "",
      "title": "",
      "checkpoint": "text_approval",
      "question": "",
      "options": [
        {
          "label": "Discard the topic",
          "answer": "discard",
          "status": "discarded",
          "done": "Discarded"
        },
        { "label": "Keep it in the queue", "answer": "keep", "status": "pending", "done": "Kept" }
      ],
      "links": {
        "preview": "<posts_folder>/../preview/<slug>.html",
        "studio": "",
        "live": ""
      }
    }
  ],
  "done": [
    {
      "kind": "published | draft | update | crawl | links_queued | refill | request",
      "topic_id": "",
      "title": "",
      "url": ""
    }
  ],
  "scheduled": [
    {
      "topic_id": "",
      "title": "",
      "publish_at": "2026-11-27T17:00:00+01:00",
      "url": "",
      "task": "content-flow-publish-1700"
    }
  ],
  "notices": [{ "topic_id": "", "text": "" }],
  "stronger": [{ "topic_id": "", "text": "" }],
  "credits": {
    "manifold": 0,
    "manifold_by_step": { "brief": 0, "competitors": 0, "requests": 0, "map": 0 },
    "manifold_left": null,
    "images": 0
  },
  "backlog": { "blog": 0, "landing": 0, "min_backlog": 30, "refilled": false },
  "summary": "the daily summary as markdown"
}
```

`options` (optional) are the buttons Blog Desk shows for that question, when the usual choices for its checkpoint don't fit, for example a yes or no question. Two or three, each `label` saying in a few words what happens ("Discard the topic", not "Yes"), with the `answer` written to the topic's notes, the topic's next `status` and an optional `done` message. Without `options`, Blog Desk offers the usual choices for the checkpoint. Write every `question` so the person knows what to decide without opening anything else.

`scheduled` lists the new posts waiting for their time (`url` is the live URL they will have; `task` is the daily publish task that puts it live, empty when that task is missing). When one goes live, Publish moves it from `scheduled` to `done` as `published` in that same record.

`checkpoint` is a name from `automation.checkpoints`, or `fact`, `review_below_min` or `paid_step` for a notice that waits. `credits.manifold_by_step` splits the Manifold credits by the step that spent them; `credits.manifold_left` is the account balance when a Manifold answer gives it (else `null`); `credits.images` counts images generated (billed by OpenAI). Blog Desk adds them up by month.

**Tell the person.** As the very last step, send one notification with the `PushNotification` tool when it is available (it reaches the Claude app on the computer and, with Remote Control, the phone), one line under 200 characters that leads with what they'd act on: "Blog Desk: 2 waiting for you, 1 post published", or the problem that stopped the run. Skip it when nothing was done and nothing waits.

## Publish

What the daily publish task of each time runs. Its prompt, with the repository root as an absolute path:

> In `<repository root>`, run the `content-flow-daily-run` skill in Publish mode: put live the new blog posts whose `publish_at` has come. Ask nothing; if something fails, leave the post waiting and say why in the notification.

Short and quiet:

1. Read `content-flow/config.json`. If `content-flow/.daily-run.lock` exists and is less than 6 hours old, the daily run is working and puts live what is due itself: stop. Else write the lock.
2. Run `topic-sync`. Take the topics in `review` whose `meta.json` (in `<posts_folder>/<slug>/`) has a `publish_at` at or before now. A topic already `published` (the person put it live by hand) is skipped. If none is due, delete the lock and stop: no commit, no notification.
3. For each due post, in `publish_at` order: check its draft still exists, set its publish date to its `publish_at` and publish it (`cms.store` `sanity`: `publishedAt` on the CMS draft, then `publish_documents`; `markdown`: `blog-draft` in publish mode, which sets `draft: false` and the date), then `blog-post-publish` and, when `blog.drive_upload` is `after_publish`, `post-files` in drive mode. Remove `publish_at` from `meta.json` and add to its notes `<date> published at <HH:MM> (publish time)`. A post that can't be published (draft gone, publish blocked) stays as it is, with a notice.
4. Run `topic-sync` again, move each published post from `scheduled` to `done` in the run record of the day it was scheduled, commit those files (and the published Markdown post, with `cms.store` `markdown`) as `Publish <date> <HH:MM>` (step 7 rules), update the cloud copy (step 8) and delete the lock.
5. Send one notification (`PushNotification`): "Blog Desk: <title> is live" with the URL, or the problem.

## Continue

When the person answers in the run's session, apply each answer to its piece (an approval, a change, first-party data saved in `site.first_party_file`, an own fact approved or rejected in `site.facts_file` with `approved` and `approved_on`, then the pieces that left it out listed as `fact-check` says, a topic swapped), set the topic back to `in_progress`, and take the piece on to its next checkpoint or to the end of its loop. Then update that day's run record (move answered pieces out of `waiting`, add what got done), commit (step 7) and update the summary with only what changed and what still waits. Answers that come a day later in that same session work the same way. A piece whose session nobody answers stays in `waiting_input`; the next day's run lists it under "Waiting for you" again and does not start it over.

## Setup

The run is a scheduled task of the Claude desktop app on the computer that holds this repository, created once with `run_at` and `run_timezone` as its time (cron in local time). It only runs while the app is open; if the app was closed at that time, it runs when the app opens. Changing `run_at` in the config doesn't move the task: change the task's schedule too. The task's permission mode must let it read and write files, run git and use the CMS, Manifold, Google Drive and image tools without asking, or it will stop at the first permission prompt. Post files live outside the repository (`blog.posts_folder`), so that folder must be allowed too (`permissions.additionalDirectories`).

**The publish tasks.** One recurring scheduled task per time in `automation.publish_times` that is later than `run_at` (a post for an earlier time goes live as soon as the run finishes it): taskId `content-flow-publish-<HHMM>`, title `<dashboard.app_name> · publish at <HH:MM>`, cron `<MM> <HH> * * *` in local time, `notifyOnCompletion` false, and the Publish prompt above. Create them once from a session the person is in (setup's Go daily step, or when they change the times): the Claude app does not let an unattended scheduled run create tasks, whatever `permissions.allow` says. On a day with nothing due the task stops at once, with no commit and no notification. Recurring tasks start a few minutes after their time (load balancing); the publish date still gets the exact time. When the times change in the panel, create the task for each new time and disable the ones no longer used, again from an attended session. Like the others, a publish task only runs while the Claude app is open; if it was closed at that time, it runs when the app opens, and the next daily run puts live anything still overdue.

Scheduled tasks, the panel and `PushNotification` need the Claude desktop app. In the CLI, run the flow by hand ("run the daily run", "publish what is due"); everything else works the same.
