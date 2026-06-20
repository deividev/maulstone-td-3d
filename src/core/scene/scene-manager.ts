import * as THREE from 'three';

/**
 * Wraps a `THREE.Scene` with an id→Object3D registry, so objects can be looked
 * up, removed and cleared by stable ids (used later by the editor and the map
 * serializer). Works without a WebGL context, so it is unit-testable in Node.
 */
export class SceneManager {
  readonly scene: THREE.Scene;
  private readonly objects = new Map<string, THREE.Object3D>();

  constructor(scene: THREE.Scene = new THREE.Scene()) {
    this.scene = scene;
  }

  /** Registers an object under `id` and adds it to the scene graph. */
  add<T extends THREE.Object3D>(id: string, object: T): T {
    if (this.objects.has(id)) {
      throw new Error(`SceneManager: object with id "${id}" already exists`);
    }
    this.objects.set(id, object);
    this.scene.add(object);
    return object;
  }

  /** Removes the object with `id`; returns false if it was not tracked. */
  remove(id: string): boolean {
    const object = this.objects.get(id);
    if (!object) return false;
    this.objects.delete(id);
    this.scene.remove(object);
    return true;
  }

  get(id: string): THREE.Object3D | undefined {
    return this.objects.get(id);
  }

  has(id: string): boolean {
    return this.objects.has(id);
  }

  /** Removes every tracked object from the scene graph and the registry. */
  clear(): void {
    for (const object of this.objects.values()) {
      this.scene.remove(object);
    }
    this.objects.clear();
  }

  get size(): number {
    return this.objects.size;
  }

  ids(): string[] {
    return [...this.objects.keys()];
  }
}
