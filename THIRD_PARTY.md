# Third-party software

This repo bundles no fonts, images or models from others, and the scripts use only Node.js built-ins.

| What                      | Used for                                           | Licence    | Source                                  | How                                               |
| ------------------------- | -------------------------------------------------- | ---------- | --------------------------------------- | ------------------------------------------------- |
| Mermaid                   | the flow diagrams (`*.mmd` → `*.png`)              | MIT        | https://github.com/mermaid-js/mermaid   | used to render the PNGs in this repo; not bundled |
| Playwright                | rendering the diagrams and the `docs/` images      | Apache-2.0 | https://github.com/microsoft/playwright | used to render; not bundled                       |
| `sanity` (in your Studio) | the optional starter schema in `templates/sanity/` | MIT        | https://github.com/sanity-io/sanity     | your Studio's own dependency                      |

The diagrams, the panel, the images in `docs/` and the plugin icon were made for this repo (MIT). The previews show invented data from `examples/acme/`. Every company, person, figure and customer in `templates/`, `examples/` and the example config (Acme Desk, Inboxly, Ticketfox, HelpHive, Pebble & Pine, Sam Rivera) is invented.

Sanity is a trademark of Sanity AS, OtterlyAI of its owner, and OpenAI of OpenAI; this project isn't affiliated with any of them.
