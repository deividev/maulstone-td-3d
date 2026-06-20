import { ActionState } from '@/input/action-state';
import type { BindingsManager } from '@/input/bindings-manager';
import type { InputDevice } from '@/input/bindings';

export type { InputDevice } from '@/input/bindings';

/** A device that exposes the inputs currently held, in canonical id format. */
export interface InputSource {
  readonly device: InputDevice;
  /** Refresh internal state (gamepads must be polled each frame). */
  poll(): void;
  getActiveInputs(): ReadonlySet<string>;
}

export interface InputManagerOptions {
  bindings: BindingsManager;
  actions: readonly string[];
  keyboardMouse: InputSource;
  gamepad: InputSource;
  initialProfile?: InputDevice;
  /** Switch the active profile automatically when a device shows activity. */
  autoSwitch?: boolean;
}

/**
 * Wires device sources to the action layer. Polls sources each frame, picks the
 * active profile (auto-switching on device activity), and resolves actions
 * through a {@link BindingsManager}. Sources are injectable, so this is fully
 * unit-testable without a browser.
 */
export class InputManager {
  activeProfile: InputDevice;
  private readonly bindings: BindingsManager;
  private readonly keyboardMouse: InputSource;
  private readonly gamepad: InputSource;
  private readonly autoSwitch: boolean;
  private readonly actionState: ActionState;

  constructor(options: InputManagerOptions) {
    this.bindings = options.bindings;
    this.keyboardMouse = options.keyboardMouse;
    this.gamepad = options.gamepad;
    this.autoSwitch = options.autoSwitch ?? true;
    this.activeProfile = options.initialProfile ?? 'keyboard-mouse';
    this.actionState = new ActionState(
      (action) => this.bindings.get(this.activeProfile, action),
      options.actions,
    );
  }

  setProfile(profile: InputDevice): void {
    this.activeProfile = profile;
  }

  /** Poll devices, resolve the active profile, and update action state. */
  update(): void {
    this.keyboardMouse.poll();
    this.gamepad.poll();

    if (this.autoSwitch) {
      if (this.gamepad.getActiveInputs().size > 0) {
        this.activeProfile = 'gamepad';
      } else if (this.keyboardMouse.getActiveInputs().size > 0) {
        this.activeProfile = 'keyboard-mouse';
      }
    }

    const source = this.activeProfile === 'gamepad' ? this.gamepad : this.keyboardMouse;
    this.actionState.update(source.getActiveInputs());
  }

  isActive(action: string): boolean {
    return this.actionState.isActive(action);
  }

  justPressed(action: string): boolean {
    return this.actionState.justPressed(action);
  }

  justReleased(action: string): boolean {
    return this.actionState.justReleased(action);
  }
}
