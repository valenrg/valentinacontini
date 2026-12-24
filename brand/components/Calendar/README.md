A month grid for choosing a single date, Monday first. Sharp, ruled, 44px cells in mono; the chosen day fills with the accent, today is underlined, days of other months are muted. It is a `grid`: one cell is in the tab order, arrow keys move by day or week, Home and End go to the start and end of the week, Page Up and Page Down change month, Enter or Space chooses.

The consumer provides: `div.vc-calendar` with a head (`button.vc-calendar-nav` for previous and next, `h3.vc-calendar-title` with `aria-live="polite"`) and a `table role="grid"` with weekday `th` (with `abbr`) and `td role="gridcell"` buttons whose `aria-label` is the full date. Script keeps `aria-selected` and the roving `tabindex`, and writes the chosen date into a live region. Use the preview's script as the reference.

- Do show the chosen date in words next to the calendar ("Chosen: Saturday 19 December 2026").
- Do pair it with a `Field` for typed dates when people know the date already.
- Don't disable days without saying why in text next to the calendar.
