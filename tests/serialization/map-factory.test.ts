import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SceneManager } from '@/core/scene/scene-manager';
import { ResourceManager } from '@/assets/resource-manager';
import {
  instantiateMapObject,
  loadMapInto,
  meshToMapObject,
  modelAssets,
  objectToMesh,
} from '@/serialization/map-factory';
import {
  CURRENT_MAP_VERSION,
  createTransform,
  type MapData,
  type MapObject,
} from '@/serialization/map-schema';

const boxObject: MapObject = {
  id: 'box1',
  type: 'box',
  transform: { position: [1, 2, 3], rotation: [0, 0, 0], scale: [2, 2, 2] },
  color: 0x4f9dff,
};

describe('objectToMesh', () => {
  it('applies the transform to the mesh', () => {
    const mesh = objectToMesh(boxObject);
    expect(mesh.position.toArray()).toEqual([1, 2, 3]);
    expect(mesh.scale.toArray()).toEqual([2, 2, 2]);
  });

  it('builds the matching geometry per primitive type', () => {
    expect(objectToMesh({ ...boxObject, type: 'box' }).geometry).toBeInstanceOf(THREE.BoxGeometry);
    expect(objectToMesh({ ...boxObject, type: 'sphere' }).geometry).toBeInstanceOf(
      THREE.SphereGeometry,
    );
    expect(objectToMesh({ ...boxObject, type: 'plane' }).geometry).toBeInstanceOf(
      THREE.PlaneGeometry,
    );
    expect(objectToMesh({ ...boxObject, type: 'cylinder' }).geometry).toBeInstanceOf(
      THREE.CylinderGeometry,
    );
  });

  it('applies the color to the material', () => {
    const mesh = objectToMesh(boxObject);
    const material = mesh.material as THREE.MeshStandardMaterial;
    expect(material.color.getHex()).toBe(0x4f9dff);
  });
});

describe('loadMapInto', () => {
  it('adds every map object to the scene manager keyed by id', () => {
    const map: MapData = {
      version: CURRENT_MAP_VERSION,
      name: 'm',
      objects: [boxObject, { ...boxObject, id: 'box2' }],
    };
    const sm = new SceneManager();
    loadMapInto(map, sm);

    expect(sm.size).toBe(2);
    expect(sm.has('box1')).toBe(true);
    expect(sm.has('box2')).toBe(true);
  });
});

describe('meshToMapObject', () => {
  it('round-trips a map object through a mesh', () => {
    const mesh = objectToMesh(boxObject);
    expect(meshToMapObject(mesh)).toEqual(boxObject);
  });
});

describe('model objects', () => {
  const modelObject: MapObject = {
    id: 'tree',
    type: 'model',
    transform: { position: [1, 0, 2], rotation: [0, 0, 0], scale: [1, 1, 1] },
    asset: 'models/tree.glb',
  };

  async function loadedResources(): Promise<ResourceManager> {
    const rm = new ResourceManager({ load: async () => new THREE.Group() });
    await rm.preload(['models/tree.glb']);
    return rm;
  }

  it('instantiates a model from the resource manager and round-trips', async () => {
    const instance = instantiateMapObject(modelObject, await loadedResources());
    expect(instance.name).toBe('tree');
    expect(instance.position.toArray()).toEqual([1, 0, 2]);
    expect(meshToMapObject(instance)).toEqual(modelObject);
  });

  it('throws when building a model without a resource manager', () => {
    expect(() => instantiateMapObject(modelObject)).toThrow(/ResourceManager/);
  });

  it('throws from objectToMesh for a model type', () => {
    expect(() => objectToMesh(modelObject)).toThrow(/model/);
  });

  it('modelAssets collects unique model urls', () => {
    const map: MapData = {
      version: CURRENT_MAP_VERSION,
      name: 'm',
      objects: [
        modelObject,
        { ...modelObject, id: 'tree2' },
        { id: 'box', type: 'box', transform: createTransform() },
      ],
    };
    expect(modelAssets(map)).toEqual(['models/tree.glb']);
  });
});
