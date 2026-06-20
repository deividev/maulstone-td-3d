/**
 * Pluggable Steam integration. The actual Steam SDK (`steamworks.js`) runs in the
 * Electron main process; the renderer talks to it through a {@link SteamBridge}
 * exposed by the preload. When Steam is unavailable (browser, dependency missing,
 * client not running) a no-op service is used so the game runs unchanged.
 */

/** Bridge to the Steam SDK in the Electron main process (via preload IPC). */
export interface SteamBridge {
  isAvailable(): boolean;
  unlockAchievement(name: string): void;
}

export interface SteamService {
  isAvailable(): boolean;
  unlockAchievement(name: string): void;
}

/** Used when Steam is not present. Every call is a safe no-op. */
export class NoopSteamService implements SteamService {
  isAvailable(): boolean {
    return false;
  }
  unlockAchievement(): void {
    /* no-op */
  }
}

export class BridgeSteamService implements SteamService {
  constructor(private readonly bridge: SteamBridge) {}

  isAvailable(): boolean {
    return this.bridge.isAvailable();
  }

  unlockAchievement(name: string): void {
    if (this.bridge.isAvailable()) {
      this.bridge.unlockAchievement(name);
    }
  }
}

/** Builds the real service when a bridge is present, else a no-op. */
export function createSteamService(bridge: SteamBridge | null | undefined): SteamService {
  return bridge ? new BridgeSteamService(bridge) : new NoopSteamService();
}
