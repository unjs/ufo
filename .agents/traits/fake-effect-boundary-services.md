---
name: fake-effect-boundary-services
subject: >-
  Test layers that replace a service so the code under test runs without the
  outside world.
requirement: >-
  When Effect provides the service at the boundary (such as `HttpClient`,
  `Socket.WebSocketConstructor`, `KeyValueStore` or `FileSystem`), replace
  that service and run the project's own services built on it for real.
  Script what the far side sends and assert on what was sent; do not
  reimplement the far side (a simulated server, room or other players) in
  the test.
applicability: >-
  Does not apply to tests that never run effects, such as Story and Scene
  tests that resolve Commands directly. If a project service provides the
  boundary service itself, give it a layer that requires it instead, so a
  test can supply the fake.
purpose: >-
  Wrappers, codecs and connection handling are where integration bugs live,
  and a stub of the project's own service skips them. Effect's boundary
  services are small and made to be replaced, so the fake stays dumb, while a
  rebuilt far side is a second implementation that still bypasses the
  transport.
---
```ts
// Instead of: stubbing the project's service and simulating the room behind it
const link = RaceLink.of({
  join: () => Stream.fromQueue(inbox),
  tell: (message) => deliver(Room.hear(seats, { from: "me", message, seed }))
})

// Write: a layer that needs the boundary service, and a fake socket
export class RaceLink extends Context.Service<RaceLink, { /* … */ }>()("RaceLink") {
  static readonly layer = Layer.effect(RaceLink, /* uses Socket.WebSocketConstructor */)
  static readonly layerWebSocket = RaceLink.layer.pipe(
    Layer.provide(Socket.layerWebSocketConstructorGlobal)
  )
}

const page = RacePageNoDeps.pipe(Component.provide(
  TellRoom.layer.pipe(
    Layer.provideMerge(RaceLink.layer),
    Layer.provide(Layer.succeed(Socket.WebSocketConstructor, fakeSocket))
  )
))
yield* room.say(Race.FromRoom.cases.Lobby.make({ players: 3, busy: false }))
yield* room.heardUntil(Race.ToRoom.guards.RequestedStart)
```

Keep the fake to the boundary's own interface: push scripted frames in, record what goes out. Test
the far side's logic in its own tests, and check that both sides agree in one real client/server
test.
