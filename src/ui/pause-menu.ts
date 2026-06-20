import { button, el } from '@/ui/dom';

export interface PauseMenuCallbacks {
  onResume(): void;
  onOptions(): void;
  onQuitToMenu(): void;
}

/** Pause overlay shown during play. */
export class PauseMenu {
  readonly element: HTMLElement;

  constructor(callbacks: PauseMenuCallbacks) {
    this.element = el('div', { class: 'screen screen--pause' }, [
      el('div', { class: 'panel' }, [
        el('h2', { class: 'title' }, ['Paused']),
        el('div', { class: 'menu' }, [
          button('Resume', callbacks.onResume, 'btn btn--primary'),
          button('Options', callbacks.onOptions),
          button('Quit to Menu', callbacks.onQuitToMenu),
        ]),
      ]),
    ]);
  }

  setVisible(visible: boolean): void {
    this.element.style.display = visible ? '' : 'none';
  }
}
