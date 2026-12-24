A2UI lets an agent describe an interface as JSON and have the host app draw it with its own components. This system takes part by giving the host a catalog: the only components an agent may ask for, each one mapped to a component here.

## Files

- `a2ui/catalog.json`: the catalog, with id `urn:valentinacontini:a2ui:catalog:v1`. It holds the component schemas and the agent instructions (voice, status words, approval rules). The agent SDK reads it to build the system prompt and to validate what the agent sends.
- `a2ui/renderer.js`: a React 18 renderer that draws catalog surfaces with the components here. It checks every component and enum against the catalog, drops anything unknown, runs only `openUrl` locally, and refuses a gate whose approve action is not an event. The `A2UIRenderer` card shows it working end to end.
- `a2ui/theme.css`: maps the A2UI web theme variables (`--a2ui-color-primary`, `--a2ui-color-on-primary`, `--a2ui-color-background`, `--a2ui-color-surface`, `--a2ui-color-on-background`, `--a2ui-font-family-title`) onto tokens. Paper surfaces take `accent-paper`; ink surfaces take `accent-ink`.

## Catalog to component map

Render each catalog component as the matching component, never with agent-supplied styling.

| Catalog component | Renders as |
|---|---|
| `Section` | `.vc-section` with `data-surface` |
| `Stack` | flex column or row with a `space-*` gap |
| `Text` | `eyebrow`, `display`, `heading`, `lead`, `body`, `caption`, `mono` styles |
| `Button` | `Button` (`data-vc-variant="accent"` for accent) |
| `TextAction` | `TextAction` (external opens a new tab) |
| `Status` | `Status` |
| `Tile` | `EditorialTile` |
| `Field` | `Field` |
| `Readout` | `Readout` |
| `AgentState` | `AgentState` |
| `AgentPlan`, `PlanStep` | `AgentPlan` |
| `ToolCall` | `ToolCall` |
| `ApprovalGate` | `ApprovalGate` |
| `Select` | `Select` |
| `Choice` | `Choice` (checkbox or radio by `variant`) |
| `Calendar` | `Calendar` |
| `Table` | `Table` |
| `Tabs` | `Tabs` |
| `Notice` | `Notice` (error tone for failures) |

## Rules for the host

- The host sets `data-theme` (core, ct-lab, collision-lab) and the root `data-surface`. The agent can pick `paper` or `ink` per `Section`, never an expression or a colour.
- Use this catalog, not the A2UI Basic Catalog, for agent output. The Basic Catalog theme variables only carry colour and the title font, so corners, uppercase type and ruled lists would not match. If a surface mixes catalogs, the Basic Catalog parts still need `theme.css`.
- Reject any component, property or enum value the catalog does not define. Do not pass through unknown classes, styles or HTML.
- `ApprovalGate` is host-controlled. The `approve` action must be an `event`; a `functionCall` is refused. The host shows the gate, waits for the person to press the button, and only then sends the approval event back. The agent cannot approve for itself, and one approval covers one action.
- Set `AgentState` to `waiting` whenever a gate is open. Keep the agent word list and the project `Status` list separate.
- Treat all agent text as untrusted content: render it as text, never as HTML.

## Open items

- The catalog and the example messages are checked against the official A2UI 1.0 schemas (`catalog_definition.json`, `agent_to_renderer.json`, `common_types.json`). Run it yourself: `python3 tools/validate-a2ui.py <clone of github.com/google/A2UI>`. Data bindings are written `{"@path": "/x"}` and the envelope `version` is `"1.0"`. The `urn:` catalog id is a placeholder to replace with a hosted URI if you publish the catalog.
- The renderer refuses a surface whose `catalogId` is missing or not this catalog's, and ignores updates for a surface that was never created. A date that does not exist (such as 2026-02-31) is shown as "That date is not valid.", not rolled over to another day.
- The renderer is a small reference implementation, tested in a simulated browser but not in a real one. It handles `createSurface` (with inline `components` and `dataModel`), `updateComponents`, `updateDataModel` and `deleteSurface`. It does not yet support data-bound list templates, `userMessage` on events, multi-catalog surfaces or `@checks` validation. For production, register these components as a custom catalog in the official A2UI renderer SDK.
