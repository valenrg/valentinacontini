A native `select` for choosing one option from a list of five or more. It reuses the `Field` frame: uppercase label, mono value, 44px height, a 1px border (2px `error` when invalid) and a 3px focus ring in the surface's accent.

The consumer provides: `div.vc-field` holding a `label` tied to the `select` by `for`/`id`, the `option`s, an optional `p.vc-field-hint` and a `p.vc-field-error` with `aria-live="polite"`. Point `aria-describedby` at both. Set `aria-invalid="true"` and write the message in the error line; the component prefixes "Error:".

- Do use a `Select` for five or more options; for two to four use `Choice`; for filters that combine use `Button` with `aria-pressed`.
- Do add a first empty option ("Choose one") only when no value is a fair default.
- Don't replace the native control with a custom listbox; the native one is accessible and keyboard-ready.
