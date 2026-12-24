Checkpoint where the agent stops and the person decides. Use it before anything that reaches other people, spends money, or cannot be undone. A sharp panel with a full-strength 1px border (the panel edge must hold 3:1), a meta line, the action as the title and a definition list.

The consumer provides: `div.vc-gate` (`role="group"` labelled by its `h3`) with `span.vc-meta`, `h3`, `dl` and `div.vc-gate-actions` holding an accent `Button` that names the act and a plain `Button` to decline. The row order in the list is fixed: Reaches, Undo, then anything that needs saying ("Agent draft").

- Do name the exact act in the title ("Publish the report"), never "Continue" or "Submit".
- Do say plainly who it reaches and whether it can be undone, in those words.
- Do keep the agent in Waiting for you until a button is pressed; approval covers this one action only.
- Don't pre-focus the accent button when the action cannot be undone; focus the decline.
- Don't use a gate for routine reads; too many gates teach people to click through.
