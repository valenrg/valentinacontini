Tabs for switching between views of one record without leaving the page (overview, implementation, failures). Uppercase labels, a hairline rule, and the accent underline growing under the selected tab at `duration-default`.

The consumer provides: `div.vc-tabs` with `div[role=tablist]` (an `aria-label`), `button.vc-tab[role=tab]` for each tab (`aria-selected`, `aria-controls`, roving `tabindex`) and one `div.vc-tabpanel[role=tabpanel]` per tab (`aria-labelledby`, `hidden` on inactive ones). Script handles click, arrow keys, Home and End; use the preview's script.

- Do use three to five tabs with one-word labels. On phones, tabs that do not fit move to a second row. Keep the selected tab's content reachable without hover.
- Don't use tabs for steps in order (use `AgentPlan` or a numbered list) or for navigation between pages (use `Navigation`).
