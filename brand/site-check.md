# Site check

An automatic check compares valentinacontini.eu with this design system. It opens every page in Chrome on phone, tablet and desktop widths and reports what does not match. It never changes a page, and it does not block the site from going live.

The script lives with the site, in the [valentinacontini repository](https://github.com/valenrg/valentinacontini) under `brand/tools/`. That is the only copy, so change it there. Reports are on GitHub under [Actions > Site check](https://github.com/valenrg/valentinacontini/actions/workflows/site-check.yml).

## What it looks for

- Text that is cut off, crushed or broken in the middle of a word
- Pages that scroll sideways
- Text contrast below WCAG AA (4.5:1, or 3:1 for large text)
- Tap targets under 24px that sit too close together, and controls under the 44px house rule (invisible tap areas count)
- Colours that are not in `tokens.json`

## If you design

The check judges measurements, not taste. Whether a page looks good, and whether text over an image or gradient can be read, still needs your eye. If a colour outside the tokens is on purpose, say so and name the reason; it can be allowed by name.

## If you build, or are an AI builder

- Run it before delivery: `npm install --no-save playwright-core@1.65.1`, then `node brand/tools/check-site.mjs`. It needs Chrome.
- Green means nothing new. Red means a finding that is neither fixed nor accepted.
- Fix a finding in the page or the component, not in the check.
- Accepting a finding is Valentina's decision. An AI builder proposes it and never runs `--accept` on its own.

## What it does not cover

Hover states, most dialogs, text and colours inside SVG and canvas, the Live Matter pieces and the Wednesday Dungeon game. Accepted findings stay hidden; `--all` lists them.

Settings and the accept step: [tools/site-check.md](tools/site-check.md).
