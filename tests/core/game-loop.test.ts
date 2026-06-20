import { describe, expect, it, vi } from 'vitest';
import { GameLoop } from '@/core/loop/game-loop';

const STEP = 1 / 60;

/** Builds a manually-driven loop so frames can be advanced deterministically. */
function makeHarness() {
  let scheduled: (() => void) | null = null;
  let time = 0;
  const updates: number[] = [];
  const renders: number[] = [];

  const loop = new GameLoop({
    stepSeconds: STEP,
    maxSteps: 5,
    now: () => time,
    requestFrame: (cb) => {
      scheduled = cb;
      return 1;
    },
    cancelFrame: vi.fn(),
    update: (dt) => updates.push(dt),
    render: (alpha) => renders.push(alpha),
  });

  return {
    loop,
    updates,
    renders,
    setTime: (ms: number) => {
      time = ms;
    },
    tick: () => {
      const cb = scheduled;
      scheduled = null;
      cb?.();
    },
    hasScheduled: () => scheduled !== null,
  };
}

describe('GameLoop', () => {
  it('is not running until started', () => {
    const h = makeHarness();
    expect(h.loop.isRunning).toBe(false);
  });

  it('runs one fixed update and one render for a single-step frame', () => {
    const h = makeHarness();
    h.loop.start();
    h.setTime(1000 * STEP); // exactly one step later (ms)
    h.tick();

    expect(h.updates).toHaveLength(1);
    expect(h.updates[0]).toBeCloseTo(STEP, 6);
    expect(h.renders).toHaveLength(1);
  });

  it('renders every frame even without a full step, passing interpolation alpha', () => {
    const h = makeHarness();
    h.loop.start();
    h.setTime(1000 * STEP * 0.5);
    h.tick();

    expect(h.updates).toHaveLength(0);
    expect(h.renders).toHaveLength(1);
    expect(h.renders[0]).toBeCloseTo(0.5, 6);
  });

  it('stops scheduling further frames after stop()', () => {
    const h = makeHarness();
    h.loop.start();
    h.loop.stop();
    expect(h.loop.isRunning).toBe(false);

    h.setTime(1000 * STEP);
    h.tick();
    expect(h.updates).toHaveLength(0);
    expect(h.renders).toHaveLength(0);
  });

  it('keeps scheduling subsequent frames while running', () => {
    const h = makeHarness();
    h.loop.start();
    h.setTime(1000 * STEP);
    h.tick();
    expect(h.hasScheduled()).toBe(true);
  });
});
