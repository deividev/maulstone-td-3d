export interface StepResult {
  /** Number of fixed logic steps to run this frame. */
  readonly steps: number;
  /** Interpolation factor in [0,1) for the leftover time, for smooth rendering. */
  readonly alpha: number;
}

/**
 * Fixed-timestep accumulator. Converts a variable frame delta into a whole
 * number of fixed logic steps plus an interpolation `alpha`, so simulation is
 * deterministic and independent of frame rate.
 *
 * Pure: holds only the accumulator — no DOM, no rendering. Fully unit-testable.
 */
export class FixedTimestep {
  private accumulator = 0;

  constructor(
    /** Length of one logic step in seconds (e.g. 1/60). */
    readonly stepSeconds: number = 1 / 60,
    /** Max steps per frame; caps work to avoid the spiral of death. */
    readonly maxSteps: number = 5,
  ) {
    if (stepSeconds <= 0) {
      throw new Error('stepSeconds must be greater than 0');
    }
    if (maxSteps < 1) {
      throw new Error('maxSteps must be at least 1');
    }
  }

  /** Advance by one frame's delta (seconds); returns steps to run + alpha. */
  advance(frameDeltaSeconds: number): StepResult {
    this.accumulator += Math.max(0, frameDeltaSeconds);

    let steps = 0;
    while (this.accumulator >= this.stepSeconds && steps < this.maxSteps) {
      this.accumulator -= this.stepSeconds;
      steps += 1;
    }

    // Spiral-of-death guard: if we bailed at maxSteps with time still pending,
    // drop the backlog so the next frame doesn't try to replay it.
    if (this.accumulator >= this.stepSeconds) {
      this.accumulator = 0;
    }

    return { steps, alpha: this.accumulator / this.stepSeconds };
  }

  /** Seconds of unconsumed time currently buffered. */
  get pending(): number {
    return this.accumulator;
  }

  /** Discard any accumulated time. */
  reset(): void {
    this.accumulator = 0;
  }
}
