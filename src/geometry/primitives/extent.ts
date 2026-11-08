/**
 * Smallest and largest value of a list of any length (docs/GROSSE_MODELLE.md, S1).
 * `Math.min(...values)` passes every value as an argument and throws a RangeError
 * ("Maximum call stack size exceeded") from about 125,000 values on; large imported models
 * reach that in sections and views. Same results as Math.min/Math.max: Infinity / -Infinity
 * for an empty list, NaN as soon as one value is NaN.
 */
export function minOf(values: Iterable<number>): number {
  let result = Infinity;
  for (const v of values) {
    if (Number.isNaN(v)) return NaN;
    if (v < result || (v === 0 && result === 0 && Object.is(v, -0))) result = v;
  }
  return result;
}

export function maxOf(values: Iterable<number>): number {
  let result = -Infinity;
  for (const v of values) {
    if (Number.isNaN(v)) return NaN;
    if (v > result || (v === 0 && result === 0 && Object.is(result, -0))) result = v;
  }
  return result;
}
