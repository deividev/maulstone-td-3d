/**
 * Data contracts for Maulstone TD runtime data files.
 * Pure: no Three.js, no DOM, no render imports.
 */

export interface EconomyConfig {
  startingGold: number;
  waveBonusBase: number;
  waveBonusPerWave: number;
  interestRate: number;
  interestCap: number;
  sellRefundRate: number;
}

export interface NexusConfig {
  startingIntegrity: number;
}

export interface BalanceData {
  economy: EconomyConfig;
  nexus: NexusConfig;
}

/** Phase-1 stub: valid, minimal. Shapes are forward-compatible. */
export interface EntitiesData {
  version: number;
  enemies: unknown[];
}

/** Phase-1 stub: valid, minimal. glTF binding shape lands Phase 6. */
export interface ModelsData {
  version: number;
  models: Record<string, unknown>;
}

export interface GameData {
  balance: BalanceData;
  entities: EntitiesData;
  models: ModelsData;
}
