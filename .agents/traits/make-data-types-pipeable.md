---
name: make-data-types-pipeable
subject: Public data types and the functions that refine them in a library
  package.
requirement: Every public data type implements `Pipeable`, and every function
  that refines one has a data-last form through `Function.dual`, so callers can
  write `value.pipe(step)` as with Effect's own types.
applicability: Library packages. Application code uses what the libraries give
  it.
purpose: A library's types compose the way Effect's do, so callers pipe instead
  of nesting and never have to learn which types support it.
---
```diff
- export const WatchComments = Agent.callable(Entity.view("WatchComments", { … }))
+ export const WatchComments = Entity.view("WatchComments", { … }).pipe(Agent.callable)
```
