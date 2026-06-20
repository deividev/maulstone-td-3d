import type { InputDevice, InputSource } from '@/input/input-manager';

/**
 * Keyboard + mouse source. Event-driven: maintains the set of currently held
 * inputs in canonical id format (`key:<code>`, `mouse:<button>`).
 */
export class KeyboardMouseSource implements InputSource {
  readonly device: InputDevice = 'keyboard-mouse';
  private readonly active = new Set<string>();

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    this.active.add(`key:${e.code}`);
  };
  private readonly onKeyUp = (e: KeyboardEvent): void => {
    this.active.delete(`key:${e.code}`);
  };
  private readonly onMouseDown = (e: MouseEvent): void => {
    this.active.add(`mouse:${e.button}`);
  };
  private readonly onMouseUp = (e: MouseEvent): void => {
    this.active.delete(`mouse:${e.button}`);
  };
  private readonly onBlur = (): void => {
    this.active.clear();
  };

  constructor(private readonly target: Window = window) {}

  attach(): void {
    this.target.addEventListener('keydown', this.onKeyDown);
    this.target.addEventListener('keyup', this.onKeyUp);
    this.target.addEventListener('mousedown', this.onMouseDown);
    this.target.addEventListener('mouseup', this.onMouseUp);
    this.target.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    this.target.removeEventListener('keydown', this.onKeyDown);
    this.target.removeEventListener('keyup', this.onKeyUp);
    this.target.removeEventListener('mousedown', this.onMouseDown);
    this.target.removeEventListener('mouseup', this.onMouseUp);
    this.target.removeEventListener('blur', this.onBlur);
  }

  poll(): void {
    // No-op: state is updated by DOM events.
  }

  getActiveInputs(): ReadonlySet<string> {
    return this.active;
  }
}

/**
 * Gamepad source. Polled each frame: reads `navigator.getGamepads()` and emits
 * pressed buttons (`gpb:<i>`) and axes past a deadzone (`gpa:<i>:<+|->`).
 */
export class GamepadSource implements InputSource {
  readonly device: InputDevice = 'gamepad';
  private active = new Set<string>();

  constructor(
    private readonly deadzone = 0.5,
    private readonly getGamepads: () => (Gamepad | null)[] = () =>
      navigator.getGamepads ? navigator.getGamepads() : [],
  ) {}

  poll(): void {
    const next = new Set<string>();
    for (const pad of this.getGamepads()) {
      if (!pad) continue;
      pad.buttons.forEach((button, index) => {
        if (button.pressed) next.add(`gpb:${index}`);
      });
      pad.axes.forEach((value, index) => {
        if (value <= -this.deadzone) next.add(`gpa:${index}:-`);
        else if (value >= this.deadzone) next.add(`gpa:${index}:+`);
      });
    }
    this.active = next;
  }

  getActiveInputs(): ReadonlySet<string> {
    return this.active;
  }
}
