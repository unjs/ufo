---
name: qualify-variant-constructors
subject: Application call sites constructing a variant from an API that exposes
  constructors on the owning union.
requirement: Call the constructor through its union, such as
  Message.SubmittedSlideForm or SaveState.Failed. Do not destructure it into a
  bare local constructor. Do not invent a namespace or wrapper for APIs that do
  not expose one.
purpose: The call site identifies which message, route or state machine owns the
  variant.
---
