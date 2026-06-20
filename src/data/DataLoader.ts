/**
 * DataLoader — fail-loud JSON loading and validation.
 * Throws DataValidationError on any schema violation.
 * Pure: no Three.js, no DOM. Caller (GameScene) decides presentation.
 */

import type { BalanceData, EntitiesData, GameData, ModelsData } from '@/data/types';

export class DataValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DataValidationError';
  }
}

/** Narrows `unknown` to a plain record (ported from serialization/map-schema.ts). */
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/**
 * Reads a finite number from a record by key.
 * Throws DataValidationError with file + field context on failure.
 */
function num(rec: Record<string, unknown>, key: string, file: string): number {
  const v = rec[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new DataValidationError(`${file}: "${key}" must be a finite number`);
  }
  return v;
}

function validateBalance(raw: unknown, file: string): BalanceData {
  if (!isRecord(raw)) {
    throw new DataValidationError(`${file}: root must be an object`);
  }

  const economyRaw = raw['economy'];
  if (!isRecord(economyRaw)) {
    throw new DataValidationError(`${file}: "economy" must be an object`);
  }

  const economy = {
    startingGold: num(economyRaw, 'startingGold', file),
    waveBonusBase: num(economyRaw, 'waveBonusBase', file),
    waveBonusPerWave: num(economyRaw, 'waveBonusPerWave', file),
    interestRate: num(economyRaw, 'interestRate', file),
    interestCap: num(economyRaw, 'interestCap', file),
    sellRefundRate: num(economyRaw, 'sellRefundRate', file),
  };

  const nexusRaw = raw['nexus'];
  if (!isRecord(nexusRaw)) {
    throw new DataValidationError(`${file}: "nexus" must be an object`);
  }

  const nexus = {
    startingIntegrity: num(nexusRaw, 'startingIntegrity', file),
  };

  return { economy, nexus };
}

function validateEntities(raw: unknown, file: string): EntitiesData {
  if (!isRecord(raw)) {
    throw new DataValidationError(`${file}: root must be an object`);
  }

  const version = raw['version'];
  if (typeof version !== 'number' || !Number.isFinite(version)) {
    throw new DataValidationError(`${file}: "version" must be a finite number`);
  }

  const enemies = raw['enemies'];
  if (!Array.isArray(enemies)) {
    throw new DataValidationError(`${file}: "enemies" must be an array`);
  }

  return { version, enemies };
}

function validateModels(raw: unknown, file: string): ModelsData {
  if (!isRecord(raw)) {
    throw new DataValidationError(`${file}: root must be an object`);
  }

  const version = raw['version'];
  if (typeof version !== 'number' || !Number.isFinite(version)) {
    throw new DataValidationError(`${file}: "version" must be a finite number`);
  }

  const models = raw['models'];
  if (!isRecord(models)) {
    throw new DataValidationError(`${file}: "models" must be an object`);
  }

  return { version, models };
}

async function readJson(path: string): Promise<unknown> {
  let text: string;
  try {
    const response = await fetch(path);
    if (!response.ok) {
      throw new DataValidationError(
        `${path}: failed to fetch (HTTP ${response.status})`,
      );
    }
    text = await response.text();
  } catch (e) {
    if (e instanceof DataValidationError) throw e;
    throw new DataValidationError(`${path}: network error — ${String(e)}`);
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new DataValidationError(`${path} is not valid JSON`);
  }
}

export class DataLoader {
  /**
   * Fetches and validates the three data files.
   * Throws DataValidationError on any schema violation.
   * Caller (GameScene) decides presentation — loader only throws.
   */
  static async loadAll(): Promise<GameData> {
    const balance = validateBalance(
      await readJson('data/balance.json'),
      'balance.json',
    );
    const entities = validateEntities(
      await readJson('data/entities.json'),
      'entities.json',
    );
    const models = validateModels(
      await readJson('data/models.json'),
      'models.json',
    );
    return { balance, entities, models };
  }
}
