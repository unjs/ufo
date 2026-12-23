---
name: test-each-behaviour-at-its-cheapest-depth
subject: Which tests a project keeps, and the depth each one runs at (a pure
  function, a Story, a Scene, a command against its service, a Play, a host
  with a store, a browser).
requirement: >-
  Test a behaviour once, at the cheapest depth that can show it. Before adding
  or keeping a test, name a change to the code that would make it fail while
  the closest cheaper test still passed; if there is none, the test repeats
  that one, so move any assertion only it makes into the cheaper test and
  delete it. Run on a second store only when the store is what differs (its
  SQL, locks, clock, migrations or transactions), and in a browser only for a
  real lifetime or interaction. Assert exact wording, bytes or counts only
  where the words, the stored format or the number of effects is the decision.
  Do not set a target by file, depth, case count or line count.
applicability: >-
  A long sequence that exposed a real race or ordering fault stays as it is,
  named for the fault, even when shorter tests touch the same code. A
  generated or property test that explores orders nobody wrote down is not a
  repeat of the directed tests beside it.
purpose: >-
  Every test in the suite can catch a mistake nothing cheaper catches, so a
  failure says where the fault is and the suite's time is spent on evidence,
  not on the same proof at several depths.
---
The order to reach for, cheapest first:

1. A pure function's own test, or a Story for an `update`.
2. A Scene for a binding, an accessible result or a child's event.
3. A command run against its service, for the payload it sends and how it translates a failure.
4. A Play, when a real child, service, query, remount or interruption has to take part.
5. A host with a real store, when the behaviour is the store's: a transaction, a lock, a migration, a second process.
6. A browser, when the behaviour is the browser's: focus, a caret, a download, a service worker.

```diff
  // Saving.test.ts, run on SQLite and PostgreSQL through a whole application
- it.effect("merges two edits to one line in either order", …)   // Collaboration.test.ts already shows this on the pure document
+ it.effect("reopens with the stored order and authors after two hosts save together", …)
```

The first case would still pass after any change that breaks only storage, and fails only for changes the pure test already catches. The second fails when the stored order or the cross-host save breaks, which no cheaper test can see.
