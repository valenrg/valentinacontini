# React components

`vc.js` is a plain script with thirteen ready-to-use components: Button, TextAction, Status, AgentState, Field, Select, Choice, Notice, ToolCall, ApprovalGate, Calendar, Table and Tabs. They use the same markup and classes as the HTML previews and the A2UI renderer, so the three never drift apart.

```html
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components/bundle.css">
<script src="react.production.min.js"></script>
<script src="react-dom.production.min.js"></script>
<script src="react/vc.js"></script>
```

```js
const { Button, Status, ApprovalGate } = window.VC;
<Status status="in-progress" />
<Button variant="accent" onClick={send}>Send message</Button>
<ApprovalGate action="Add the summary to the research page" reaches="Anyone who opens the page."
  reversible={false} approveLabel="Add summary" onApprove={add} onDecline={cancel} />
```

- `Status` and `AgentState` accept only their fixed words and warn in the console otherwise.
- `ApprovalGate` starts with focus on the decline button when `reversible` is false.
- `Choice` takes `value` as an array and calls `onChange` with the next array; set `multiple` for checkboxes.
- `Calendar` takes `value` as `YYYY-MM-DD` and calls `onChange` with the same format. `Table` takes `columns` and `rows`; a `status` column accepts only the five project words. `Tabs` takes `tabs: [{title, content}]`.
- Contract: React 18, no build step, no ES modules. Wrap it in your bundler's format if you need imports.
