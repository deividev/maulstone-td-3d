import type { SettingsPersistence } from '@/state/settings-store';

/** Browser settings backend. In Electron (Phase 9) a userData fs backend is used. */
export class LocalStoragePersistence implements SettingsPersistence {
  constructor(
    private readonly key = 'threejs-boilerplate:settings',
    private readonly storage: Storage = window.localStorage,
  ) {}

  load(): string | null {
    return this.storage.getItem(this.key);
  }

  save(data: string): void {
    this.storage.setItem(this.key, data);
  }
}
