---
name: constrain-match-results-once
subject: TypeScript matches whose branches need a common result type.
requirement: Constrain the result at the enclosing match or handler contract and
  let the branches infer it. Do not repeat annotations or cast individual branch
  results to force agreement. Leave a fully inferred match unannotated.
purpose: A wrong branch should produce a type error rather than be hidden by an
  assertion.
---
