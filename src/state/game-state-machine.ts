export type GameState = 'MainMenu' | 'Playing' | 'Paused' | 'Options';

export type StateChangeListener = (next: GameState, previous: GameState) => void;

/** States from which the Options overlay can be opened. */
const OPTIONS_ENTRY_POINTS: GameState[] = ['MainMenu', 'Paused'];

/** Allowed direct transitions (Options is handled by open/closeOptions). */
const TRANSITIONS: Record<GameState, GameState[]> = {
  MainMenu: ['Playing'],
  Playing: ['Paused', 'MainMenu'],
  Paused: ['Playing', 'MainMenu'],
  Options: [],
};

/**
 * Drives the app's high-level screens. Pure — no DOM. The Options screen overlays
 * MainMenu or Paused and returns to whichever opened it.
 */
export class GameStateMachine {
  private state: GameState = 'MainMenu';
  private optionsReturn: GameState | null = null;
  private readonly listeners = new Set<StateChangeListener>();

  get current(): GameState {
    return this.state;
  }

  is(state: GameState): boolean {
    return this.state === state;
  }

  canTransition(to: GameState): boolean {
    return TRANSITIONS[this.state].includes(to);
  }

  transition(to: GameState): boolean {
    if (!this.canTransition(to)) return false;
    this.setState(to);
    return true;
  }

  openOptions(): boolean {
    if (!OPTIONS_ENTRY_POINTS.includes(this.state)) return false;
    this.optionsReturn = this.state;
    this.setState('Options');
    return true;
  }

  closeOptions(): boolean {
    if (this.state !== 'Options' || this.optionsReturn === null) return false;
    const target = this.optionsReturn;
    this.optionsReturn = null;
    this.setState(target);
    return true;
  }

  onChange(listener: StateChangeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private setState(next: GameState): void {
    const previous = this.state;
    this.state = next;
    for (const listener of this.listeners) {
      listener(next, previous);
    }
  }
}
