import { CURRENT_MAP_VERSION, type MapData } from '@/serialization/map-schema';

/**
 * Test map used to validate the whole pipeline (schema → factory → scene →
 * editor). A floor plus a few primitives at varied transforms and colors. The
 * `hero` box is spun by the runtime during play.
 */
export const TEST_MAP: MapData = {
  version: CURRENT_MAP_VERSION,
  name: 'test-map',
  objects: [
    {
      id: 'floor',
      type: 'plane',
      transform: { position: [0, 0, 0], rotation: [-Math.PI / 2, 0, 0], scale: [20, 20, 1] },
      color: 0x303644,
    },
    {
      id: 'hero',
      type: 'box',
      transform: { position: [0, 0.5, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      color: 0x4f9dff,
    },
    {
      id: 'pillar-left',
      type: 'cylinder',
      transform: { position: [-3, 1, -2], rotation: [0, 0, 0], scale: [1, 2, 1] },
      color: 0x57c785,
    },
    {
      id: 'pillar-right',
      type: 'cylinder',
      transform: { position: [3, 1, -2], rotation: [0, 0, 0], scale: [1, 2, 1] },
      color: 0x57c785,
    },
    {
      id: 'ball',
      type: 'sphere',
      transform: { position: [2, 0.6, 2], rotation: [0, 0, 0], scale: [1.2, 1.2, 1.2] },
      color: 0xff7a59,
    },
    {
      id: 'ramp',
      type: 'box',
      transform: { position: [-2, 0.3, 2], rotation: [0, 0.4, 0.2], scale: [3, 0.5, 1] },
      color: 0xf2c14e,
    },
  ],
};
