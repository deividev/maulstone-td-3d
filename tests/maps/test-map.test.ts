import { describe, expect, it } from 'vitest';
import { TEST_MAP } from '@/maps/test-map';
import { deserializeMap, serializeMap } from '@/serialization/map-schema';
import { loadMapInto } from '@/serialization/map-factory';
import { SceneManager } from '@/core/scene/scene-manager';
import { serializeScene } from '@/editor/serialize-scene';

describe('TEST_MAP', () => {
  it('is a valid map that survives serialize/deserialize', () => {
    expect(deserializeMap(serializeMap(TEST_MAP))).toEqual(TEST_MAP);
  });

  it('has unique object ids', () => {
    const ids = TEST_MAP.objects.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('includes the spinning hero', () => {
    expect(TEST_MAP.objects.some((o) => o.id === 'hero')).toBe(true);
  });

  it('loads every object into the scene manager', () => {
    const sm = new SceneManager();
    loadMapInto(TEST_MAP, sm);
    expect(sm.size).toBe(TEST_MAP.objects.length);
    expect(sm.has('hero')).toBe(true);
  });

  it('round-trips through the scene back to the same map (full pipeline)', () => {
    const sm = new SceneManager();
    loadMapInto(TEST_MAP, sm);
    expect(serializeScene(sm, TEST_MAP.name)).toEqual(TEST_MAP);
  });
});
