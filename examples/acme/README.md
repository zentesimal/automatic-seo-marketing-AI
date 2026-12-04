# Example: Acme Desk

A fictional company to try the flow on, and to see what each file looks like after a few days. **Acme Desk, Pebble & Pine, Sam Rivera and every figure, price and quote here are invented.**

Acme Desk is a made-up help desk for small online stores. Its setup chose:

- posts as **Markdown files** in this repository (`cms.store: markdown`), no Sanity;
- **Search Console CSV exports** as the SEO data (`seo.source: gsc_csv`), no paid account;
- **checkpoints** autonomy: the flow confirms the topic, the text and the publishing with a person.

| File                                                     | What it shows                                                                                                  |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `content-flow/config.json`                               | A config holds only what setup changed; everything else comes from the plugin's `config.example.json` defaults |
| `content-flow/topics.csv`                                | The queue: one published post, three blog topics waiting, one landing topic left for a person                  |
| `content-flow/first-party.csv`, `content-flow/facts.csv` | The company's own evidence and its approved facts, which the writing and fact-check steps use                  |
| `posts/reduce-where-is-my-order-emails/`                 | A post's working files: `article.md` (with review markers), `fields.json`, `meta.json`, `review.md`            |
| `content/blog/reduce-where-is-my-order-emails.md`        | The published result: front matter with every SEO field, markers removed, `draft: false`                       |

The post has no images: the example runs without `OPENAI_API_KEY`, and the flow publishes without images and says so.

`posts/` stands in for `blog.posts_folder`, which in a real project lives outside git (default `~/blog-desk/posts`).

## Try it

Copy this folder somewhere, `git init` it, open Claude Code there with the plugin installed, and ask:

```
write the next post
```

It picks `t-002` from the queue and works it with the same settings.
