---
name: dispatch-unions-exhaustively
subject: Application-owned TypeScript that selects behavior by case.
requirement: Do not use switch. For full dispatch on a closed union use its own
  matcher or typed handler record; otherwise use an exhaustive Effect match
  (Match.tagsExhaustive for tagged values). A single guard can be an if. For
  intentionally partial matches, handle the selected cases and name the fallback
  rather than pretending the match is exhaustive.
applicability: An open set the application doesn't own, such as the node types
  of a parser's AST or an external protocol's method names, has no exhaustive
  form; handle the cases it needs and name the fallback, as for a partial
  match.
purpose: Case analysis should show whether a new variant requires a decision.
---
