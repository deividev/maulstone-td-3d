import { describe, expect, it } from 'vitest';
import { ActionState } from '@/input/action-state';
import type { Binding } from '@/input/bindings';

const bindings: Record<string, Binding> = {
  Jump: { kind: 'key', code: 'Space' },
  MoveForward: { kind: 'key', code: 'KeyW' },
};

function makeState() {
  return new ActionState((action) => bindings[action], ['Jump', 'MoveForward']);
}

describe('ActionState', () => {
  it('reports an action active while its input is held', () => {
    const state = makeState();
    state.update(new Set(['key:Space']));
    expect(state.isActive('Jump')).toBe(true);
    expect(state.isActive('MoveForward')).toBe(false);
  });

  it('reports justPressed only on the frame the input goes down', () => {
    const state = makeState();
    state.update(new Set(['key:Space']));
    expect(state.justPressed('Jump')).toBe(true);

    state.update(new Set(['key:Space']));
    expect(state.justPressed('Jump')).toBe(false);
    expect(state.isActive('Jump')).toBe(true);
  });

  it('reports justReleased only on the frame the input goes up', () => {
    const state = makeState();
    state.update(new Set(['key:Space']));
    state.update(new Set());
    expect(state.justReleased('Jump')).toBe(true);

    state.update(new Set());
    expect(state.justReleased('Jump')).toBe(false);
    expect(state.isActive('Jump')).toBe(false);
  });

  it('resolves multiple simultaneous actions', () => {
    const state = makeState();
    state.update(new Set(['key:Space', 'key:KeyW']));
    expect(state.isActive('Jump')).toBe(true);
    expect(state.isActive('MoveForward')).toBe(true);
  });

  it('treats actions without a binding as inactive', () => {
    const state = new ActionState(() => undefined, ['Jump']);
    state.update(new Set(['key:Space']));
    expect(state.isActive('Jump')).toBe(false);
  });
});
