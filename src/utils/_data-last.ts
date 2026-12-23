/** The arguments of a function that takes `(input, value)` or, in a pipe, only `(value)`. */
export type DataLastArguments<Value> =
  | readonly [value: Value]
  | readonly [input: string, value: Value];

/**
 * Runs `change` now for `(input, value)`, or returns `(input) => result` for `(value)`. It decides
 * by the number of arguments, so an explicit `undefined` is never taken for the pipe form.
 */
export const applyDataLast = <Value, Result>(
  parameters: DataLastArguments<Value>,
  change: (input: string, value: Value) => Result
): Result | ((input: string) => Result) => {
  if (parameters.length === 1) {
    const [value] = parameters;

    return (input) => change(input, value);
  }

  const [input, value] = parameters;

  return change(input, value);
};
