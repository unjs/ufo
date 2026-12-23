---
name: import-modules-as-namespaces
subject: Imports of a project module's exports.
requirement: Import the module as a namespace named after it, through its
  folder's barrel (`import { Assistant, Deck } from "#domain"`), and name every
  export through it at the call site (`Assistant.WriteSlide`, `Deck.make`,
  `Database.fromArgument`). Don't import a module's exports by name, and don't
  alias them. Don't alias a package's member either (`Menu as KitMenu`,
  `Action as DurableAction`): when a package's name collides with one of the
  project's own, rename the project's thing for what it adds.
applicability: A module whose only export is named after the module (a service
  class `Accounts` in `Accounts.ts`, a component `DeckEditor`) is imported by
  that name, so code reads `Accounts`, not `Accounts.Accounts`. Inside the
  module's own folder, siblings import each other relatively, still as
  namespaces. Effect's barrels (`import { Effect, Layer } from "effect"`)
  already comply.
purpose: "Every call site keeps the context its module carries:
  `Assistant.WriteSlide` and `Database.fromArgument` say where they come from;
  `WriteSlide` and `fromArgument` don't."
---
```diff
- import { AddSlide, AskAssistant, WriteSlide } from "#domain/Assistant"
- import { $match, type Database, fromArgument } from "./Database.ts"
+ import { Assistant } from "#domain"
+ import * as Database from "./Database.ts"

- WriteSlide
- fromArgument(arg)
+ Assistant.WriteSlide
+ Database.fromArgument(arg)
```

A collision with a package is settled in the project's own name:

```diff
- import { Action as DurableAction } from "@foldkit/actions"
- export const Action = UiSchema.TaggedEnum({ … })        // the component's own
+ import { Action } from "@foldkit/actions"
+ export const Operation = UiSchema.TaggedEnum({ … })
```
