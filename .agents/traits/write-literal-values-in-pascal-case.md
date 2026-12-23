---
name: write-literal-values-in-pascal-case
subject: String literal values that application code defines, in a
  `Schema.Literals` set or a TypeScript union.
requirement: Write a value the application defines in PascalCase, the same as a
  `_tag`, such as `"Idle" | "Applied"` or `"Owner" | "Editor" | "Viewer"`. Keep
  the outside spelling for a value something else defines, such as a CSS, DOM,
  ARIA, HTTP or SQL token, a field name used as a value, or another system's
  wire format.
applicability: This rule decides the spelling of a literal, not whether it
  should be one. When a value needs data of its own, make it a tagged variant;
  `model-exclusive-phases-as-variants` and `tag-each-failure-reason` say when.
  A value already persisted or published keeps its spelling until a migration
  changes it.
purpose: A literal is a variant with no payload. Spelled like one, it becomes a
  tagged variant without a rename, and a reader can tell the application's own
  vocabulary from a borrowed token.
---

```ts
// Avoid
const Role = Schema.Literals(["owner", "editor", "viewer"])
const Outcome = Schema.Literals(["changed", "alreadySatisfied", "memberMissing"])

// Prefer
const Role = Schema.Literals(["Owner", "Editor", "Viewer"])
const Outcome = Schema.Literals(["Changed", "AlreadySatisfied", "MemberMissing"])

// Fine: the spelling belongs to CSS, SQL and the struct's own field names
const Theme = Schema.Literals(["light", "dark"])
const Direction = Schema.Literals(["asc", "desc"])
const SortableField = Schema.Literals(["title", "publishOn"])
```

Effect UI spells its own values this way: `status: "Pending" | "Rebuilding" |
"Awaiting"` in `effect/ui/MessageLog`, `"None" | "Left" | "Center" | "Right"`
in `effect/ui/html/Markdown`, and `Schema.Literals(["All", "League", "Cup"])`
in the `effect/ui/kit/RadioGroup` example.
