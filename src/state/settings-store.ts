import type { AudioSettings } from '@/audio/audio-mixer';
import type { BindingsConfig } from '@/input/bindings';
import {
  cloneSettings,
  DEFAULT_SETTINGS,
  type GameSettings,
  type GraphicsSettings,
  parseSettings,
  serializeSettings,
} from '@/state/settings';

/** Storage backend for settings. localStorage in browser, Electron fs in Phase 9. */
export interface SettingsPersistence {
  load(): string | null;
  save(data: string): void;
}

/** In-memory backend for tests. */
export class InMemoryPersistence implements SettingsPersistence {
  private data: string | null = null;
  load(): string | null {
    return this.data;
  }
  save(data: string): void {
    this.data = data;
  }
}

/**
 * Holds the active {@link GameSettings} and persists every mutation through an
 * injectable backend. Pure — no DOM (the backend handles I/O).
 */
export class SettingsStore {
  private settings: GameSettings;

  constructor(
    private readonly persistence: SettingsPersistence,
    defaults: GameSettings = DEFAULT_SETTINGS,
  ) {
    this.settings = parseSettings(persistence.load() ?? '', defaults);
  }

  get(): GameSettings {
    return this.settings;
  }

  setGraphics(partial: Partial<GraphicsSettings>): void {
    this.settings.graphics = { ...this.settings.graphics, ...partial };
    this.save();
  }

  setAudio(partial: Partial<AudioSettings>): void {
    this.settings.audio = { ...this.settings.audio, ...partial };
    this.save();
  }

  setBindings(bindings: BindingsConfig): void {
    this.settings.bindings = bindings;
    this.save();
  }

  reset(): void {
    this.settings = cloneSettings(DEFAULT_SETTINGS);
    this.save();
  }

  save(): void {
    this.persistence.save(serializeSettings(this.settings));
  }
}
