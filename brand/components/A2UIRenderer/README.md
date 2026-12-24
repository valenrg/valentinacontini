A React renderer (`a2ui/renderer.js`) that draws A2UI surfaces from `a2ui/catalog.json` using this system's components. The preview feeds it an agent message, then answers the approval event the way a host would.

The consumer provides: React 18 and ReactDOM loaded first, `tokens.css` and `components/bundle.css`, and a container with `data-theme` set. Then `VCA2UI.createStore()`, `store.apply(message)` for each message from the agent (`createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface`), and `VCA2UI.mount(container, store, { surfaceId, onEvent })`. `onEvent` receives `{ name, surfaceId, sourceComponentId, context }` and should forward it to the agent.

- Do let the host decide what approving does. The renderer sends the approve event only on a button press, and it disables the approve button if the action is not an `event`.
- Do keep unknown components, properties and enum values dropped. The renderer warns in the console and renders nothing for them.
- Do render agent text as text. Nothing here sets HTML.
- The only local function it runs is `openUrl` to an http or https address. Everything else is refused.
- Form parts (Select, Choice, Calendar) bind to the data model, so the host gets the values in the event context when a button sends them. Not supported yet: template children (data-bound lists), multi-catalog surfaces, `@checks` validation and `userMessage`. Messages and bindings follow A2UI 1.0 and are validated with `tools/validate-a2ui.py`. Tiles stacked in a `Stack` each draw their own rules.
