import { describe, expect, it } from 'vitest';
import { BindingsManager } from '@/input/bindings-manager';
import { DEFAULT_ACTIONS, DEFAULT_BINDINGS } from '@/input/bindings';
import { InputManager } from '@/input/input-manager';
import type { InputDevice, InputSource } from '@/input/input-manager';

function fakeSource(device: InputDevice) {
  let inputs = new Set<string>();
  return {
    device,
    poll() {},
    getActiveInputs: () => inputs,
    set(ids: string[]) {
      inputs = new Set(ids);
    },
  } satisfies InputSource & { set(ids: string[]): void };
}

function makeManager(autoSwitch = true) {
  const kbm = fakeSource('keyboard-mouse');
  const gamepad = fakeSource('gamepad');
  const manager = new InputManager({
    bindings: new BindingsManager(DEFAULT_BINDINGS),
    actions: DEFAULT_ACTIONS,
    keyboardMouse: kbm,
    gamepad,
    autoSwitch,
  });
  return { manager, kbm, gamepad };
}

describe('InputManager', () => {
  it('starts on the keyboard-mouse profile', () => {
    expect(makeManager().manager.activeProfile).toBe('keyboard-mouse');
  });

  it('resolves actions from the active profile inputs', () => {
    const { manager, kbm } = makeManager();
    kbm.set(['key:KeyW']);
    manager.update();
    expect(manager.isActive('MoveForward')).toBe(true);
  });

  it('auto-switches to gamepad on gamepad activity and resolves its bindings', () => {
    const { manager, gamepad } = makeManager();
    gamepad.set(['gpa:1:-']); // default gamepad MoveForward (left stick up)
    manager.update();
    expect(manager.activeProfile).toBe('gamepad');
    expect(manager.isActive('MoveForward')).toBe(true);
  });

  it('reports edge transitions through justPressed', () => {
    const { manager, kbm } = makeManager();
    kbm.set(['key:Space']);
    manager.update();
    expect(manager.justPressed('Jump')).toBe(true);
    manager.update();
    expect(manager.justPressed('Jump')).toBe(false);
  });

  it('does not auto-switch when disabled', () => {
    const { manager, gamepad } = makeManager(false);
    gamepad.set(['gpa:1:-']);
    manager.update();
    expect(manager.activeProfile).toBe('keyboard-mouse');
  });
});
