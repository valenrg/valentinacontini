A ruled table for comparing records: a caption in the accent, uppercase column headers over a full-strength rule, hairlines between rows, numbers right-aligned in mono. No zebra stripes, no filled header, no rounded corners.

The consumer provides: `div.vc-table-wrap` (`tabindex="0"`, `role="region"`, an `aria-label`) around `table.vc-table` with a `caption`, `th scope="col"` headers and `th scope="row"` or `td` cells. Mark numeric columns `data-num` on both the header and the cells. Lifecycle cells use `Status`. On narrow screens the table fits the width: spacing tightens and words wrap between words. The wrapper scrolls only when the columns still do not fit.

- Do use a table when people compare values across the same columns; use `FieldFileRow` for an index of independent records.
- Do keep numbers real and in one unit per column.
- Don't merge cells, sort silently or hide columns on small screens. Keep phone tables to about four short columns.
