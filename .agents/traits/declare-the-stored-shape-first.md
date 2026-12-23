---
name: declare-the-stored-shape-first
subject: Schemas for one thing at several boundaries, such as what is stored,
  what a request carries and what a screen shows.
requirement: >-
  Declare the narrowest shape first (what is stored, or what the person
  supplies) and build each wider schema by adding to it:
  `Schema.Struct({ ...Stored.fields, computed })`. Do not obtain a schema by
  taking fields away from a wider one, whether by destructuring its `fields`
  and spreading the rest or by `omit`.
applicability: >-
  Picking a few named fields for a deliberately small projection
  (`Struct.pick`) is not covered: that names what it keeps. A schema from a
  library or another team that you can only narrow is not covered either.
purpose: >-
  Each schema says what it contains. A schema built by subtraction silently
  gains every field later added to the wider one, including a computed or
  private field that was never meant to be stored or sent.
---
```diff
- export const RequestView = Schema.Struct({ requestId: RequestId, deckId: Deck.Id, prompt: RequestPrompt, state: DraftState, canDecide: Schema.Boolean })
- const { requestId, canDecide, ...stored } = RequestView.fields
- export const RequestState = Schema.Struct(stored)
+ export const RequestState = Schema.Struct({ deckId: Deck.Id, prompt: RequestPrompt, state: DraftState })
+ export const RequestView = Schema.Struct({
+   requestId: RequestId,
+   ...RequestState.fields,
+   canDecide: Schema.Boolean
+ })
```

In the first form, a field later added to `RequestView` for the screen is stored too, and nothing says so.
