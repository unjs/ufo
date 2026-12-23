---
name: name-parameters-with-an-object
subject: Application-owned functions that take several parameters.
requirement: Past the function's main subject, such as the service or value it
  acts on, pass several related parameters as one readonly object with named
  fields, for example `importBatch(journal, { remoteId, nextSequence, entries
  })`. Do this whenever two of them share a type or a call site would otherwise
  read as a row of unlabeled values.
applicability: One or two parameters whose roles are obvious from the
  function's name may stay positional. Callbacks whose shape an API fixes, such
  as `(item, index)`, keep it.
purpose: A call site says what each argument means, and arguments of the same
  type can't be swapped silently.
---
