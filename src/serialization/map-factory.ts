import * as THREE from 'three';
import type { SceneManager } from '@/core/scene/scene-manager';
import type { ResourceManager } from '@/assets/resource-manager';
import {
  createTransform,
  type MapData,
  type MapObject,
  type MapObjectType,
  type PrimitiveType,
  type Transform,
  type Vec3,
} from '@/serialization/map-schema';

const DEFAULT_COLOR = 0xffffff;

function createGeometry(type: PrimitiveType): THREE.BufferGeometry {
  switch (type) {
    case 'box':
      return new THREE.BoxGeometry(1, 1, 1);
    case 'sphere':
      return new THREE.SphereGeometry(0.5, 32, 16);
    case 'plane':
      return new THREE.PlaneGeometry(1, 1);
    case 'cylinder':
      return new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
  }
}

/** Writes a map transform onto a Three.js object. */
export function applyTransform(object: THREE.Object3D, transform: Transform): void {
  object.position.fromArray(transform.position);
  object.rotation.set(transform.rotation[0], transform.rotation[1], transform.rotation[2]);
  object.scale.fromArray(transform.scale);
}

function tag(object: THREE.Object3D, mapObject: MapObject): void {
  object.name = mapObject.id;
  object.userData['mapType'] = mapObject.type;
  if (mapObject.name !== undefined) {
    object.userData['mapName'] = mapObject.name;
  }
  applyTransform(object, mapObject.transform);
}

/** Builds a renderable mesh from a primitive map object. */
export function objectToMesh(object: MapObject): THREE.Mesh {
  if (object.type === 'model') {
    throw new Error(`objectToMesh: "${object.id}" is a model — use instantiateMapObject`);
  }
  const geometry = createGeometry(object.type);
  const material = new THREE.MeshStandardMaterial({
    color: object.color ?? DEFAULT_COLOR,
    roughness: 0.5,
  });
  const mesh = new THREE.Mesh(geometry, material);
  tag(mesh, object);
  return mesh;
}

/** Builds any map object: primitives directly, models cloned from preloaded assets. */
export function instantiateMapObject(
  object: MapObject,
  resources?: ResourceManager,
): THREE.Object3D {
  if (object.type !== 'model') {
    return objectToMesh(object);
  }
  if (!object.asset) {
    throw new Error(`Map object "${object.id}" is a model but has no asset`);
  }
  if (!resources) {
    throw new Error(`Map object "${object.id}" is a model but no ResourceManager was provided`);
  }
  const instance = resources.instantiate(object.asset);
  tag(instance, object);
  instance.userData['asset'] = object.asset;
  return instance;
}

/** Reverse of the factory — used by the editor to serialize edited objects. */
export function meshToMapObject(object: THREE.Object3D): MapObject {
  const type = object.userData['mapType'] as MapObjectType | undefined;
  if (type === undefined) {
    throw new Error(`Object "${object.name}" has no mapType in userData`);
  }
  const transform = createTransform({
    position: object.position.toArray() as Vec3,
    rotation: [object.rotation.x, object.rotation.y, object.rotation.z],
    scale: object.scale.toArray() as Vec3,
  });

  const result: MapObject = { id: object.name, type, transform };
  if (type === 'model') {
    result.asset = object.userData['asset'] as string;
  } else if (
    object instanceof THREE.Mesh &&
    object.material instanceof THREE.MeshStandardMaterial
  ) {
    result.color = object.material.color.getHex();
  }
  const mapName = object.userData['mapName'];
  if (typeof mapName === 'string') {
    result.name = mapName;
  }
  return result;
}

/** Unique model asset urls referenced by a map (to preload before building). */
export function modelAssets(map: MapData): string[] {
  const assets = new Set<string>();
  for (const object of map.objects) {
    if (object.type === 'model' && object.asset) {
      assets.add(object.asset);
    }
  }
  return [...assets];
}

/** Instantiates every map object and registers it in the SceneManager by id. */
export function loadMapInto(
  map: MapData,
  sceneManager: SceneManager,
  resources?: ResourceManager,
): THREE.Object3D[] {
  return map.objects.map((object) =>
    sceneManager.add(object.id, instantiateMapObject(object, resources)),
  );
}
