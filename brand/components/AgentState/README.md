What the agent is doing right now, as one of five fixed words with a square marker that repeats the meaning by shape: dashed (Thinking), half-filled (Using tools), dotted (Waiting for you), filled (Done), crossed (Stopped).

The consumer provides: `<span class="vc-agent-state" data-state="thinking|using-tools|waiting|done|stopped">` with the matching word as its text, and puts it in the top right of an agent panel. Put it in a live region (`role="status"`) when it changes while the person is looking.

- Do use exactly these five words. Add one only by adding it here first.
- Do pair "Waiting for you" with an `ApprovalGate` or a direct question; never leave it waiting silently.
- Do say what is true. "Done" means the agent finished and the result exists, not that it tried.
- Don't use the project lifecycle `Status` words for an agent or these words for a project.
- Don't animate the marker or recolour it by state; the word is the meaning.
