import { FixedTimestep } from '@/core/time/fixed-timestep';

/** Schedules a callback for the next frame; returns a cancellable handle. */
export type FrameScheduler = (callback: () => void) => number;
export type FrameCanceller = (handle: number) => void;

export interface GameLoopOptions {
  /** Called once per fixed logic step with the step duration in seconds. */
  update: (fixedDeltaSeconds: number) => void;
  /** Called once per frame with interpolation alpha in [0,1). */
  render: (alpha: number) => void;
  stepSeconds?: number;
  maxSteps?: number;
  /** Current time in ms. Injectable for testing; defaults to performance.now. */
  now?: () => number;
  /** Frame scheduler. Injectable for testing; defaults to requestAnimationFrame. */
  requestFrame?: FrameScheduler;
  cancelFrame?: FrameCanceller;
}

/**
 * Game loop that drives a fixed-timestep simulation decoupled from rendering:
 * runs `update` zero or more times in fixed steps, then `render` once per frame.
 *
 * The frame source is injectable, so the loop is unit-testable without a browser.
 */
export class GameLoop {
  private readonly timestep: FixedTimestep;
  private readonly update: (fixedDeltaSeconds: number) => void;
  private readonly render: (alpha: number) => void;
  private readonly now: () => number;
  private readonly requestFrame: FrameScheduler;
  private readonly cancelFrame: FrameCanceller;

  private handle: number | null = null;
  private lastTime = 0;
  private running = false;

  constructor(options: GameLoopOptions) {
    this.timestep = new FixedTimestep(options.stepSeconds, options.maxSteps);
    this.update = options.update;
    this.render = options.render;
    this.now = options.now ?? (() => performance.now());
    this.requestFrame =
      options.requestFrame ?? ((cb) => requestAnimationFrame(() => cb()));
    this.cancelFrame = options.cancelFrame ?? ((h) => cancelAnimationFrame(h));
  }

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = this.now();
    this.timestep.reset();
    this.scheduleNext();
  }

  stop(): void {
    this.running = false;
    if (this.handle !== null) {
      this.cancelFrame(this.handle);
      this.handle = null;
    }
  }

  private scheduleNext(): void {
    this.handle = this.requestFrame(() => this.tick());
  }

  private tick(): void {
    if (!this.running) return;

    const current = this.now();
    const frameDelta = (current - this.lastTime) / 1000;
    this.lastTime = current;

    const { steps, alpha } = this.timestep.advance(frameDelta);
    for (let i = 0; i < steps; i += 1) {
      this.update(this.timestep.stepSeconds);
    }
    this.render(alpha);

    this.scheduleNext();
  }
}
