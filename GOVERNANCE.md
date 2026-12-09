# Governance

## Ownership

Waylo AI owns Waylo Commerce. 306 Technologies builds and maintains it for Waylo AI.

Waylo AI has the final say on:

- the project licence and the contributor sign-off (DCO or CLA)
- the roadmap
- this governance document, including who the maintainers are

## Roles

- **Owner:** Waylo AI, as above.
- **Maintainers** review and merge PRs, triage issues, cut releases, and handle security reports. They are listed in [`.github/CODEOWNERS`](.github/CODEOWNERS).
- **Contributors** are anyone who opens an issue or PR.

## Decisions

- Day-to-day changes are decided in the PR. A PR merges when CI passes and at least one maintainer approves.
- Hard-to-reverse decisions (architecture, contracts, dependencies, licences) are recorded as ADRs in [`docs/adr/`](docs/adr/README.md), proposed in a PR, and merged when maintainers agree. Decisions that change the licence or roadmap also need Waylo AI's approval.
- If maintainers disagree, they discuss it in the issue or PR. If that doesn't settle it, Waylo AI decides.
- Waylo AI sets the roadmap with input from the maintainers. Contributors can propose features through issues.

## Becoming a maintainer

A contributor with a record of good, sustained contributions can be nominated by a maintainer. Waylo AI approves, and the change lands in a PR that adds them to `CODEOWNERS`. Maintainers who step back are removed the same way.

## Conduct

Everyone follows the [Code of Conduct](CODE_OF_CONDUCT.md). Maintainers enforce it.

## Changes to this file

Changes to governance go through a PR that Waylo AI approves.
