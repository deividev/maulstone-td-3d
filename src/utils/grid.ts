/**
 * Board constants and coordinate helpers.
 * Pure: no Three.js, no DOM imports. Runs under environment: 'node'.
 */

export const TILE_SIZE = 1;
export const BOARD_TILES = 30;
export const BOARD_HALF = (BOARD_TILES * TILE_SIZE) / 2; // 15

/**
 * Grid (col, row) → world (x, z) on the XZ plane, board centered at origin.
 * Y is handled by the caller.
 */
export function gridToWorld(col: number, row: number): { x: number; z: number } {
  return {
    x: (col + 0.5) * TILE_SIZE - BOARD_HALF,
    z: (row + 0.5) * TILE_SIZE - BOARD_HALF,
  };
}

/**
 * World (x, z) → grid (col, row), inverse of gridToWorld (floor to tile).
 */
export function worldToGrid(x: number, z: number): { col: number; row: number } {
  return {
    col: Math.floor((x + BOARD_HALF) / TILE_SIZE),
    row: Math.floor((z + BOARD_HALF) / TILE_SIZE),
  };
}
