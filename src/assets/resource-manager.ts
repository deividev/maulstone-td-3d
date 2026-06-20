import type * as THREE from 'three';
import { disposeObject3D } from '@/assets/disposal';

/** Loads a model by url into a Three.js object. Implemented by the glTF bridge. */
export interface ModelLoader {
  load(url: string): Promise<THREE.Object3D>;
}

export type LoadProgress = (loaded: number, total: number) => void;

/**
 * Loads and caches model templates, hands out clones, and disposes GPU resources.
 * Instances share their template's geometry/materials, so dispose the manager
 * (not individual instances) to free memory. The loader is injected, so this is
 * unit-testable without Three's GLTFLoader.
 */
export class ResourceManager {
  private readonly templates = new Map<string, THREE.Object3D>();

  constructor(private readonly loader: ModelLoader) {}

  /** Loads every url not already cached, reporting progress as it goes. */
  async preload(urls: readonly string[], onProgress?: LoadProgress): Promise<void> {
    const pending = urls.filter((url) => !this.templates.has(url));
    let loaded = 0;
    await Promise.all(
      pending.map(async (url) => {
        const object = await this.loader.load(url);
        this.templates.set(url, object);
        loaded += 1;
        onProgress?.(loaded, pending.length);
      }),
    );
  }

  has(url: string): boolean {
    return this.templates.has(url);
  }

  /** The cached template (shared instance) — throws if not preloaded. */
  get(url: string): THREE.Object3D {
    const template = this.templates.get(url);
    if (!template) {
      throw new Error(`ResourceManager: "${url}" was not preloaded`);
    }
    return template;
  }

  /** A fresh clone of the template, ready to add to the scene. */
  instantiate(url: string): THREE.Object3D {
    return this.get(url).clone(true);
  }

  /** Frees every cached template's GPU resources and clears the cache. */
  dispose(): void {
    for (const template of this.templates.values()) {
      disposeObject3D(template);
    }
    this.templates.clear();
  }
}
