# Security policy

## Reporting a vulnerability

Report it privately through [GitHub private reporting](https://github.com/306-Technologies/waylo-commerce/security/advisories/new). Don't open a public issue, discussion, or PR.

Include what you can:

- the affected package and version, or commit
- the steps or request that reproduce it
- what an attacker could do with it

What happens next:

- We aim to acknowledge the report within 3 business days.
- We aim to confirm or rule out the issue and share a fix plan within 10 business days.
- We fix it in a private advisory, release the fix, then publish the advisory. We credit you unless you ask us not to.

Please give us a reasonable time to release a fix before you disclose anything publicly.

## Supported versions

Nothing has been released yet. Until the first release, only `main` gets security fixes.

After that, while Waylo Commerce is before 1.0, only the latest release of each `@waylo-commerce/*` package gets security fixes.

| Version              | Supported |
| -------------------- | --------- |
| `main`               | Yes       |
| Latest `0.x` release | Yes       |
| Older `0.x` releases | No        |

## Scope

In scope: code in this repository and the `@waylo-commerce/*` packages built from it.

Out of scope:

- Vulnerabilities in Medusa itself. Report those to [Medusa](https://github.com/medusajs/medusa/security). Tell us too if Waylo Commerce makes them worse.
- Vulnerabilities in other third-party dependencies, unless our usage causes them.
- A deployment's own configuration, such as weak secrets or open CORS set by the operator.
