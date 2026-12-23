# Contributing

Bug fixes and small features are welcome. For a bigger change, open an issue first.

## Set up

You need [Vite+](https://viteplus.dev), which provides `vp` and installs the right Node.js and pnpm.

```sh
vp install         # also patches the type checker and linter with the Effect rules
vp run dev         # tests in watch mode
vp run fix         # write docs/api.md, fix lint, format
vp run test        # the full gate: format, lint, types, knip, tests, coverage
vp run build       # write dist/, and check it with attw and publint
```

The commit hook runs the full gate, and so does CI on Node.js 22, 24 and 26.

## Rules

- A constant type must equal the value at runtime. When it cannot, make the type wide. [ADR 0001](./docs/adr/0001-effect-first-v4.md) has the reasons.
- A bug fix comes with a test that fails without it.
- A new or changed public function has a JSDoc comment with `@example` and `@group`. `docs/api.md` is generated from it, so do not edit the functions there.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), such as `fix(parse): keep the port of an IPv6 host`.

## Tests

| Files | Check |
| --- | --- |
| `tests/*.test.ts` | behaviour |
| `tests/properties.test.ts` | rules that hold for every input, with the platform's `URL` as the reference |
| `tests/types-runtime.test.ts` | that an inferred constant is the value at runtime |
| `tests/*.test-d.ts` | types |
| `tests/wpt-urltestdata.test.ts` | the first `CASE_COUNT` web URLs of the WHATWG test suite |

`EXPECTED_FAILURES` in the last one lists the cases where `parseURL` keeps what a browser rewrites. When a fix makes one pass, remove it from the list. Never add one to make a test pass.

## Release

1. Run `vp run release`. It runs the gate, writes the changelog, and pushes a commit and a tag.
2. The `publish` workflow builds the package and stages it on npm.
3. Check the staged version, then approve it with 2FA: `npm stage approve <id>`.

These settings live outside the repository, and the approval step protects nothing without them:

- npm: the trusted publisher allows `npm stage publish` only, not `npm publish`. The package requires 2FA and disallows tokens.
- GitHub environment `npm`: only `v*` tags can deploy, and a reviewer approves.
- GitHub rulesets: only maintainers can create `v*` tags, and `main` requires `runtime (22)`, `runtime (24)` and `runtime (26)`.
