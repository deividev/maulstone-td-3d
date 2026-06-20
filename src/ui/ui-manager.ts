import { el } from '@/ui/dom';
import type { GameState, GameStateMachine } from '@/state/game-state-machine';
import type { MainMenu } from '@/ui/main-menu';
import type { OptionsMenu } from '@/ui/options-menu';
import type { PauseMenu } from '@/ui/pause-menu';

export interface Screens {
  mainMenu: MainMenu;
  options: OptionsMenu;
  pauseMenu: PauseMenu;
}

interface ScreenLike {
  element: HTMLElement;
  setVisible(visible: boolean): void;
}

/**
 * Mounts the screens into a single overlay and shows the right one for the
 * current {@link GameState}, driven by the state machine's change events.
 */
export class UIManager {
  readonly element: HTMLElement;

  constructor(
    stateMachine: GameStateMachine,
    private readonly screens: Screens,
  ) {
    this.element = el('div', { class: 'ui-root' }, [
      screens.mainMenu.element,
      screens.options.element,
      screens.pauseMenu.element,
    ]);
    stateMachine.onChange((next) => this.render(next));
    this.render(stateMachine.current);
  }

  mount(parent: HTMLElement): void {
    parent.append(this.element);
  }

  private render(state: GameState): void {
    const map: Record<GameState, ScreenLike[]> = {
      MainMenu: [this.screens.mainMenu],
      Options: [this.screens.options],
      Paused: [this.screens.pauseMenu],
      Playing: [],
    };
    const visible = new Set(map[state]);
    for (const screen of [this.screens.mainMenu, this.screens.options, this.screens.pauseMenu]) {
      screen.setVisible(visible.has(screen));
    }
  }
}
