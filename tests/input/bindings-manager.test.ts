import { beforeEach, describe, expect, it } from 'vitest';
import { BindingsManager } from '@/input/bindings-manager';
import { DEFAULT_BINDINGS } from '@/input/bindings';

describe('BindingsManager', () => {
  let mgr: BindingsManager;

  beforeEach(() => {
    mgr = new BindingsManager(DEFAULT_BINDINGS);
  });

  it('returns the configured binding for an action', () => {
    expect(mgr.get('keyboard-mouse', 'MoveForward')).toEqual({ kind: 'key', code: 'KeyW' });
  });

  it('rebinds an action to a free input', () => {
    const result = mgr.rebind('keyboard-mouse', 'Jump', { kind: 'key', code: 'KeyJ' });
    expect(result.ok).toBe(true);
    expect(mgr.get('keyboard-mouse', 'Jump')).toEqual({ kind: 'key', code: 'KeyJ' });
  });

  it('detects a conflict with another action in the same profile', () => {
    const conflict = mgr.findConflict('keyboard-mouse', 'Jump', { kind: 'key', code: 'KeyW' });
    expect(conflict).toBe('MoveForward');
  });

  it('does not report a conflict against the same action', () => {
    expect(mgr.findConflict('keyboard-mouse', 'MoveForward', { kind: 'key', code: 'KeyW' })).toBeNull();
  });

  it('rejects a conflicting rebind by default', () => {
    const result = mgr.rebind('keyboard-mouse', 'Jump', { kind: 'key', code: 'KeyW' });
    expect(result.ok).toBe(false);
    expect(result.conflict).toBe('MoveForward');
    // unchanged
    expect(mgr.get('keyboard-mouse', 'Jump')).toEqual({ kind: 'key', code: 'Space' });
  });

  it('replaces a conflicting binding when allowReplace is set', () => {
    const result = mgr.rebind(
      'keyboard-mouse',
      'Jump',
      { kind: 'key', code: 'KeyW' },
      { allowReplace: true },
    );
    expect(result.ok).toBe(true);
    expect(mgr.get('keyboard-mouse', 'Jump')).toEqual({ kind: 'key', code: 'KeyW' });
    // the previous owner loses the binding
    expect(mgr.get('keyboard-mouse', 'MoveForward')).toBeUndefined();
  });

  it('serializes to a config that round-trips', () => {
    mgr.rebind('keyboard-mouse', 'Jump', { kind: 'key', code: 'KeyJ' });
    const clone = new BindingsManager(mgr.toConfig());
    expect(clone.get('keyboard-mouse', 'Jump')).toEqual({ kind: 'key', code: 'KeyJ' });
  });

  it('does not mutate the original config object passed in', () => {
    mgr.rebind('keyboard-mouse', 'Jump', { kind: 'key', code: 'KeyJ' });
    expect(DEFAULT_BINDINGS['keyboard-mouse'].Jump).toEqual({ kind: 'key', code: 'Space' });
  });
});
