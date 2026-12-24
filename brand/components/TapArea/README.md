An invisible 44px tap area for links that must stay small: footer links, tags, the wordmark.

The consumer provides: `class="vc-tap"` on the link, and `vc-tap-row` on the list or row that holds several. The text keeps its size and place; only the area that answers to a finger grows.

- Do use it for any standalone text link that looks lower than 44px. `TextAction`, `Button` and `Navigation` already have the height.
- Do keep the middles of stacked links at least 44px apart, so no area covers its neighbour. `vc-tap-row` does this when links wrap.
- Don't use it on a link inside a sentence. Those are exempt, and the area would cover the lines above and below.
- Don't put it on an element that already uses `::before`.
