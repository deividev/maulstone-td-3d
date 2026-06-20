import type { SettingsPersistence } from '@/state/settings-store';
import type { SteamBridge } from '@/runtime/steam-service';

/** API exposed by the Electron preload via contextBridge (window.electronAPI). */
export interface ElectronApi {
  loadSettings(): string | null;
  saveSettings(data: string): void;
  setWindowMode(mode: string, width: number, height: number): void;
  quit(): void;
  /** Present only when the packaged app initialised the Steam SDK. */
  steam?: SteamBridge;
}

/**
 * Settings backend backed by Electron's userData file (through the preload's
 * synchronous IPC bridge). Used when the game runs as a packaged desktop app;
 * the browser falls back to localStorage.
 */
export class ElectronPersistence implements SettingsPersistence {
  constructor(private readonly api: ElectronApi) {}

  load(): string | null {
    return this.api.loadSettings();
  }

  save(data: string): void {
    this.api.saveSettings(data);
  }
}

/** Returns the Electron bridge API if running inside Electron, else null. */
export function getElectronApi(): ElectronApi | null {
  if (typeof window === 'undefined') return null;
  return (window as Window & { electronAPI?: ElectronApi }).electronAPI ?? null;
}
