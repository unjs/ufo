---
name: declare-each-list-once
subject: Collections of definitions, such as RPC groups, routes, handler sets
  and registries.
requirement: Declare each area's collection once, where its contract lives, and
  build larger collections by merging the smaller ones. Don't keep a second
  list that must agree with the first, and don't write one flat list across
  areas.
purpose: Adding or removing an item is one edit, nothing can drift out of step,
  and the collection shows how the app is organized.
---
```diff
- export const Api = Group.make(WatchDecks, GetDeck, …, AddComment, …, DeckPresence.Join, …)
- const Rpcs = Group.make(WatchDecks, GetDeck, …) // again, in the handler file
+ export const group = Group.make(WatchDecks, GetDeck, …)           // api/Decks.ts
+ export const Api = Group.merge(Decks.group, Comments.group, …)    // api/Api.ts
+ Decks.group.toLayer(…)                                            // server/Decks/rpc.ts
```
