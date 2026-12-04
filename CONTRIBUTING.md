# Contributing

Maintained by [Zentesimal](https://zentesimal.com/?utm_source=github&utm_medium=oss&utm_campaign=self-healing-autopilot-seo-blog). Issues and pull requests are welcome; we read every one, usually within a week.

## How it's built

The skills are the brain: plain Markdown instructions in `skills/<name>/SKILL.md`, one job each, that read and write files in the user's project (`content-flow/` and `blog/`). Only `content-flow-daily-run` calls other skills. Everything a user can change lives in `content-flow/config.json`; no skill keeps its own values. The templates in `templates/` are what setup copies into a project.

## Try a change

1. Make a test project: an empty folder with `git init`.
2. Install the plugin from your clone (`/plugin marketplace add <path to your clone>`, then `/plugin install self-healing-autopilot-seo-blog`).
3. Ask Claude to "set up the content flow", then run the step you changed by hand ("run the daily run, plan only" is free and touches nothing).

## Pull requests

- One change per PR, with what you ran and what came out.
- Keep it generic: anything specific to one company goes in the config or the guidelines, never in a skill.
- A new CMS is a new set of rules in the skills that touch the CMS (`blog-draft`, `topic-sync`, `post-files`, `blog-post-update`, `blog-post-publish`) behind `cms.provider`, plus a `templates/<cms>/` folder. Drafts first; publishing stays behind the person's settings.
- No new network calls or paid steps without listing them in the README's Requirements, with their cost. Nothing phones home.
- Examples use invented data only. No em or en dashes in the copy.
