import { beforeEach, describe, expect, it } from 'vitest';
import { FixedTimestep } from '@/core/time/fixed-timestep';

const STEP = 1 / 60;

describe('FixedTimestep', () => {
  let ts: FixedTimestep;

  beforeEach(() => {
    ts = new FixedTimestep(STEP, 5);
  });

  it('produces exactly one step when delta equals the step', () => {
    const { steps, alpha } = ts.advance(STEP);
    expect(steps).toBe(1);
    expect(alpha).toBeCloseTo(0, 6);
  });

  it('produces no steps but reports interpolation alpha for a partial delta', () => {
    const { steps, alpha } = ts.advance(STEP / 2);
    expect(steps).toBe(0);
    expect(alpha).toBeCloseTo(0.5, 6);
  });

  it('accumulates partial deltas across frames into a step', () => {
    const first = ts.advance(STEP / 2);
    expect(first.steps).toBe(0);

    const second = ts.advance(STEP / 2);
    expect(second.steps).toBe(1);
    expect(second.alpha).toBeCloseTo(0, 6);
  });

  it('produces multiple steps for a large delta', () => {
    const { steps } = ts.advance(STEP * 3);
    expect(steps).toBe(3);
  });

  it('clamps to maxSteps to avoid the spiral of death', () => {
    const { steps } = ts.advance(STEP * 1000);
    expect(steps).toBe(5);
    // leftover time is dropped, so the next frame does not replay the backlog
    expect(ts.advance(0).steps).toBe(0);
  });

  it('ignores negative deltas', () => {
    const { steps, alpha } = ts.advance(-1);
    expect(steps).toBe(0);
    expect(alpha).toBeCloseTo(0, 6);
  });

  it('reset clears accumulated time', () => {
    ts.advance(STEP / 2);
    ts.reset();
    expect(ts.advance(STEP / 2).steps).toBe(0);
    expect(ts.pending).toBeCloseTo(STEP / 2, 6);
  });
});
