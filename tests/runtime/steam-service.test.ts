import { describe, expect, it, vi } from 'vitest';
import {
  BridgeSteamService,
  createSteamService,
  NoopSteamService,
  type SteamBridge,
} from '@/runtime/steam-service';

function fakeBridge(available: boolean): SteamBridge {
  return {
    isAvailable: () => available,
    unlockAchievement: vi.fn(),
  };
}

describe('createSteamService', () => {
  it('returns a no-op service when there is no bridge', () => {
    const service = createSteamService(null);
    expect(service).toBeInstanceOf(NoopSteamService);
    expect(service.isAvailable()).toBe(false);
    expect(() => service.unlockAchievement('ACH')).not.toThrow();
  });

  it('returns a bridge-backed service when a bridge is provided', () => {
    const service = createSteamService(fakeBridge(true));
    expect(service).toBeInstanceOf(BridgeSteamService);
  });
});

describe('BridgeSteamService', () => {
  it('reports availability from the bridge', () => {
    expect(new BridgeSteamService(fakeBridge(true)).isAvailable()).toBe(true);
    expect(new BridgeSteamService(fakeBridge(false)).isAvailable()).toBe(false);
  });

  it('unlocks achievements when Steam is available', () => {
    const bridge = fakeBridge(true);
    new BridgeSteamService(bridge).unlockAchievement('FIRST_WIN');
    expect(bridge.unlockAchievement).toHaveBeenCalledWith('FIRST_WIN');
  });

  it('does not unlock when Steam is unavailable', () => {
    const bridge = fakeBridge(false);
    new BridgeSteamService(bridge).unlockAchievement('FIRST_WIN');
    expect(bridge.unlockAchievement).not.toHaveBeenCalled();
  });
});
