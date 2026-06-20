import { button, el } from '@/ui/dom';

export interface MainMenuCallbacks {
  onStart(): void;
  onOptions(): void;
  onExit(): void;
}

/** Main menu screen: Start / Options / Exit. */
export class MainMenu {
  readonly element: HTMLElement;

  constructor(callbacks: MainMenuCallbacks) {
    this.element = el('div', { class: 'screen screen--menu' }, [
      el('div', { class: 'panel' }, [
        el('h1', { class: 'title' }, ['Three.js Game']),
        el('div', { class: 'menu' }, [
          button('Start Game', callbacks.onStart, 'btn btn--primary'),
          button('Options', callbacks.onOptions),
          button('Exit', callbacks.onExit),
        ]),
      ]),
    ]);
  }

  setVisible(visible: boolean): void {
    this.element.style.display = visible ? '' : 'none';
  }
}
