---
name: add-subscriber-or-job
description: Add a Medusa event subscriber or a scheduled job (cron) to a plugin. Use when something must happen after an event (order placed, quote accepted, customer created) or on a schedule (expire, reconcile, retry, sync).
---

# Add a subscriber or a scheduled job

Rules: `docs/conventions/events.md`, `logging.md`, `plugin-structure.md`. Read the plugin's `AGENTS.md` first if it handles money or an integration.

## Subscriber
File `src/subscribers/<responsibility>.ts`, one handler per file:
```ts
export default async function handler({ event: { data }, container }: SubscriberArgs<{ id: string }>) { ... }
export const config: SubscriberConfig = { event: ["quote.accepted"] }
```
1. **Events we emit are spec'd first.** A new event has a versioned schema in `docs/specs/events/` before anything emits it. Names are `<entity>.<action>`, payloads carry ids.
2. **Keep it thin.** Wire the event, then call a workflow. Fetch what you need with `query.graph`; consumers re-read current state.
3. **Choose the failure mode.**
   - Best-effort (notifications, cache, external push): catch, log, don't throw, so a side effect never breaks the buyer's write.
   - Business-critical: let the error propagate so the event bus retries, and handle known cases explicitly.
4. **Be idempotent.** Events arrive more than once. Use idempotency keys or unique constraints and check state before acting.
5. Every file in `src/subscribers/` default-exports a function. A file with only side effects breaks the loader.

## Scheduled job
File `src/jobs/<name>.ts`:
```ts
export default async function job(container: MedusaContainer) { ... }
export const config = { name: "expire-quotes", schedule: "*/15 * * * *" }
```
1. **Helper modules in `src/jobs/` start with `_`** (`_expire-quotes-run.ts`). Medusa loads every other file there as a job.
2. **Keep the job file tiny.** Resolve services, call the `_...-run.ts` function, log one summary line (`[quotes:expire-job] Done selected=N done=N skipped=N failed=N`).
3. **Design for overlapping and repeated runs.** Each unit idempotent; a claim with a TTL or a deterministic workflow transaction id so two runs don't process the same item.
4. **Bound the work.** Batch sizes, page caps, retry caps, and age windows as named constants.
5. **`numberOfExecutions`** caps runs on the schedule; it never triggers a run at boot. To test a job, call its run function directly.
6. **Gate risky jobs by env** (`<PLUGIN>_<JOB>_ENABLED`) in `apps/api/.env.template`, default off for anything that moves money or writes to an external system.
7. One failing item never stops the rest. Catch per item, count it, continue.

## Test
Unit-test the run function or handler with a mocked container: nothing to do, a normal batch, one item failing, a repeated run or duplicate event.

## Before you call it done
- Trigger it for real: emit the event or run the job locally, then check the log line and the resulting data.
- No new `any`, casts, or `@ts-ignore`. Event payloads are typed and match the spec.
- Add the job and schedule to the plugin's `AGENTS.md` if it has one.

## Handoff summary (paste into the PR)
Event or schedule (with spec link) / failure mode and why / how repeats and overlaps are handled / limits and env flags / how it was triggered and checked.
