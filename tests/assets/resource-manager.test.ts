import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { type ModelLoader, ResourceManager } from '@/assets/resource-manager';

function fakeLoader(): ModelLoader & { load: ReturnType<typeof vi.fn> } {
  return {
    load: vi.fn(async (url: string) => {
      const object = new THREE.Object3D();
      object.name = url;
      return object;
    }),
  };
}

describe('ResourceManager', () => {
  it('preloads and caches model templates', async () => {
    const loader = fakeLoader();
    const rm = new ResourceManager(loader);
    await rm.preload(['a.glb', 'b.glb']);

    expect(rm.has('a.glb')).toBe(true);
    expect(rm.has('b.glb')).toBe(true);
    expect(loader.load).toHaveBeenCalledTimes(2);
  });

  it('does not reload an already cached url', async () => {
    const loader = fakeLoader();
    const rm = new ResourceManager(loader);
    await rm.preload(['a.glb']);
    await rm.preload(['a.glb']);
    expect(loader.load).toHaveBeenCalledTimes(1);
  });

  it('reports progress', async () => {
    const rm = new ResourceManager(fakeLoader());
    const progress: Array<[number, number]> = [];
    await rm.preload(['a.glb', 'b.glb'], (loaded, total) => progress.push([loaded, total]));
    expect(progress.at(-1)).toEqual([2, 2]);
  });

  it('instantiate returns a clone, not the template', async () => {
    const rm = new ResourceManager(fakeLoader());
    await rm.preload(['a.glb']);
    const instance = rm.instantiate('a.glb');
    expect(instance).not.toBe(rm.get('a.glb'));
    expect(instance.name).toBe('a.glb');
  });

  it('throws when instantiating an unloaded url', () => {
    const rm = new ResourceManager(fakeLoader());
    expect(() => rm.instantiate('missing.glb')).toThrow(/missing\.glb/);
  });

  it('dispose clears the cache', async () => {
    const rm = new ResourceManager(fakeLoader());
    await rm.preload(['a.glb']);
    rm.dispose();
    expect(rm.has('a.glb')).toBe(false);
  });
});
