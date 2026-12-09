# Events and webhooks

- Every event has a versioned schema in `docs/specs/events/` before it is emitted.
- Event names are `<entity>.<action>` (for example `quote.accepted`). Payloads carry IDs and the minimum needed. Consumers re-read current state.
- Outbound webhooks are signed, versioned, and delivered at least once. Consumers must handle duplicates, so include an event ID.
- Schema changes are additive. Breaking changes need a new version.
