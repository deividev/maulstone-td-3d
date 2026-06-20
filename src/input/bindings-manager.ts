import {
  type Binding,
  type BindingsConfig,
  bindingsEqual,
  cloneConfig,
  type InputDevice,
  serializeBindings,
} from '@/input/bindings';

export interface RebindResult {
  ok: boolean;
  /** The action that already owns this input, if a conflict blocked the rebind. */
  conflict?: string;
}

export interface RebindOptions {
  /** Unbind the conflicting action instead of rejecting. */
  allowReplace?: boolean;
}

/**
 * Owns a mutable, serializable {@link BindingsConfig} and enforces that no two
 * actions in the same profile share an input. Pure — no DOM.
 */
export class BindingsManager {
  private readonly config: BindingsConfig;

  constructor(config: BindingsConfig) {
    this.config = cloneConfig(config);
  }

  get(profile: InputDevice, action: string): Binding | undefined {
    return this.config[profile][action];
  }

  /** Returns the action that already uses `binding` in `profile`, or null. */
  findConflict(profile: InputDevice, action: string, binding: Binding): string | null {
    for (const [otherAction, otherBinding] of Object.entries(this.config[profile])) {
      if (otherAction !== action && bindingsEqual(otherBinding, binding)) {
        return otherAction;
      }
    }
    return null;
  }

  rebind(
    profile: InputDevice,
    action: string,
    binding: Binding,
    options: RebindOptions = {},
  ): RebindResult {
    const conflict = this.findConflict(profile, action, binding);
    if (conflict !== null) {
      if (!options.allowReplace) {
        return { ok: false, conflict };
      }
      delete this.config[profile][conflict];
    }
    this.config[profile][action] = binding;
    return { ok: true };
  }

  toConfig(): BindingsConfig {
    return cloneConfig(this.config);
  }

  serialize(): string {
    return serializeBindings(this.config);
  }
}
