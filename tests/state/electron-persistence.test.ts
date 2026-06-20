import { describe, expect, it, vi } from 'vitest';
import { ElectronPersistence, getElectronApi, type ElectronApi } from '@/state/electron-persistence';

function fakeApi(initial: string | null = null): ElectronApi {
  let stored = initial;
  return {
    loadSettings: () => stored,
    saveSettings: vi.fn((data: string) => {
      stored = data;
    }),
    setWindowMode: vi.fn(),
    quit: vi.fn(),
  };
}

describe('ElectronPersistence', () => {
  it('delegates load to the api', () => {
    const persistence = new ElectronPersistence(fakeApi('{"x":1}'));
    expect(persistence.load()).toBe('{"x":1}');
  });

  it('delegates save to the api and round-trips', () => {
    const api = fakeApi();
    const persistence = new ElectronPersistence(api);
    persistence.save('hello');
    expect(api.saveSettings).toHaveBeenCalledWith('hello');
    expect(persistence.load()).toBe('hello');
  });
});

describe('getElectronApi', () => {
  it('returns null when no electron api is present (e.g. browser/node)', () => {
    expect(getElectronApi()).toBeNull();
  });

  it('returns the api when window.electronAPI exists', () => {
    const api = fakeApi();
    vi.stubGlobal('window', { electronAPI: api });
    expect(getElectronApi()).toBe(api);
    vi.unstubAllGlobals();
  });
});
