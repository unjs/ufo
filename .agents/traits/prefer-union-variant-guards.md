---
name: prefer-union-variant-guards
subject: Single-case checks on typed tagged unions that expose a variant guard.
requirement: Use the guard provided by the union instead of comparing its _tag
  directly. For example, use DeskState.is("Failed")(desk), not desk._tag ===
  "Failed".
applicability: Use the union matcher for exhaustive dispatch. Do not invent a
  guard for a union that has none or treat a tag check on unknown input as
  validation.
purpose: Readers can see which union owns the case, and TypeScript narrows the
  value to that variant.
---
