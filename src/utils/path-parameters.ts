import { Option, Record, Result } from "effect";

import * as Segments from "../_segments";
import * as Split from "../_split";
import type {
  ExactPathParameters,
  PathParametersFor,
  WithPathParametersError,
  WithPathParametersResult,
} from "../_types";
import * as Encoding from "../encoding";
import * as Errors from "../errors";

export interface WithPathParametersOptions {
  /** The text before and after a placeholder name. The default is `["{", "}"]`. */
  delimiters?: readonly [open: string, close: string];
  /**
   * What to do with a placeholder that has no value: `"Leave"` it in the path (the default), `"Fail"`
   * with `MissingPathParameter`, or write an `"Empty"` text.
   */
  onMissing?: "Leave" | "Fail" | "Empty";
}

type Parameters = Readonly<Record<string, string | number>>;

interface Placeholder {
  /** The template text between the previous placeholder and this one. */
  readonly before: string;
  readonly name: string;
  /** The placeholder with its delimiters. */
  readonly raw: string;
}

/** Finds the placeholders without a regex, so the time is linear for any delimiters. */
const scanTemplate = (template: string, open: string, close: string) => {
  const placeholders: Placeholder[] = [];
  let position = 0;

  while (position < template.length) {
    const openAt = template.indexOf(open, position);
    const closeAt = openAt === -1 ? -1 : template.indexOf(close, openAt + open.length + 1);

    if (closeAt === -1) {
      break;
    }

    const next = closeAt + close.length;

    placeholders.push({
      before: template.slice(position, openAt),
      name: template.slice(openAt + open.length, closeAt).trim(),
      raw: template.slice(openAt, next),
    });

    position = next;
  }

  return { placeholders, rest: template.slice(position) };
};

/** What decides where a URL leads, apart from the text of its segments. */
const routeOf = (url: string) => {
  const text = Split.stripNoise(url);
  const scheme = Split.schemeOf(text);
  const afterScheme = text.slice(scheme.length);
  const slashes = Split.countAuthoritySlashes(scheme === "" ? "" : "http:", afterScheme);
  const [authority] = Split.splitAt(slashes === 0 ? "" : afterScheme.slice(slashes), /[/\\?#]/u);

  return {
    dotSegments: Segments.countDotSegments(url),
    schemes: scheme === "" ? 0 : 1,
    slashes,
    userinfos: authority.split("@").length,
  };
};

/** `true` when the values added a dot segment, a scheme or a host that plain values do not add. */
const changesRoute = (path: string, plainPath: string): boolean => {
  const route = routeOf(path);
  const plain = routeOf(plainPath);

  return (
    route.dotSegments > plain.dotSegments ||
    route.schemes > plain.schemes ||
    route.slashes > plain.slashes ||
    route.userinfos > plain.userinfos
  );
};

export function withPathParameters<
  const Template extends string,
  const Values extends PathParametersFor<Template>,
>(
  template: Template,
  parameters: ExactPathParameters<Template, Values>
): WithPathParametersResult<Template, Values>;
export function withPathParameters<
  const Template extends string,
  const Options extends WithPathParametersOptions,
  const Values extends PathParametersFor<Template, Options>,
>(
  template: Template,
  parameters: ExactPathParameters<Template, Values, Options>,
  options: Options
): WithPathParametersResult<Template, Values, Options>;
export function withPathParameters<
  const Options extends WithPathParametersOptions & { onMissing: "Empty" | "Leave" },
>(
  template: string,
  parameters: Parameters,
  options: Options
): Result.Result<string, WithPathParametersError<Options>>;
/**
 * Fills the placeholders of a path template. Each value is encoded, so it stays inside its segment.
 *
 * A value that makes a segment `.` or `..`, or that adds a host or a scheme, fails with
 * `PathTraversal`, because a browser would leave the path of the template. The other errors depend
 * on the options.
 *
 * @example
 *
 * ```js
 * withPathParameters("/users/{id}", { id: "a/b" }); // Result.succeed("/users/a%2Fb")
 * withPathParameters("/users/{id}/posts", { id: ".." }); // fails with PathTraversal
 *
 * withPathParameters("/users/:id:", { id: 1 }, { delimiters: [":", ":"] });
 * // fails with InvalidDelimiters, because both are the same
 * ```
 *
 * @group paths
 */
export function withPathParameters(
  template: string,
  parameters: Parameters,
  { delimiters = ["{", "}"], onMissing = "Leave" }: WithPathParametersOptions = {}
): Result.Result<
  string,
  Errors.InvalidDelimiters | Errors.MissingPathParameter | Errors.PathTraversal
> {
  const [open, close] = delimiters;

  if (open === "" || close === "") {
    return Result.fail(new Errors.InvalidDelimiters({ close, open, reason: "Empty" }));
  }

  if (open === close) {
    return Result.fail(new Errors.InvalidDelimiters({ close, open, reason: "Identical" }));
  }

  const { placeholders, rest } = scanTemplate(template, open, close);

  // Only own keys are read, so a template cannot reach the prototype.
  const valueOf = (name: string): Option.Option<string | number> =>
    Record.get(parameters, name).pipe(Option.flatMap(Option.fromUndefinedOr));

  const missing = placeholders.find(({ name }) => Option.isNone(valueOf(name)));

  if (onMissing === "Fail" && missing !== undefined) {
    return Result.fail(new Errors.MissingPathParameter({ parameter: missing.name, template }));
  }

  const fill = (write: (value: string | number) => string): string =>
    placeholders
      .map(
        ({ before, name, raw }) =>
          before +
          valueOf(name).pipe(
            Option.orElse(() => (onMissing === "Empty" ? Option.some("") : Option.none())),
            Option.match({ onNone: () => raw, onSome: write })
          )
      )
      .join("") + rest;

  const path = fill(Encoding.encodeParam);

  return changesRoute(
    path,
    fill(() => "xx")
  )
    ? Result.fail(new Errors.PathTraversal({ path, template }))
    : Result.succeed(path);
}
