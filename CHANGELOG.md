# Changelog

## 0.1.0 (unreleased)

First public release.

- **Start in minutes** (`seo-blog`): one entry skill that sends each request to the right step. With no setup, it offers one post right away as a Markdown or HTML file, clearly marked as unmeasured and unconfirmed.
- **Setup in one question and one summary** (`content-flow-setup`): your site, where posts go, where SEO data comes from and how much to check with you; then everything else drafted from your site to confirm or change; then your first post. The daily run, publish times and the panel come after, when you ask.
- **No paid account needed**: posts as Markdown files (`cms.store: markdown`, the default) or Sanity drafts; SEO data from Manifold, a free Search Console CSV export, or none (`seo.source`).
- **Autonomy in plain words** (`automation.autonomy`): checkpoints, autopilot or hands-on, with saved profiles and one-run overrides.
- **A config with only your changes**: `content-flow/config.json` holds what you changed; defaults come from `config.example.json`.
- **Daily run** (`content-flow-daily-run`): one scheduled run a day keeps the topic queue in sync, indexes what went live, works the day's new posts and updates through their whole loop, refills the queue when it runs low, commits locally and leaves one summary. Human in the loop (stops at the checkpoints you choose) or autopilot (asks nothing, publishes what passes review). New posts go live at the times you set, through recurring publish tasks created when you set up the daily run.
- **Topic sources**: Search Console gaps, competitor keyword gaps (paid, optional), and requests from people, filtered by your ICPs and ranked into `content-flow/topics.csv`.
- **The blog loop**: overlap check, AI and Google demand research, writing with your own evidence (`first-party.csv`), fact check (`facts.csv`), the fields pack, one review with three scores, cover and body images, final review, one CMS upload.
- **Updates**: published posts that lose ground or miss searches get a reviewed update; new posts get links from the closest older ones.
- **Content map**: your clusters by buyer stage, coverage and the weakest cells each week.
- **Panel** (Blog Desk by default, renamable): today's run, the queue, answers to checkpoints, settings, posts, the map; on the Mac and the phone.
- **Sanity** as the optional CMS, with a starter schema and a field map for existing schemas; fields your schema lacks are left out of the review score.
- **Example**: `examples/acme/`, a fictional store with a config, a queue and one finished post.
