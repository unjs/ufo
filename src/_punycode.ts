import { Array, Number } from "effect";

/** Punycode (RFC 3492): writes a domain label that is not ASCII with ASCII letters only. */

const BASE = 36;
const THRESHOLD_RANGE = { maximum: 26, minimum: 1 };
const FIRST_NON_ASCII = 128;

/** The digits are `a` to `z`, then `0` to `9`. */
const digitOf = (value: number): string => "abcdefghijklmnopqrstuvwxyz0123456789".charAt(value);

/** The next bias, from how far the last code point was. */
const adaptBias = (delta: number, handled: number, isFirst: boolean): number => {
  let rest = Math.floor(delta / (isFirst ? 700 : 2));
  let bias = 0;

  rest += Math.floor(rest / handled);

  while (rest > 455) {
    rest = Math.floor(rest / 35);
    bias += BASE;
  }

  return bias + Math.floor((36 * rest) / (rest + 38));
};

/** A number as digits whose thresholds depend on the bias. */
const writeInteger = (value: number, bias: number): string => {
  let digits = "";
  let rest = value;

  for (let position = BASE; ; position += BASE) {
    const threshold = Number.clamp(position - bias, THRESHOLD_RANGE);

    if (rest < threshold) {
      return digits + digitOf(rest);
    }

    const range = BASE - threshold;

    digits += digitOf(threshold + ((rest - threshold) % range));
    rest = Math.floor((rest - threshold) / range);
  }
};

/** The label without its `xn--` prefix. It takes quadratic time, so the caller limits the length. */
export const encodePunycode = (label: string): string => {
  const points = Array.fromIterable(label).map((character) => character.codePointAt(0) ?? 0);
  const ascii = points.filter((point) => point < FIRST_NON_ASCII);

  const others = Array.dedupe(points.filter((point) => point >= FIRST_NON_ASCII)).toSorted(
    Number.Order
  );

  let output = String.fromCodePoint(...ascii) + (Array.isReadonlyArrayEmpty(ascii) ? "" : "-");
  let handled = ascii.length;
  let previous = FIRST_NON_ASCII;
  let bias = 72;
  let delta = 0;

  for (const current of others) {
    delta += (current - previous) * (handled + 1);

    for (const point of points) {
      if (point < current) {
        delta += 1;
      } else if (point === current) {
        output += writeInteger(delta, bias);
        bias = adaptBias(delta, handled + 1, handled === ascii.length);
        handled += 1;
        delta = 0;
      }
    }

    delta += 1;
    previous = current + 1;
  }

  return output;
};
