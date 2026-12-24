Native checkboxes (several can be on) and radios (exactly one) in a labelled `fieldset`. Both are sharp 22px squares with a 1.5px border; the checkbox draws a check, the radio draws a filled square, both in the surface's accent. The whole row is a 44px target.

The consumer provides: `fieldset.vc-choice-group` with a `legend`, and one `label.vc-choice` per option wrapping an `input` and its text. Radios in a group share a `name`.

- Do keep the label to a few words that say what is shown or chosen; the text carries the meaning, not the mark.
- Do use a checkbox when each option stands alone and a radio when they exclude each other.
- Don't use colour alone for state; the mark appears and disappears.
- Radio squares are a deliberate break from round radios, in line with `radius-none`; the `radio` role stays native, so screen readers announce it correctly.
