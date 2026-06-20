/**
 * Map schema — the versioned, validated JSON contract shared by the editor, the
 * runtime and disk. Pure: no Three.js, no DOM. Validation guards against data
 * coming from outside the type system (files, an editor of another version).
 */

// v2 added the 'model' object type (glTF asset reference). v1 maps migrate up.
export const CURRENT_MAP_VERSION = 2;

export type Vec3 = [number, number, number];

export interface Transform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export const PRIMITIVE_TYPES = ['box', 'sphere', 'plane', 'cylinder'] as const;
export type PrimitiveType = (typeof PRIMITIVE_TYPES)[number];

export type MapObjectType = PrimitiveType | 'model';

export interface MapObject {
  id: string;
  type: MapObjectType;
  transform: Transform;
  /** Hex color (e.g. 0x4f9dff) — primitives only. */
  color?: number;
  /** Model asset id/url — required when `type` is `'model'`. */
  asset?: string;
  name?: string;
}

export interface MapData {
  version: number;
  name: string;
  objects: MapObject[];
}

/** Thrown when external map data fails validation. */
export class MapValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MapValidationError';
  }
}

/** Identity transform, with optional overrides. */
export function createTransform(overrides: Partial<Transform> = {}): Transform {
  return {
    position: overrides.position ?? [0, 0, 0],
    rotation: overrides.rotation ?? [0, 0, 0],
    scale: overrides.scale ?? [1, 1, 1],
  };
}

export function serializeMap(map: MapData): string {
  return JSON.stringify(map, null, 2);
}

export function deserializeMap(json: string): MapData {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new MapValidationError('Map is not valid JSON');
  }
  return validateMap(migrateMap(raw));
}

/** Upgrades older map versions; rejects versions newer than this build. */
export function migrateMap(raw: unknown): unknown {
  if (!isRecord(raw)) {
    throw new MapValidationError('Map must be an object');
  }
  const version = raw['version'];
  if (typeof version !== 'number') {
    throw new MapValidationError('Map is missing a numeric "version"');
  }
  if (version > CURRENT_MAP_VERSION) {
    throw new MapValidationError(
      `Unsupported map version ${version}; this build supports up to ${CURRENT_MAP_VERSION}`,
    );
  }
  // Future migrations (version < CURRENT_MAP_VERSION) are applied here, then:
  return { ...raw, version: CURRENT_MAP_VERSION };
}

function validateMap(raw: unknown): MapData {
  if (!isRecord(raw)) {
    throw new MapValidationError('Map must be an object');
  }
  if (typeof raw['name'] !== 'string') {
    throw new MapValidationError('Map "name" must be a string');
  }
  if (!Array.isArray(raw['objects'])) {
    throw new MapValidationError('Map "objects" must be an array');
  }

  const objects = raw['objects'].map((entry, index) => validateObject(entry, index));
  return { version: CURRENT_MAP_VERSION, name: raw['name'], objects };
}

function validateObject(raw: unknown, index: number): MapObject {
  if (!isRecord(raw)) {
    throw new MapValidationError(`Object #${index} must be an object`);
  }
  if (typeof raw['id'] !== 'string' || raw['id'].length === 0) {
    throw new MapValidationError(`Object #${index} must have a non-empty string "id"`);
  }
  const id = raw['id'];
  if (!isMapObjectType(raw['type'])) {
    throw new MapValidationError(
      `Object "${id}" has unknown type "${String(raw['type'])}"`,
    );
  }
  const type = raw['type'];
  const transform = validateTransform(raw['transform'], id);

  const object: MapObject = { id, type, transform };

  if (type === 'model') {
    if (typeof raw['asset'] !== 'string' || raw['asset'].length === 0) {
      throw new MapValidationError(`Object "${id}" of type "model" requires a string "asset"`);
    }
    object.asset = raw['asset'];
  }

  if (raw['color'] !== undefined) {
    if (typeof raw['color'] !== 'number') {
      throw new MapValidationError(`Object "${id}" color must be a number`);
    }
    object.color = raw['color'];
  }
  if (raw['name'] !== undefined) {
    if (typeof raw['name'] !== 'string') {
      throw new MapValidationError(`Object "${id}" name must be a string`);
    }
    object.name = raw['name'];
  }
  return object;
}

function validateTransform(raw: unknown, id: string): Transform {
  if (!isRecord(raw)) {
    throw new MapValidationError(`Object "${id}" is missing a transform`);
  }
  return {
    position: validateVec3(raw['position'], id, 'position'),
    rotation: validateVec3(raw['rotation'], id, 'rotation'),
    scale: validateVec3(raw['scale'], id, 'scale'),
  };
}

function validateVec3(raw: unknown, id: string, field: string): Vec3 {
  if (
    !Array.isArray(raw) ||
    raw.length !== 3 ||
    !raw.every((n) => typeof n === 'number' && Number.isFinite(n))
  ) {
    throw new MapValidationError(`Object "${id}" ${field} must be 3 finite numbers`);
  }
  return [raw[0], raw[1], raw[2]] as Vec3;
}

function isMapObjectType(value: unknown): value is MapObjectType {
  return (
    typeof value === 'string' &&
    (value === 'model' || (PRIMITIVE_TYPES as readonly string[]).includes(value))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
