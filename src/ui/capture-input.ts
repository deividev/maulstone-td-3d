import { type Binding, type InputDevice, inputIdToBinding } from '@/input/bindings';
import type { GamepadSource } from '@/input/sources';

export interface CaptureOptions {
  /** Required for gamepad capture; polled until a button/axis is active. */
  gamepadSource?: GamepadSource;
  /** Cancel an in-flight capture. */
  signal?: AbortSignal;
}

/**
 * Resolves the next physical input the user activates, as a {@link Binding}.
 * Keyboard/mouse capture is event-driven; gamepad capture polls the source.
 * Browser-only (DOM/RAF), so it lives in the UI layer rather than `input/`.
 */
export function captureNextInput(profile: InputDevice, options: CaptureOptions = {}): Promise<Binding> {
  if (profile === 'gamepad') {
    return captureGamepad(options);
  }
  return captureKeyboardMouse(options);
}

function captureKeyboardMouse({ signal }: CaptureOptions): Promise<Binding> {
  return new Promise((resolve, reject) => {
    const cleanup = (): void => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onMouse, true);
      signal?.removeEventListener('abort', onAbort);
    };
    const onKey = (e: KeyboardEvent): void => {
      e.preventDefault();
      cleanup();
      resolve({ kind: 'key', code: e.code });
    };
    const onMouse = (e: MouseEvent): void => {
      e.preventDefault();
      cleanup();
      resolve({ kind: 'mouse', button: e.button });
    };
    const onAbort = (): void => {
      cleanup();
      reject(new Error('Capture aborted'));
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    signal?.addEventListener('abort', onAbort);
  });
}

function captureGamepad({ gamepadSource, signal }: CaptureOptions): Promise<Binding> {
  return new Promise((resolve, reject) => {
    if (!gamepadSource) {
      reject(new Error('Gamepad capture requires a GamepadSource'));
      return;
    }
    let raf = 0;
    const stop = (): void => {
      cancelAnimationFrame(raf);
      signal?.removeEventListener('abort', onAbort);
    };
    const onAbort = (): void => {
      stop();
      reject(new Error('Capture aborted'));
    };
    const poll = (): void => {
      gamepadSource.poll();
      const first = [...gamepadSource.getActiveInputs()][0];
      const binding = first ? inputIdToBinding(first) : null;
      if (binding) {
        stop();
        resolve(binding);
        return;
      }
      raf = requestAnimationFrame(poll);
    };
    signal?.addEventListener('abort', onAbort);
    raf = requestAnimationFrame(poll);
  });
}
