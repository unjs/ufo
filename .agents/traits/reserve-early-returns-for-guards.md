---
name: reserve-early-returns-for-guards
subject: Application-owned TypeScript functions with branching returns.
requirement: Use a braced early return for a real precondition, stale input or
  other stop case. When both outcomes are ordinary alternatives and a statement
  is appropriate, use an explicit braced if/else rather than making the first
  alternative look like a guard.
purpose: The shape of the branch should distinguish an exceptional exit from a
  normal choice.
---
