/**
 * Input bindings — pure data mapping semantic actions to physical inputs.
 *
 * Every binding reduces to a canonical "input id" string. Device sources emit
 * active inputs in the same format, so action resolution is set membership.
 */

export type InputDevice = 'keyboard-mouse' | 'gamepad';

export type Binding =
  | { kind: 'key'; code: string } // KeyboardEvent.code, e.g. 'KeyW'
  | { kind: 'mouse'; button: number } // 0 left, 1 middle, 2 right
  | { kind: 'gamepad-button'; button: number }
  | { kind: 'gamepad-axis'; axis: number; direction: 1 | -1 };

/** Action -> binding within a single profile. */
export type ProfileBindings = Record<string, Binding>;

export type BindingsConfig = Record<InputDevice, ProfileBindings>;

export const DEFAULT_ACTIONS = [
  'MoveForward',
  'MoveBackward',
  'MoveLeft',
  'MoveRight',
  'Jump',
  'Interact',
  'Pause',
] as const;

export type DefaultAction = (typeof DEFAULT_ACTIONS)[number];

export const DEFAULT_BINDINGS: BindingsConfig = {
  'keyboard-mouse': {
    MoveForward: { kind: 'key', code: 'KeyW' },
    MoveBackward: { kind: 'key', code: 'KeyS' },
    MoveLeft: { kind: 'key', code: 'KeyA' },
    MoveRight: { kind: 'key', code: 'KeyD' },
    Jump: { kind: 'key', code: 'Space' },
    Interact: { kind: 'key', code: 'KeyE' },
    Pause: { kind: 'key', code: 'Escape' },
  },
  gamepad: {
    MoveForward: { kind: 'gamepad-axis', axis: 1, direction: -1 },
    MoveBackward: { kind: 'gamepad-axis', axis: 1, direction: 1 },
    MoveLeft: { kind: 'gamepad-axis', axis: 0, direction: -1 },
    MoveRight: { kind: 'gamepad-axis', axis: 0, direction: 1 },
    Jump: { kind: 'gamepad-button', button: 0 },
    Interact: { kind: 'gamepad-button', button: 2 },
    Pause: { kind: 'gamepad-button', button: 9 },
  },
};

export class BindingsValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BindingsValidationError';
  }
}

/** Canonical id for a binding, shared with device sources. */
export function bindingToInputId(binding: Binding): string {
  switch (binding.kind) {
    case 'key':
      return `key:${binding.code}`;
    case 'mouse':
      return `mouse:${binding.button}`;
    case 'gamepad-button':
      return `gpb:${binding.button}`;
    case 'gamepad-axis':
      return `gpa:${binding.axis}:${binding.direction > 0 ? '+' : '-'}`;
  }
}

export function bindingsEqual(a: Binding, b: Binding): boolean {
  return bindingToInputId(a) === bindingToInputId(b);
}

/** Parses a canonical input id back into a Binding (used by live rebinding). */
export function inputIdToBinding(id: string): Binding | null {
  const [prefix, a, b] = id.split(':');
  switch (prefix) {
    case 'key':
      return a ? { kind: 'key', code: a } : null;
    case 'mouse':
      return a ? { kind: 'mouse', button: Number(a) } : null;
    case 'gpb':
      return a ? { kind: 'gamepad-button', button: Number(a) } : null;
    case 'gpa':
      return a && (b === '+' || b === '-')
        ? { kind: 'gamepad-axis', axis: Number(a), direction: b === '+' ? 1 : -1 }
        : null;
    default:
      return null;
  }
}

/** Human-readable label for a binding, for the controls UI. */
export function bindingLabel(binding: Binding): string {
  switch (binding.kind) {
    case 'key':
      return binding.code.replace(/^Key/, '').replace(/^Digit/, '');
    case 'mouse':
      return `Mouse ${binding.button}`;
    case 'gamepad-button':
      return `Pad B${binding.button}`;
    case 'gamepad-axis':
      return `Pad Axis ${binding.axis}${binding.direction > 0 ? '+' : '-'}`;
  }
}

export function cloneConfig(config: BindingsConfig): BindingsConfig {
  return {
    'keyboard-mouse': { ...config['keyboard-mouse'] },
    gamepad: { ...config.gamepad },
  };
}

export function serializeBindings(config: BindingsConfig): string {
  return JSON.stringify(config, null, 2);
}

export function deserializeBindings(json: string): BindingsConfig {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    throw new BindingsValidationError('Bindings are not valid JSON');
  }
  return validateConfig(raw);
}

function validateConfig(raw: unknown): BindingsConfig {
  if (!isRecord(raw)) {
    throw new BindingsValidationError('Bindings must be an object');
  }
  return {
    'keyboard-mouse': validateProfile(raw['keyboard-mouse'], 'keyboard-mouse'),
    gamepad: validateProfile(raw['gamepad'], 'gamepad'),
  };
}

function validateProfile(raw: unknown, profile: InputDevice): ProfileBindings {
  if (!isRecord(raw)) {
    throw new BindingsValidationError(`Profile "${profile}" is missing or not an object`);
  }
  const result: ProfileBindings = {};
  for (const [action, binding] of Object.entries(raw)) {
    result[action] = validateBinding(binding, `${profile}.${action}`);
  }
  return result;
}

function validateBinding(raw: unknown, where: string): Binding {
  if (!isRecord(raw) || typeof raw['kind'] !== 'string') {
    throw new BindingsValidationError(`Binding at ${where} is malformed`);
  }
  switch (raw['kind']) {
    case 'key':
      if (typeof raw['code'] !== 'string') break;
      return { kind: 'key', code: raw['code'] };
    case 'mouse':
      if (typeof raw['button'] !== 'number') break;
      return { kind: 'mouse', button: raw['button'] };
    case 'gamepad-button':
      if (typeof raw['button'] !== 'number') break;
      return { kind: 'gamepad-button', button: raw['button'] };
    case 'gamepad-axis':
      if (typeof raw['axis'] !== 'number' || (raw['direction'] !== 1 && raw['direction'] !== -1)) {
        break;
      }
      return { kind: 'gamepad-axis', axis: raw['axis'], direction: raw['direction'] };
  }
  throw new BindingsValidationError(`Binding at ${where} is invalid for kind "${String(raw['kind'])}"`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
