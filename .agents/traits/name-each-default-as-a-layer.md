---
name: name-each-default-as-a-layer
subject: The choices a host or entry makes for an Effect application, such as
  which mail sender, which store, which limits, and whether a feature is on.
requirement: >-
  Make each choice a named layer the entry merges, including the choice to
  have none (`EmailServices.noMail`, `Providers.noPush`) and the product's own
  defaults (`ImportServices.defaults`). Do not give a constructor an optional
  option with a default hidden inside it, and do not let a feature be switched
  off by leaving a setting or a provider out. A required service is a
  `Context.Service`, not a `Context.Reference` whose default stands in for a
  provider nobody supplied.
applicability: >-
  A `Context.Reference` is right for a real setting with a sensible value
  everywhere, such as a timing. An option that is a property of one call, not
  of the host (a page size, a timeout for this request), stays an argument.
  A "none" layer must do nothing: it must not accept work and report a
  failure, which spends a retry on something that was never going to happen.
purpose: >-
  Reading the entry shows everything the host chose, a forgotten provider is a
  compile error naming the service, and swapping an implementation is
  replacing one named layer.
---
```diff
- export const layer = (options?: { readonly mail?: MailSender; readonly secureCookies?: boolean }) => …
- // entry: Server.layer()            mail is off because nothing was passed
+ export const local = Layer.mergeAll(common, EmailServices.noMail, Providers.noPush, LocalMedia.provider)
+ // entry: leaving EmailServices.noMail out fails to compile, naming EmailServices.MailAdapter
```
