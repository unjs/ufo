---
name: name-domain-decisions
subject: Nontrivial domain decisions or transformations embedded in application
  handlers.
requirement: Give a decision or transformation a domain-specific name when that
  name explains the enclosing handler better than the mechanics do. Leave a
  short, obvious local expression inline; do not extract a pass-through helper.
purpose: The handler should tell the story of the use case without hiding it
  behind arbitrary helpers.
---
