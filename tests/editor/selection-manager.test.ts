import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SelectionManager } from '@/editor/selection-manager';

function makeCamera(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 5);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  return camera;
}

describe('SelectionManager', () => {
  let manager: SelectionManager;
  let box: THREE.Mesh;

  beforeEach(() => {
    manager = new SelectionManager();
    box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
    box.updateMatrixWorld(true);
  });

  it('picks the object under the center of the screen', () => {
    const hit = manager.pickAt({ x: 0, y: 0 }, makeCamera(), [box]);
    expect(hit).toBe(box);
  });

  it('returns null when nothing is under the pointer', () => {
    const hit = manager.pickAt({ x: 0.95, y: 0.95 }, makeCamera(), [box]);
    expect(hit).toBeNull();
  });

  it('tracks the current selection', () => {
    expect(manager.selected).toBeNull();
    manager.select(box);
    expect(manager.selected).toBe(box);
    manager.deselect();
    expect(manager.selected).toBeNull();
  });
});
