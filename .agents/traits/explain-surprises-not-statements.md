---
name: explain-surprises-not-statements
subject: Comments in application code, doc comments included.
requirement: Keep comments rare. Keep a comment only when it points out
  genuinely surprising behavior the code can't show, such as a platform or
  library quirk, a timing or ordering constraint, a workaround and its reason,
  or an invariant that isn't visible where it matters. Remove comments that
  narrate or restate the code, summarize functions or branches, label sections,
  leave inline issue or decision prose, or document ordinary behavior, doc
  comments included, and prefer a precise name or clearer structure. Trim a
  kept comment to the surprising fact.
applicability: Tool directives such as lint and type-check suppressions,
  `/// <reference>` lines and license headers aren't explanatory comments and
  stay. Files copied unchanged from another project keep their comments. A bare
  reference to an outside source the code must follow, such as a specification
  section, a requirement ID or the upstream code a port reproduces, stays,
  trimmed to the reference; prose around it follows the requirement. Public API
  JSDoc on published library exports is governed by its own documentation rules;
  internal comments inside libraries still follow this rule.
purpose: Rare comments stand out as real warnings carrying knowledge a careful
  reader couldn't recover from the code. Narration and routine documentation go
  stale and bury the few comments that matter.
---
