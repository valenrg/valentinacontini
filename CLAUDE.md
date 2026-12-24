# valentinacontini.eu

Valentina Contini's website: plain HTML, CSS and JavaScript. No build step and no dependencies. GitHub Pages serves `main`, so **a push to `main` goes live**. Keep `CNAME`.

## Before you change how something looks or reads

The design system is in `brand/`. Read what the task needs:

- `brand/ai-instructions.md`: start here. Expressions, layout, colours, type, and what to check before delivery
- `brand/voice.md`: before writing or editing any text
- `brand/components/<Name>/README.md`: before building a component; `brand/index.html` shows them all
- `brand/tokens.json`: every colour and size

## Where the styles are

- `assets/styles.css`: the main site and Collision Lab, which adds its own styles in `collision-lab/index.html`
- `ct-lab/index.html`: CT LAB, self-contained with its own styles
- `side-quests/live-matter/` and `side-quests/wednesday-dungeon/game.html`: their own look and typefaces, on purpose. Do not restyle them to match the brand.

The live pages do not load `brand/components/bundle.css`. Reuse the classes a page already has; `vc-` components are for new pages.

## Rules that are easy to break

- Use a colour by its token name, never as a new hex value. The closest-looking token can still be wrong: check its contrast on the ground it sits on. Small text on purple is white or lavender.
- Every standalone link and button has a tap area at least 44px high. In `assets/styles.css`, small links get it from the "Tap areas" rule.
- No word breaks in the middle and nothing scrolls sideways, from 320px to 1920px wide.
- Never type the `↗` character. Use `<span class="arrow-ext" aria-hidden="true"></span>`.
- The hex values in CT LAB's AURA palette are project data. Do not change them.
- Do not present a plan, concept or simulation as a finished result.

## Check your work

```bash
npm install --no-save playwright-core@1.65.1
node brand/tools/check-site.mjs      # the live pages; needs Chrome
node brand/tools/check.mjs brand     # the design system, if you changed brand/
```

The first one also runs on GitHub for every pull request. Fix what it finds in the page, not in the check. **Never run `--accept` yourself:** accepting a finding is Valentina's decision. It cannot judge text over images, hover states or whether a page looks good, so look at the page too.

## Two copies of the design system

`brand/` is also kept as an artifact in Claude. If you change `brand/`, tell Valentina, so that the other copy can follow.
