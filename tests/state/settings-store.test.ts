import { describe, expect, it } from 'vitest';
import { InMemoryPersistence, SettingsStore } from '@/state/settings-store';
import { DEFAULT_SETTINGS, parseSettings, serializeSettings } from '@/state/settings';

describe('parseSettings', () => {
  it('returns defaults for empty or invalid input', () => {
    expect(parseSettings('')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('not json')).toEqual(DEFAULT_SETTINGS);
  });

  it('merges partial saved data over defaults', () => {
    const partial = JSON.stringify({ audio: { master: 0.3 } });
    const result = parseSettings(partial);
    expect(result.audio.master).toBe(0.3);
    expect(result.audio.sfx).toBe(DEFAULT_SETTINGS.audio.sfx);
    expect(result.graphics).toEqual(DEFAULT_SETTINGS.graphics);
  });

  it('clamps out-of-range audio volumes', () => {
    const result = parseSettings(JSON.stringify({ audio: { master: 5, music: -1 } }));
    expect(result.audio.master).toBe(1);
    expect(result.audio.music).toBe(0);
  });

  it('falls back to default bindings when invalid', () => {
    const result = parseSettings(JSON.stringify({ bindings: { broken: true } }));
    expect(result.bindings).toEqual(DEFAULT_SETTINGS.bindings);
  });

  it('round-trips full settings', () => {
    expect(parseSettings(serializeSettings(DEFAULT_SETTINGS))).toEqual(DEFAULT_SETTINGS);
  });

  it('does not share references with DEFAULT_SETTINGS', () => {
    const result = parseSettings('');
    result.audio.master = 0.1;
    expect(DEFAULT_SETTINGS.audio.master).toBe(1);
  });
});

describe('SettingsStore', () => {
  it('loads defaults from empty persistence', () => {
    const store = new SettingsStore(new InMemoryPersistence());
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
  });

  it('persists audio changes so a fresh store reads them', () => {
    const persistence = new InMemoryPersistence();
    const store = new SettingsStore(persistence);
    store.setAudio({ master: 0.25 });

    const reopened = new SettingsStore(persistence);
    expect(reopened.get().audio.master).toBe(0.25);
  });

  it('persists graphics changes', () => {
    const persistence = new InMemoryPersistence();
    const store = new SettingsStore(persistence);
    store.setGraphics({ windowMode: 'fullscreen' });
    expect(new SettingsStore(persistence).get().graphics.windowMode).toBe('fullscreen');
  });

  it('resets to defaults', () => {
    const store = new SettingsStore(new InMemoryPersistence());
    store.setAudio({ master: 0.1 });
    store.reset();
    expect(store.get()).toEqual(DEFAULT_SETTINGS);
  });
});
