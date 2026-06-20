import { clamp } from '@/core/math';
import {
  type AudioSettings,
  DEFAULT_AUDIO_SETTINGS,
} from '@/audio/audio-mixer';
import {
  type BindingsConfig,
  DEFAULT_BINDINGS,
  deserializeBindings,
} from '@/input/bindings';

export type WindowMode = 'windowed' | 'borderless' | 'fullscreen';
export const WINDOW_MODES: readonly WindowMode[] = ['windowed', 'borderless', 'fullscreen'];

export interface Resolution {
  width: number;
  height: number;
}

export const RESOLUTIONS: readonly Resolution[] = [
  { width: 1280, height: 720 },
  { width: 1600, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];

export interface GraphicsSettings {
  resolution: Resolution;
  windowMode: WindowMode;
}

export const DEFAULT_GRAPHICS: GraphicsSettings = {
  resolution: { width: 1600, height: 900 },
  windowMode: 'windowed',
};

export interface GameSettings {
  graphics: GraphicsSettings;
  audio: AudioSettings;
  bindings: BindingsConfig;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: DEFAULT_GRAPHICS,
  audio: DEFAULT_AUDIO_SETTINGS,
  bindings: DEFAULT_BINDINGS,
};

export function cloneSettings(settings: GameSettings): GameSettings {
  return JSON.parse(JSON.stringify(settings)) as GameSettings;
}

export function serializeSettings(settings: GameSettings): string {
  return JSON.stringify(settings, null, 2);
}

/**
 * Tolerant settings loader: merges saved data over defaults so that partial or
 * outdated files never crash startup. Audio is clamped; bindings are validated
 * and fall back to defaults if malformed.
 */
export function parseSettings(json: string, defaults: GameSettings = DEFAULT_SETTINGS): GameSettings {
  const result = cloneSettings(defaults);

  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return result;
  }
  if (!isRecord(raw)) return result;

  if (isRecord(raw['graphics'])) {
    result.graphics = mergeGraphics(raw['graphics'], result.graphics);
  }
  if (isRecord(raw['audio'])) {
    result.audio = mergeAudio(raw['audio'], result.audio);
  }
  if (raw['bindings'] !== undefined) {
    result.bindings = mergeBindings(raw['bindings'], result.bindings);
  }
  return result;
}

function mergeGraphics(raw: Record<string, unknown>, base: GraphicsSettings): GraphicsSettings {
  const graphics: GraphicsSettings = { ...base };
  if (isRecord(raw['resolution'])) {
    const { width, height } = raw['resolution'];
    if (isPositiveNumber(width) && isPositiveNumber(height)) {
      graphics.resolution = { width, height };
    }
  }
  if (typeof raw['windowMode'] === 'string' && isWindowMode(raw['windowMode'])) {
    graphics.windowMode = raw['windowMode'];
  }
  return graphics;
}

function mergeAudio(raw: Record<string, unknown>, base: AudioSettings): AudioSettings {
  return {
    master: isFiniteNumber(raw['master']) ? clamp(raw['master'], 0, 1) : base.master,
    music: isFiniteNumber(raw['music']) ? clamp(raw['music'], 0, 1) : base.music,
    sfx: isFiniteNumber(raw['sfx']) ? clamp(raw['sfx'], 0, 1) : base.sfx,
    muted: typeof raw['muted'] === 'boolean' ? raw['muted'] : base.muted,
  };
}

function mergeBindings(raw: unknown, base: BindingsConfig): BindingsConfig {
  try {
    return deserializeBindings(JSON.stringify(raw));
  } catch {
    return base;
  }
}

function isWindowMode(value: string): value is WindowMode {
  return (WINDOW_MODES as readonly string[]).includes(value);
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
