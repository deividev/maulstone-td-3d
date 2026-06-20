import { type Binding, bindingToInputId } from '@/input/bindings';

/**
 * Resolves semantic actions from a frame's active input ids and tracks
 * press/release edges across frames. Pure — fed a set of input ids per frame.
 */
export class ActionState {
  private previous = new Set<string>();
  private current = new Set<string>();

  constructor(
    private readonly getBinding: (action: string) => Binding | undefined,
    private readonly actions: readonly string[],
  ) {}

  /** Recompute active actions from the inputs held this frame. */
  update(activeInputIds: ReadonlySet<string>): void {
    this.previous = this.current;
    const next = new Set<string>();
    for (const action of this.actions) {
      const binding = this.getBinding(action);
      if (binding && activeInputIds.has(bindingToInputId(binding))) {
        next.add(action);
      }
    }
    this.current = next;
  }

  isActive(action: string): boolean {
    return this.current.has(action);
  }

  justPressed(action: string): boolean {
    return this.current.has(action) && !this.previous.has(action);
  }

  justReleased(action: string): boolean {
    return !this.current.has(action) && this.previous.has(action);
  }
}
