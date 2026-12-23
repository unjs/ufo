import { Schema } from "effect";

/**
 * The port given to `withPort` is not an integer from 1 to 65535.
 *
 * @group errors
 */
export class InvalidPort extends Schema.TaggedError<
  InvalidPort,
  { readonly brand: unique symbol }
>()("InvalidPort", {
  // @effect-diagnostics-next-line schemaNumber:off -- the rejected port can be NaN or Infinity
  port: Schema.Union([Schema.String, Schema.Number]),
}) {
  public override get message(): string {
    return `Port "${this.port}" is not valid. A port is an integer from 1 to 65535. Fix: pass a port in that range, or call withoutPort to remove the port.`;
  }
}

/**
 * A placeholder in the template has no value, and `onMissing` is `"Fail"`.
 *
 * @group errors
 */
export class MissingPathParameter extends Schema.TaggedError<
  MissingPathParameter,
  { readonly brand: unique symbol }
>()("MissingPathParameter", {
  parameter: Schema.String,
  template: Schema.String,
}) {
  public override get message(): string {
    return `Path parameter "${this.parameter}" has no value. The template "${this.template}" uses it. Fix: add "${this.parameter}" to the parameters.`;
  }
}

/**
 * A parameter turned a segment into `.` or `..`, or added a host or a scheme. A browser follows
 * those, so the request would go somewhere else than the template describes.
 *
 * @group errors
 */
export class PathTraversal extends Schema.TaggedError<
  PathTraversal,
  { readonly brand: unique symbol }
>()("PathTraversal", {
  path: Schema.String,
  template: Schema.String,
}) {
  public override get message(): string {
    return `Path "${this.path}" leaves the template "${this.template}". A parameter added a "." or ".." segment, a host or a scheme, which browsers follow. Fix: reject these values before you build the path.`;
  }
}

/**
 * The placeholder delimiters are empty, or the same string twice.
 *
 * @group errors
 */
export class InvalidDelimiters extends Schema.TaggedError<
  InvalidDelimiters,
  { readonly brand: unique symbol }
>()("InvalidDelimiters", {
  close: Schema.String,
  open: Schema.String,
  reason: Schema.Literals(["Empty", "Identical"]),
}) {
  public override get message(): string {
    return `Delimiters "${this.open}" and "${this.close}" cannot mark a placeholder. Both must be non-empty and different. Fix: pass a pair such as ["{", "}"].`;
  }
}
