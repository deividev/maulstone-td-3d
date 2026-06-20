import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SceneManager } from '@/core/scene/scene-manager';
import { loadMapInto } from '@/serialization/map-factory';
import { CURRENT_MAP_VERSION, type MapData } from '@/serialization/map-schema';
import { serializeScene } from '@/editor/serialize-scene';

const map: MapData = {
  version: CURRENT_MAP_VERSION,
  name: 'editor-test',
  objects: [
    {
      id: 'floor',
      type: 'plane',
      transform: { position: [0, 0, 0], rotation: [-Math.PI / 2, 0, 0], scale: [10, 10, 1] },
      color: 0x808080,
    },
    {
      id: 'box1',
      type: 'box',
      transform: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      color: 0x4f9dff,
    },
  ],
};

describe('serializeScene', () => {
  it('round-trips a map loaded into a SceneManager', () => {
    const sm = new SceneManager();
    loadMapInto(map, sm);
    expect(serializeScene(sm, 'editor-test')).toEqual(map);
  });

  it('ignores objects not tagged by the map factory', () => {
    const sm = new SceneManager();
    loadMapInto(map, sm);
    sm.add('helper', new THREE.AxesHelper(1)); // not a map object
    expect(serializeScene(sm, 'editor-test').objects).toHaveLength(2);
  });
});
