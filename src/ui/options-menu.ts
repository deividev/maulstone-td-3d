import { button, el } from '@/ui/dom';
import { captureNextInput } from '@/ui/capture-input';
import {
  bindingLabel,
  DEFAULT_ACTIONS,
  type InputDevice,
} from '@/input/bindings';
import type { BindingsManager } from '@/input/bindings-manager';
import type { GamepadSource } from '@/input/sources';
import type { SettingsStore } from '@/state/settings-store';
import type { AudioSettings } from '@/audio/audio-mixer';
import { RESOLUTIONS, WINDOW_MODES, type GraphicsSettings } from '@/state/settings';

export interface OptionsCallbacks {
  onBack(): void;
  onApplyGraphics(graphics: GraphicsSettings): void;
  onApplyAudio(audio: AudioSettings): void;
}

/** Options screen: Graphics, Audio and Controls (live rebinding for both profiles). */
export class OptionsMenu {
  readonly element: HTMLElement;
  private profile: InputDevice = 'keyboard-mouse';
  private controlsList: HTMLElement;
  private capturing: AbortController | null = null;

  constructor(
    private readonly store: SettingsStore,
    private readonly bindings: BindingsManager,
    private readonly callbacks: OptionsCallbacks,
    private readonly gamepadSource?: GamepadSource,
  ) {
    this.controlsList = el('div', { class: 'controls-list' });
    this.element = el('div', { class: 'screen screen--options' }, [
      el('div', { class: 'panel panel--wide' }, [
        el('h2', { class: 'title' }, ['Options']),
        this.buildGraphics(),
        this.buildAudio(),
        this.buildControls(),
        button('Back', () => callbacks.onBack(), 'btn btn--primary'),
      ]),
    ]);
    this.renderControls();
  }

  setVisible(visible: boolean): void {
    this.element.style.display = visible ? '' : 'none';
    if (!visible) this.cancelCapture();
  }

  private buildGraphics(): HTMLElement {
    const graphics = this.store.get().graphics;

    const resolution = el('select', { class: 'select' });
    for (const res of RESOLUTIONS) {
      const value = `${res.width}x${res.height}`;
      const option = el('option', { value, textContent: value });
      if (res.width === graphics.resolution.width && res.height === graphics.resolution.height) {
        option.selected = true;
      }
      resolution.append(option);
    }
    resolution.onchange = () => {
      const [width, height] = resolution.value.split('x').map(Number);
      const next: GraphicsSettings = {
        ...this.store.get().graphics,
        resolution: { width: width ?? 1600, height: height ?? 900 },
      };
      this.store.setGraphics(next);
      this.callbacks.onApplyGraphics(next);
    };

    const windowMode = el('select', { class: 'select' });
    for (const mode of WINDOW_MODES) {
      const option = el('option', { value: mode, textContent: mode });
      if (mode === graphics.windowMode) option.selected = true;
      windowMode.append(option);
    }
    windowMode.onchange = () => {
      const next: GraphicsSettings = {
        ...this.store.get().graphics,
        windowMode: windowMode.value as GraphicsSettings['windowMode'],
      };
      this.store.setGraphics(next);
      this.callbacks.onApplyGraphics(next);
    };

    return section('Graphics', [
      row('Resolution', resolution),
      row('Window mode', windowMode),
    ]);
  }

  private buildAudio(): HTMLElement {
    const audio = this.store.get().audio;
    const slider = (label: string, key: keyof Pick<AudioSettings, 'master' | 'music' | 'sfx'>) => {
      const input = el('input', {
        class: 'slider',
        type: 'range',
        min: '0',
        max: '1',
        step: '0.05',
        value: String(audio[key]),
      });
      input.oninput = () => {
        const patch: Partial<AudioSettings> = { [key]: Number(input.value) };
        this.store.setAudio(patch);
        this.callbacks.onApplyAudio(this.store.get().audio);
      };
      return row(label, input);
    };

    const muted = el('input', { class: 'checkbox', type: 'checkbox', checked: audio.muted });
    muted.onchange = () => {
      this.store.setAudio({ muted: muted.checked });
      this.callbacks.onApplyAudio(this.store.get().audio);
    };

    return section('Audio', [
      slider('Master', 'master'),
      slider('Music', 'music'),
      slider('SFX', 'sfx'),
      row('Mute', muted),
    ]);
  }

  private buildControls(): HTMLElement {
    const profileToggle = el('select', { class: 'select' });
    for (const p of ['keyboard-mouse', 'gamepad'] as const) {
      const option = el('option', { value: p, textContent: p });
      if (p === this.profile) option.selected = true;
      profileToggle.append(option);
    }
    profileToggle.onchange = () => {
      this.profile = profileToggle.value as InputDevice;
      this.renderControls();
    };

    return section('Controls', [row('Profile', profileToggle), this.controlsList]);
  }

  private renderControls(): void {
    this.controlsList.replaceChildren();
    for (const action of DEFAULT_ACTIONS) {
      const binding = this.bindings.get(this.profile, action);
      const label = binding ? bindingLabel(binding) : 'Unbound';
      const rebindBtn = button(label, () => this.startCapture(action, rebindBtn), 'btn btn--binding');
      this.controlsList.append(
        el('div', { class: 'control-row' }, [el('span', { textContent: action }), rebindBtn]),
      );
    }
  }

  private async startCapture(action: string, btn: HTMLButtonElement): Promise<void> {
    this.cancelCapture();
    const controller = new AbortController();
    this.capturing = controller;
    btn.textContent = 'Press input…';
    try {
      const binding = await captureNextInput(this.profile, {
        gamepadSource: this.gamepadSource,
        signal: controller.signal,
      });
      const result = this.bindings.rebind(this.profile, action, binding, { allowReplace: true });
      if (result.ok) {
        this.store.setBindings(this.bindings.toConfig());
      }
    } catch {
      // aborted — ignore
    } finally {
      this.capturing = null;
      this.renderControls();
    }
  }

  private cancelCapture(): void {
    this.capturing?.abort();
    this.capturing = null;
  }
}

function section(title: string, rows: HTMLElement[]): HTMLElement {
  return el('section', { class: 'options-section' }, [
    el('h3', { textContent: title }),
    ...rows,
  ]);
}

function row(label: string, control: HTMLElement): HTMLElement {
  return el('div', { class: 'options-row' }, [el('label', { textContent: label }), control]);
}
