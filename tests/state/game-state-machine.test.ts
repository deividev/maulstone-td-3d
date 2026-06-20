import { describe, expect, it, vi } from 'vitest';
import { GameStateMachine } from '@/state/game-state-machine';

describe('GameStateMachine', () => {
  it('starts in the main menu', () => {
    expect(new GameStateMachine().current).toBe('MainMenu');
  });

  it('allows MainMenu -> Playing', () => {
    const sm = new GameStateMachine();
    expect(sm.transition('Playing')).toBe(true);
    expect(sm.current).toBe('Playing');
  });

  it('rejects an invalid transition and keeps the state', () => {
    const sm = new GameStateMachine();
    expect(sm.transition('Paused')).toBe(false);
    expect(sm.current).toBe('MainMenu');
  });

  it('pauses and resumes during play', () => {
    const sm = new GameStateMachine();
    sm.transition('Playing');
    expect(sm.transition('Paused')).toBe(true);
    expect(sm.transition('Playing')).toBe(true);
  });

  it('opens Options from the main menu and returns to it', () => {
    const sm = new GameStateMachine();
    expect(sm.openOptions()).toBe(true);
    expect(sm.current).toBe('Options');
    expect(sm.closeOptions()).toBe(true);
    expect(sm.current).toBe('MainMenu');
  });

  it('opens Options from Paused and returns to Paused', () => {
    const sm = new GameStateMachine();
    sm.transition('Playing');
    sm.transition('Paused');
    sm.openOptions();
    expect(sm.current).toBe('Options');
    sm.closeOptions();
    expect(sm.current).toBe('Paused');
  });

  it('does not open Options mid-play', () => {
    const sm = new GameStateMachine();
    sm.transition('Playing');
    expect(sm.openOptions()).toBe(false);
    expect(sm.current).toBe('Playing');
  });

  it('notifies listeners on change and supports unsubscribe', () => {
    const sm = new GameStateMachine();
    const listener = vi.fn();
    const off = sm.onChange(listener);
    sm.transition('Playing');
    expect(listener).toHaveBeenCalledWith('Playing', 'MainMenu');
    off();
    sm.transition('Paused');
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
