One tool invocation in an agent trace: the tool name in mono, an `AgentState`, the arguments exactly as sent in mono, and one plain sentence saying what came back. Mono marks raw data, so the name and arguments use it and the result sentence does not.

The consumer provides: `div.vc-tool` with `span.vc-tool-name`, an `AgentState`, `pre.vc-tool-args` (optional) and `p.vc-tool-result`. Stack them in the order the calls ran.

- Do show arguments as sent; truncate long values with `…` and say so.
- Do start a failure with the word "Error" and say what did and did not happen. The state is Stopped.
- Do keep the result to one sentence of fact. Never show a plan or a guess as a result.
- Don't hide failed calls or recolour rows by outcome.
