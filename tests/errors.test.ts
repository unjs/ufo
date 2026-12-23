import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import {
  InvalidDelimiters,
  InvalidPort,
  MissingPathParameter,
  PathTraversal,
  withPort,
} from "../src";

describe("errors", () => {
  it("invalidPort carries the rejected port and a message", () => {
    const error = new InvalidPort({ port: 0 });

    expect(error.port).toBe(0);
    expect(error.message).toBe(
      'Port "0" is not valid. A port is an integer from 1 to 65535. Fix: pass a port in that range, or call withoutPort to remove the port.'
    );
  });

  it("missingPathParameter carries the parameter and template and a message", () => {
    const error = new MissingPathParameter({ parameter: "id", template: "/u/{id}" });

    expect(error.parameter).toBe("id");
    expect(error.template).toBe("/u/{id}");
    expect(error.message).toBe(
      'Path parameter "id" has no value. The template "/u/{id}" uses it. Fix: add "id" to the parameters.'
    );
  });

  it("pathTraversal carries the path and template and a message", () => {
    const error = new PathTraversal({ path: "/u/..", template: "/u/{id}" });

    expect(error.path).toBe("/u/..");
    expect(error.template).toBe("/u/{id}");
    expect(error.message).toBe(
      'Path "/u/.." leaves the template "/u/{id}". A parameter added a "." or ".." segment, a host or a scheme, which browsers follow. Fix: reject these values before you build the path.'
    );
  });

  it("invalidDelimiters carries both delimiters and the reason and a message", () => {
    const error = new InvalidDelimiters({ close: "%", open: "%", reason: "Identical" });

    expect(error.open).toBe("%");
    expect(error.close).toBe("%");
    expect(error.reason).toBe("Identical");
    expect(error.message).toBe(
      'Delimiters "%" and "%" cannot mark a placeholder. Both must be non-empty and different. Fix: pass a pair such as ["{", "}"].'
    );
  });

  it.effect("a failed Result becomes an Effect error that is caught by tag", () =>
    Effect.gen(function* () {
      const port = yield* Effect.fromResult(withPort("http://a.com/x", 0)).pipe(
        Effect.catchTag("InvalidPort", (error) => Effect.succeed(error.port))
      );

      expect(port).toBe(0);
    })
  );
});
