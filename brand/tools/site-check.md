# Site check

Opens every page of the site in Chrome at 320, 390, 900, 1024, 1280 and 1920px (phones, tablets, desktop) and compares it with the design system. It reports. It never changes a page.

**It looks for:** text that is cut off or crushed, words broken in two, pages that scroll sideways, contrast below WCAG AA, tap targets that are too small, controls below the 44px rule, and colours that are not in `brand/tokens.json`. It also opens the mobile menu and one project dialog and one field file in CT LAB.

**When it runs:** on every pull request, and on every push to `main` that touches a page, a style or `brand/`. The report is on the run's page, under Actions > Site check.

**What red means:** something is there that is neither fixed nor accepted. It does not block the site from going live.

**Your part:** for each finding, either fix it, or accept it. To accept: Actions > Site check > Run workflow, and write `all` or the kinds (`colour`, `small control`, `contrast`, `clipped`, `broken word`, `tap target`, `sideways scroll`, `crushed text`). Accepted findings are listed in `site-check.accepted.json` and stay quiet.

**What it cannot judge:** text over images or gradients (listed for a look by eye), text and colours inside SVG and canvas, hover states, other dialogs, and whether a page looks good.

**Settings:** `site-check.config.json`: pages to skip (now `brand/`, the Live Matter pieces and the Wednesday Dungeon game, which have their own look), widths, and colours allowed on purpose, for example `"allowColours": { "#FFB703": "Wednesday Dungeon gold" }`.

**On a computer:** `npm install --no-save playwright-core@1.65.1`, then `node brand/tools/check-site.mjs`.
