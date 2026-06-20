import { describe, expect, it } from 'vitest';
import {
  CURRENT_MAP_VERSION,
  createTransform,
  deserializeMap,
  MapValidationError,
  serializeMap,
  type MapData,
} from '@/serialization/map-schema';

const sample: MapData = {
  version: CURRENT_MAP_VERSION,
  name: 'test-map',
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

describe('map serialization', () => {
  it('round-trips a map through serialize/deserialize', () => {
    const restored = deserializeMap(serializeMap(sample));
    expect(restored).toEqual(sample);
  });

  it('serializes to valid JSON', () => {
    expect(() => JSON.parse(serializeMap(sample))).not.toThrow();
  });
});

describe('deserializeMap validation', () => {
  it('throws on invalid JSON', () => {
    expect(() => deserializeMap('{ not json')).toThrow(MapValidationError);
  });

  it('throws when version is missing', () => {
    expect(() => deserializeMap(JSON.stringify({ name: 'x', objects: [] }))).toThrow(
      MapValidationError,
    );
  });

  it('throws when objects is not an array', () => {
    expect(() =>
      deserializeMap(JSON.stringify({ version: CURRENT_MAP_VERSION, name: 'x', objects: {} })),
    ).toThrow(MapValidationError);
  });

  it('throws on an unknown primitive type', () => {
    const bad = {
      version: CURRENT_MAP_VERSION,
      name: 'x',
      objects: [{ id: 'a', type: 'pyramid', transform: createTransform() }],
    };
    expect(() => deserializeMap(JSON.stringify(bad))).toThrow(MapValidationError);
  });

  it('throws on a malformed transform', () => {
    const bad = {
      version: CURRENT_MAP_VERSION,
      name: 'x',
      objects: [{ id: 'a', type: 'box', transform: { position: [0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] } }],
    };
    expect(() => deserializeMap(JSON.stringify(bad))).toThrow(MapValidationError);
  });

  it('throws on a version newer than supported', () => {
    const future = { version: CURRENT_MAP_VERSION + 99, name: 'x', objects: [] };
    expect(() => deserializeMap(JSON.stringify(future))).toThrow(/version/i);
  });
});

describe('model objects (schema v2)', () => {
  it('validates a model object with an asset and round-trips', () => {
    const map = {
      version: CURRENT_MAP_VERSION,
      name: 'm',
      objects: [{ id: 'tree', type: 'model', transform: createTransform(), asset: 'models/tree.glb' }],
    };
    const restored = deserializeMap(JSON.stringify(map));
    expect(restored.objects[0]?.asset).toBe('models/tree.glb');
  });

  it('throws when a model object has no asset', () => {
    const bad = {
      version: CURRENT_MAP_VERSION,
      name: 'm',
      objects: [{ id: 'tree', type: 'model', transform: createTransform() }],
    };
    expect(() => deserializeMap(JSON.stringify(bad))).toThrow(/asset/);
  });

  it('migrates a v1 map up to the current version', () => {
    const v1 = {
      version: 1,
      name: 'old',
      objects: [{ id: 'a', type: 'box', transform: createTransform() }],
    };
    const restored = deserializeMap(JSON.stringify(v1));
    expect(restored.version).toBe(CURRENT_MAP_VERSION);
    expect(restored.objects[0]?.type).toBe('box');
  });
});

describe('createTransform', () => {
  it('returns an identity transform by default', () => {
    expect(createTransform()).toEqual({
      position: [0, 0, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
    });
  });

  it('applies overrides', () => {
    expect(createTransform({ position: [1, 2, 3] }).position).toEqual([1, 2, 3]);
  });
});
