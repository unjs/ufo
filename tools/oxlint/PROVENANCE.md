# Provenance

## Own lint and format base

`tools/oxlint/base.ts` follows the layout of malsync-ext's `tools/oxlint/base.ts`: all Oxlint categories at `error`, the plugins that config enabled plus `vitest` for this repository's test rules, `vite-plus/prefer-vite-plus-imports` at `error`, and the explicit exception list this URL library needs (overloads, JSDoc, script-scheme guards and literal-preserving types). Format options in `vite.config.ts` are the same as malsync-ext's, with `printWidth` kept at `100`.

## Official Effect-native presets

`vite.config.ts` extends `recommended` and `effectNative` from `@effect/tsgo/oxlint-presets` 0.79.0. `base.ts` turns off the few rules that conflict with this repository.

## Plugin API and versions

The Oxlint plugins import `vite-plus/lint/plugins`; `@oxlint/plugins` is not a separate dependency. `vite-plus` is pinned to `1.11.1`, `@effect/tsgo` to `0.79.0`, `tsrs` is overridden to `7.1.0`, and `vite` is aliased to `npm:@voidzero-dev/vite-plus-core@8.4.4001`.

## Vendored from rat-stack

Vendored from [joelhooks/rat-stack](https://github.com/joelhooks/rat-stack) at commit `0f6ca4b38440d758cf0a80f54621eb101317c1ed` (2026-12-09), MIT licensed. See `LICENSE-rat-stack`.

### Copied verbatim

- `anti-slop/**` from `tools/oxlint/anti-slop/**` (itself vendored from [dmmulroy/anti-slop](https://github.com/dmmulroy/anti-slop) at `c44ef22ca116d0ba62a3ff663a0bd13a3f3fa40b`; see `anti-slop/UPSTREAM.md` and `anti-slop/LICENSE`).
- `landmines/**` from `tools/oxlint/landmines/**` (itself vendored from [interfere-inc/landmines](https://github.com/interfere-inc/landmines) at `2536897dfd8cd57fb33b1eeadbb42b58a7f9de13`; see `landmines/UPSTREAM.md` and `landmines/LICENSE`).

### Copied unchanged

- `oxlint-plugin-effect-tests.ts` from `scripts/oxlint-plugin-effect-tests.ts`.
- `oxlint-plugin-no-comments.ts` from `scripts/oxlint-plugin-no-comments.ts`.

## effect-traits

- `tools/oxlint/effect-traits/**` is copied from [devinjameson/effect-traits](https://github.com/devinjameson/effect-traits) at commit `4ca5a38` (2026-12-19), as carried by malsync-ext. Only the `effect` plugin is copied (`effect.ts`, `source.ts`, and `effect/**`); `effect-ui.ts` and its rules are omitted because this repository has no UI.
- `.agents/traits/**` is copied unchanged from the same source at the same commit, except UI-only and malsync-specific trait files. Excluded from formatting and lint in `vite.config.ts`.
- The source has no `LICENSE` file, but its README explicitly tells projects to copy and commit the rules into their repositories. The `effect` plugin rules are registered at `error`: `dispatch-unions-exhaustively`, `keep-effect-import-names`, `prefer-effect-array-helpers`, `separate-yields-from-the-return` and `use-named-combinators`.

## Not copied

- `oxlint-plugin-patterns.ts`, `oxlint-plugin-boundaries.ts`, `oxlint-plugin-project.ts` and `oxlint-plugin-page-dom.ts`: specific to other repositories and not part of this library.
