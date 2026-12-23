---
name: import-folders-through-barrels
subject: Folders whose modules are imported from outside the folder, and those
  imports.
requirement: Give each such folder an `index.ts` that re-exports each module as
  a namespace (`export * as MailInbox from "./MailInbox.ts"`), or by name for a
  module whose one export is named for it (a service class or component), and
  one `#` alias for it in package.json `imports`. From outside the folder,
  import through that alias (`import { MailInbox, PushInbox } from
  "#server/dev"`), never by a relative path into its files or through a
  per-file alias. Inside the folder, import a sibling by its relative path,
  never through the folder's own barrel or alias.
applicability: A folder only its parent's single file reads, such as a server
  feature's `Decks/` beside `Decks.ts`, or a component's own folder, keeps its
  entry file and gets no barrel. Pages get none, since only the root component
  imports them.
purpose: Each folder has one public surface, and a call site reads
  `MailInbox.layer`, not a bare `layer`. Importing a folder's own barrel from
  inside it is an import cycle that can leave values undefined at load time.
---
```ts
// src/server/dev/index.ts
export * as FakePauseRoute from "./FakePauseRoute.ts"
export * as MailInbox from "./MailInbox.ts"
export * as PushInbox from "./PushInbox.ts"
```

```jsonc
// package.json
"imports": {
  "#server/dev": "./src/server/dev/index.ts",
  "#domain": "./src/domain/index.ts"
}
```

```ts
// src/server/main.ts
import { FakePauseRoute, MailInbox, PushInbox } from "#server/dev"
import { Account, Deck } from "#domain"
```
