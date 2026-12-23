---
name: derive-tagged-constructors
subject: Construction of application-owned tagged variants.
requirement: Define the cases once. Use their schema-provided constructors when
  available; otherwise derive constructors from the union type with
  Data.taggedEnum. Do not repeat _tag literals at call sites or write a parallel
  set of factories.
applicability: This is about constructing typed values, not testing raw wire
  payloads or adding tags to ordinary records.
purpose: Adding or renaming a case should require changing only its definition,
  not a second list of constructors.
---
