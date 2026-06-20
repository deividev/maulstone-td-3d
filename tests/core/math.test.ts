import { describe, expect, it } from 'vitest';
import { clamp, lerp } from '@/core/math';

describe('clamp', () => {
  it('returns the value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('clamps to the lower bound', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it('clamps to the upper bound', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('handles equal bounds', () => {
    expect(clamp(7, 5, 5)).toBe(5);
  });
});

describe('lerp', () => {
  it('returns the start at t=0', () => {
    expect(lerp(0, 10, 0)).toBe(0);
  });

  it('returns the end at t=1', () => {
    expect(lerp(0, 10, 1)).toBe(10);
  });

  it('interpolates at the midpoint', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
  });
});
