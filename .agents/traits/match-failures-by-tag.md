---
name: match-failures-by-tag
subject: Application-owned Effect code that tells tagged failures apart, to
  recover from one, translate it, or choose what a person is told.
requirement: >-
  Use Effect's own matchers on the typed failure: `Effect.catchTag` or
  `Effect.catchTags` to recover, `Match.tags` or `Match.tagsExhaustive` (or the
  union's own matcher) to translate, `Predicate.isTagged` for a single case.
  Where the set of failures is closed, make the match exhaustive, with no
  fallback answer. Do not classify failures with a chain of `instanceof` tests,
  and do not widen the failure to `unknown` before classifying it.
applicability: >-
  An `instanceof` test on a value that is not a tagged failure (a DOM node, a
  `Date`, an error thrown by a library that has no tag) is not covered. At a
  boundary that really receives `unknown`, such as a thrown value caught from
  outside Effect, decode or wrap it into a tagged failure first and match
  after that.
purpose: >-
  A new failure is a compile error at each place that has to decide about it.
  An `instanceof` chain with a fallback compiles when a case is forgotten, and
  the forgotten failure gets the fallback's answer.
---
```diff
- const errorResponse = (error: unknown) => {
-   if (error instanceof Account.SessionExpired || error instanceof Account.SignedOut) {
-     return json(sessionFailure(error), 401)
-   }
-   return json({ error: "InvalidRequest" }, 400)
- }
+ const errorResponse = Match.type<Account.SessionExpired | Account.SignedOut | InvalidBody>().pipe(
+   Match.tagsExhaustive({
+     SessionExpired: (error) => json(sessionFailure(error), 401),
+     SignedOut: (error) => json(sessionFailure(error), 401),
+     InvalidBody: () => json({ error: "InvalidRequest" }, 400)
+   })
+ )
```

In the first form a third session failure, added later, is answered 400 "InvalidRequest" and nothing fails to compile. In the second it does not compile until someone decides.

See [`tag-each-failure-reason`](tag-each-failure-reason.md) for declaring the failures and [`dispatch-unions-exhaustively`](dispatch-unions-exhaustively.md) for unions that are not failures.
