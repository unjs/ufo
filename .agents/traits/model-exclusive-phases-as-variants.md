---
name: model-exclusive-phases-as-variants
subject: Application model fields describing one workflow.
requirement: Represent mutually exclusive phases as a Schema-backed union with
  phase-specific data on the corresponding variant. Keep independent facts
  independent; a genuinely binary flag is fine.
applicability: A record whose shape an external or persisted format fixes, such
  as an API contract, a database row or a stored cursor, keeps that shape; model
  the phases where it is decoded into application state.
purpose: An impossible state should not need defensive checks in every reader.
---
