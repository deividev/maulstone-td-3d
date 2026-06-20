import * as THREE from 'three';
import type { SceneManager } from '@/core/scene/scene-manager';
import { loadMapInto, modelAssets } from '@/serialization/map-factory';
import type { MapData } from '@/serialization/map-schema';
import type { ResourceManager, LoadProgress } from '@/assets/resource-manager';
import { TEST_MAP } from '@/maps/test-map';

/**
 * Adds the standard lighting rig. Lights are not part of MapData, so the runtime
 * supplies them rather than the serializer.
 */
export function addStandardLights(sceneManager: SceneManager): void {
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(4, 6, 3);
  sceneManager.add('key-light', key);
  sceneManager.add('ambient', new THREE.AmbientLight(0xffffff, 0.35));
  sceneManager.add('hemi-light', new THREE.HemisphereLight(0xbcd2ff, 0x202830, 0.5));
}

/** Loads a map into the scene and adds the standard lights. Defaults to TEST_MAP. */
export function buildGameScene(
  sceneManager: SceneManager,
  map: MapData = TEST_MAP,
  resources?: ResourceManager,
): void {
  loadMapInto(map, sceneManager, resources);
  addStandardLights(sceneManager);
}

/**
 * Preloads any model assets referenced by the map (via the ResourceManager), then
 * builds the scene. Use this when a map contains `model` objects; primitive-only
 * maps resolve immediately.
 */
export async function loadGameScene(
  sceneManager: SceneManager,
  map: MapData = TEST_MAP,
  resources?: ResourceManager,
  onProgress?: LoadProgress,
): Promise<void> {
  if (resources) {
    await resources.preload(modelAssets(map), onProgress);
  }
  buildGameScene(sceneManager, map, resources);
}
