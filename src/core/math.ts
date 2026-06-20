/**
 * Constrains `value` to the inclusive range [min, max].
 * Pure function — no engine state, safe to unit test without a DOM.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Linear interpolation between `a` and `b` by factor `t` (expected 0..1).
 */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
