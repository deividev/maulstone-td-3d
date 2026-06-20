import { describe, expect, it } from 'vitest';
import {
  bindingsEqual,
  bindingToInputId,
  DEFAULT_BINDINGS,
  deserializeBindings,
  serializeBindings,
  type Binding,
} from '@/input/bindings';

describe('bindingToInputId', () => {
  it('encodes each binding kind to a canonical id', () => {
    expect(bindingToInputId({ kind: 'key', code: 'KeyW' })).toBe('key:KeyW');
    expect(bindingToInputId({ kind: 'mouse', button: 0 })).toBe('mouse:0');
    expect(bindingToInputId({ kind: 'gamepad-button', button: 3 })).toBe('gpb:3');
    expect(bindingToInputId({ kind: 'gamepad-axis', axis: 1, direction: -1 })).toBe('gpa:1:-');
    expect(bindingToInputId({ kind: 'gamepad-axis', axis: 0, direction: 1 })).toBe('gpa:0:+');
  });
});

describe('bindingsEqual', () => {
  it('is true for bindings with the same canonical id', () => {
    expect(bindingsEqual({ kind: 'key', code: 'KeyW' }, { kind: 'key', code: 'KeyW' })).toBe(true);
  });
  it('is false for different bindings', () => {
    expect(bindingsEqual({ kind: 'key', code: 'KeyW' }, { kind: 'key', code: 'KeyA' })).toBe(false);
  });
});

describe('bindings serialization', () => {
  it('round-trips the default bindings', () => {
    expect(deserializeBindings(serializeBindings(DEFAULT_BINDINGS))).toEqual(DEFAULT_BINDINGS);
  });

  it('throws on invalid JSON', () => {
    expect(() => deserializeBindings('nope')).toThrow();
  });

  it('throws when a profile is missing', () => {
    expect(() => deserializeBindings(JSON.stringify({ 'keyboard-mouse': {} }))).toThrow();
  });

  it('throws on an invalid binding', () => {
    const bad = {
      'keyboard-mouse': { Jump: { kind: 'key' } },
      gamepad: {},
    };
    expect(() => deserializeBindings(JSON.stringify(bad))).toThrow();
  });
});

describe('DEFAULT_BINDINGS', () => {
  it('defines both profiles with no internal conflicts', () => {
    for (const profile of ['keyboard-mouse', 'gamepad'] as const) {
      const ids = Object.values(DEFAULT_BINDINGS[profile]).map((b: Binding) => bindingToInputId(b));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
