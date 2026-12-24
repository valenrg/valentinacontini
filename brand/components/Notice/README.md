A short message after something happened: saved, sent, failed. A full-strength 1px border (2px `error` for an error), a meta line, one or two sentences and a visible Close button. It sits in flow or at the edge of a view; it does not float, fade or slide.

The consumer provides: `div.vc-notice` with `role="status"` (or `role="alert"` for errors), `span.vc-notice-meta` (the first word names the result), `p` and `button.vc-notice-close`. Set `data-tone="error"` for failures; the meta word is then "Error" and the text says what did and did not happen.

- Do say what is true and what was not done ("Nothing was sent").
- Do keep it until the person closes it when it carries an error or a next step.
- Don't use exclamation marks, emoji or "Oops". Don't auto-dismiss an error.
