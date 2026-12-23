---
name: name-composed-definitions
subject: Definitions built by composing others, such as refined schemas,
  narrowed policies, merged groups and layered services.
requirement: Compose where the definition is declared and give the result a
  name; call sites refer to that name rather than writing the composition
  inline.
applicability: A one-off composition used at a single call site, whose meaning
  is obvious there, may stay inline.
purpose: Each rule a reader or reviewer reasons about has one name and one
  place, and call sites say what they use rather than how it was built.
---
```diff
- policy: canViewDeck.pipe(Policy.narrow("Deck.sharing", ["person"]))
+ export const canSeeSharing = canViewDeck.pipe(Policy.narrow("Deck.sharing", ["person"]))
+ policy: canSeeSharing
```
