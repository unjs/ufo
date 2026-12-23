# AGENTS.md — better-ufo

Guidance for AI coding agents working in this repository.

<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at <https://viteplus.dev/guide/>.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp run test`: format, lint, types, knip, tests and coverage.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## Layout

| Path | Content |
| --- | --- |
| `src/index.ts` | the only entry; re-exports flat names |
| `src/parse.ts`, `src/query.ts`, `src/encoding.ts` | parse, query strings, percent-encoding |
| `src/utils/*.ts` | functions that change, join, compare or check a URL |
| `src/schema.ts`, `src/codec.ts`, `src/errors.ts`, `src/to-url.ts` | the Effect side: schemas, codec, tagged errors, platform `URL` |
| `src/_*.ts` | internal. `_split.ts` cuts a URL into parts, and every other module uses it |
| `src/_types.ts` | the same rules at the type level |
| `docs/adr/0001-effect-first-v4.md` | why the API is what it is. Read it before you change a public type or an error |
| `docs/api.md` | generated from JSDoc by `vp run build:docs` |
| `.agents/traits/`, `tools/oxlint/` | Effect style rules, and the lint plugins that enforce them (vendored) |

## Rules

- **A literal type is never wrong.** Change a function and its type in `_types.ts` together, and add a case to `tests/types-runtime.test.ts`. If the type cannot be exact, make it wide.
- **Pure functions return plain values.** Failure is a `Result` with a `Schema.TaggedError`; absence is an `Option`. No `Effect`, service or layer for synchronous work.
- **No `new URL()` in `src/`.** Only `toURL` makes one, through `effect/http/Url`.
- **No platform globals.** The library runs in browsers, workers, Node.js 22+, Deno and Bun. `tsconfig.json` has no Node types on purpose.
- **Fix the code before you disable a lint rule.** A disable needs a reason next to it.
- Conventional Commits.

## Commands

```bash
vp run test     # the full gate, also run by the commit hook and CI
vp run fix      # docs/api.md, lint fixes, format
vp run build    # dist/, checked by attw and publint
```

## Gotchas

- `vp install` runs `prepare`, which patches `typescript`, `tsrs` and Oxlint with the Effect rules (`@effect/tsgo`). After `--ignore-scripts` those rules do not exist.
- Vite+ type-checks and lints on `tsrs`. The override in `pnpm-workspace.yaml` holds it at a version that `@effect/tsgo` supports, so update both together.
- `vite` is an alias of `@voidzero-dev/vite-plus-core`. Leave it.
- Use pnpm through `vp`, never npm or yarn.
- `unjs/ufo#237` and similar references point to the upstream project on purpose.
