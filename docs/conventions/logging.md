# Logging

Applies to `plugins/*/src/**` and `apps/api/src/**`.

- Backend code logs through the container logger (`container.resolve(ContainerRegistrationKeys.LOGGER)`, or the `logger` injected into a service). No `console.*`. Lint only catches it inside workflows, so review catches the rest. `src/admin` is browser code and exempt.
- Format: `[scope] Sentence case message`. The scope is the plugin folder name plus an optional `:sub-scope` (`quotes:expire-job`). Use `api:<script>` in `apps/api`.
- Put ids in the message. Never buyer or merchant PII (emails, names, addresses, phone numbers), secrets, tokens, full payment or webhook payloads, or serialized entities.
- Log the caught error object so the stack is kept, not just `error.message`.
- Levels: `error` failed and needs attention, `warn` recovered or unexpected, `info` key lifecycle events, `debug` everything else.
