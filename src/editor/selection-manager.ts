import * as THREE from 'three';

export interface NdcPoint {
  /** Normalized device coordinates in [-1, 1]. */
  x: number;
  y: number;
}

/**
 * Picks scene objects by raycast and tracks the current selection. Pure Three.js
 * (no DOM), so it is unit-testable with real geometry.
 */
export class SelectionManager {
  private readonly raycaster = new THREE.Raycaster();
  private current: THREE.Object3D | null = null;

  get selected(): THREE.Object3D | null {
    return this.current;
  }

  /** Returns the nearest object hit at the given NDC point, or null. */
  pickAt(ndc: NdcPoint, camera: THREE.Camera, objects: THREE.Object3D[]): THREE.Object3D | null {
    this.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
    const hits = this.raycaster.intersectObjects(objects, false);
    return hits.length > 0 ? (hits[0]?.object ?? null) : null;
  }

  select(object: THREE.Object3D): void {
    this.current = object;
  }

  deselect(): void {
    this.current = null;
  }
}
