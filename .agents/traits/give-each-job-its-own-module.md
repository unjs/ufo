---
name: give-each-job-its-own-module
subject: Logic in any module that does a job other than the module's own.
requirement: Keep each module to its own job. When a module holds logic for a
  different job (reading and defaulting settings, choosing a value from the
  environment, building a resource, parsing or formatting a format, a rule
  other code could reuse), move it into a module named for that job, or into
  the module that already owns it, expose it as a function, service or Layer,
  and import it. A module that wires others together keeps only the wiring.
applicability: A short expression used once that reads more clearly inline
  stays where it is (see `name-domain-decisions`); don't extract a pass-through
  helper.
purpose: Each piece of logic has one home a reader finds by its name, tests on
  its own and can reuse or swap, and each file reads as what it is.
---
```diff
  // server/main.ts: a CLI entry that also decided where files live and read the Vite build
- const filesDirectoryOf = Effect.fnUntraced(function*(database: Database) { … })
- const pagesOf = Effect.gen(function*() { … })

  // node/NodeServer.ts owns the host's settings; AppServer.pagesFromBuild owns reading a build
+ Layer.launch(NodeServer.layerConfig({ database, port }))
```
