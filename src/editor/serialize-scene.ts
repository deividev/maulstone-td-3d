import { meshToMapObject } from '@/serialization/map-factory';
import { CURRENT_MAP_VERSION, type MapData, type MapObject } from '@/serialization/map-schema';
import type { SceneManager } from '@/core/scene/scene-manager';

/**
 * Serializes a SceneManager back into a {@link MapData}. The reverse of
 * `loadMapInto`: only objects tagged by the map factory (`userData.mapType`) are
 * exported — primitives and models alike — so lights and editor helpers added at
 * runtime are skipped.
 */
export function serializeScene(sceneManager: SceneManager, name: string): MapData {
  const objects: MapObject[] = [];
  for (const id of sceneManager.ids()) {
    const object = sceneManager.get(id);
    if (object && object.userData['mapType'] !== undefined) {
      objects.push(meshToMapObject(object));
    }
  }
  return { version: CURRENT_MAP_VERSION, name, objects };
}
