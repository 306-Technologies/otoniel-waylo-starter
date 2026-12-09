# Workflows

Applies to `plugins/*/src/workflows/**` and `apps/api/src/workflows/**`.

- Mutations flow: API route > workflow > steps > module service. A workflow composes steps. Each step does one thing and returns a `StepResponse`.
- Steps live in the workflow's `steps/` folder. Move one to `workflows/shared-steps/` only once a second workflow reuses it.
- Every step that writes has a compensation function. Keep existing compensation when refactoring.
- One write per step. Medusa compensates the steps that finished, never the step that threw, so a step that writes twice and fails on the second write leaves the first in place. Split the writes into steps.
- Fail by throwing `MedusaError`. Never return an error object as data. `workflow.run()` already throws, so don't add `errors.length` checks. Let the original error propagate.
- Check required results before dereferencing them (for example `result[0]`).
- No HTTP concerns (request, response, status codes, token signing) in workflows.
- Business rules and ownership checks run in steps, not in the route.
- Put a short comment above `createWorkflow` that says what the workflow does and why it exists.
- Think through the whole lifecycle. Ask "what happens at the end of this flow, and what if it fails halfway?" before calling it done.

## Composition

The function passed to `createWorkflow` runs once at load time to wire steps together. It is not the runtime code. `@medusajs/eslint-plugin` (run by `pnpm lint`) catches most of these.

- Use `function (input) { ... }`. Not `async`, not an arrow function, no `await`.
- No `if`/`else`, ternaries, `??`, `||`, `?.`, or loops on workflow data. Branch with `when(input, (i) => i.flag).then(() => { ... })`, give each `when` a name, and compute values with `transform()`.
- No `new Date()`, `try/catch`, `throw`, spread, or mutation in the body. Do it inside a step or a `transform()`.
- A step called twice in one workflow needs `.config({ name: "unique-name" })`.
- Every workflow returns a `WorkflowResponse`.
