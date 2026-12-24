The plan an agent shows before it acts and keeps updating while it works: numbered, ruled rows, each with a step title, one line of what it covers and an `AgentState`. Same ruled-list grammar as `FieldFileRow`.

The consumer provides: `ol.vc-plan` with one `li.vc-plan-step` per step holding `span.vc-plan-num` (`01`, `02`…), a `div` with `h3` and `p`, and an `AgentState`. Mark the current step `aria-current="step"`. Below `breakpoint-compact` the row stacks.

- Do show the plan before the first action that changes anything.
- Do update states in place; if the plan changes, say so in the step text rather than reordering silently.
- Do write steps as what will be done, with specifics ("Read six papers"), not phases ("Research").
- Don't add steps the agent will not take or mark a step Done that has not run.
