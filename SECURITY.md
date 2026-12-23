# Security Policy

## Reporting a Vulnerability

To report a security vulnerability in `better-ufo`:

1. **GitHub Private Security Advisory**: <https://github.com/silverfish2525/better-ufo/security/advisories/new>

We aim to acknowledge reports within 72 hours and to ship a fix or mitigation within 2 weeks for confirmed vulnerabilities.

### Supported versions

Only the latest published minor of `better-ufo` receives security fixes. CI tests Node.js 22, 24 and 26. Older versions are not supported.

### Scope

Please report:

- URL parsing bugs that allow protocol injection, open-redirect, or host spoofing via `parseURL`, `joinURL`, `withBase`, `normalizeURL`, or any other public API.
- Encoding/decoding inconsistencies that enable XSS via `encodeQueryValue`, `decodePath`, or similar.
- Prototype pollution in query-string parsing.
- Supply chain issues (dependency confusion, malicious commits, compromised releases).

### Out of scope

- Differences from `unjs/ufo` that the [migration guide](https://github.com/silverfish2525/better-ufo/blob/main/docs/migration-v4.md) or the changelog lists as intended.
- `parseURL` keeping text that a browser rewrites, such as `http:evil.com` or `http://256`. Use `toURL` to decide if a host is allowed.
- Test-only files under `tests/fixture/` (WPT `urltestdata.json`, `toascii.json` are copied verbatim from the WHATWG test suite).

## Supply chain

- **No stored npm token.** GitHub Actions signs in to npm with OIDC (trusted publishing), and each release has provenance. Check it with `npm audit signatures`.
- **Two steps to release.** The workflow only stages a version. A maintainer approves it with 2FA. This needs the npm settings that [CONTRIBUTING.md](https://github.com/silverfish2525/better-ufo/blob/main/CONTRIBUTING.md#release) lists.
- **An isolated release job.** The job that can sign in to npm installs no dependencies and uses no cache.
- **Pinned inputs.** Actions are pinned to a commit, and `pnpm-lock.yaml` is committed. Renovate waits 7 days after a release before it opens an update.
