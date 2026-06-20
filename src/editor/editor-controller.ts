import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import type { SceneManager } from '@/core/scene/scene-manager';
import { serializeMap } from '@/serialization/map-schema';
import { SelectionManager } from '@/editor/selection-manager';
import { serializeScene } from '@/editor/serialize-scene';

export interface EditorControllerOptions {
  camera: THREE.Camera;
  domElement: HTMLElement;
  sceneManager: SceneManager;
  /** Map name used when saving. */
  getName?: () => string;
}

type Mode = 'translate' | 'rotate' | 'scale';
const MODE_KEYS: Record<string, Mode> = { KeyW: 'translate', KeyE: 'rotate', KeyR: 'scale' };
const DRAG_THRESHOLD_PX = 5;

/**
 * In-app editor: a TransformControls gizmo to move/rotate/scale the selected
 * object (left button), click-to-select by raycast, and Ctrl+S to save the scene
 * as a map JSON. The camera is owned by the runtime (right button), so the editor
 * never touches it. DEV-only — loaded behind `import.meta.env.DEV` so it never
 * ships in the production (Steam) build. Thin Three.js/DOM bridge.
 */
export class EditorController {
  private readonly camera: THREE.Camera;
  private readonly domElement: HTMLElement;
  private readonly sceneManager: SceneManager;
  private readonly getName: () => string;

  private readonly transform: TransformControls;
  private readonly selection = new SelectionManager();
  private readonly pointerStart = new THREE.Vector2();
  private readonly hud: HTMLElement;
  private readonly modeButtons = {} as Record<Mode, HTMLButtonElement>;
  private enabled = false;
  private justDragged = false;

  constructor(options: EditorControllerOptions) {
    this.camera = options.camera;
    this.domElement = options.domElement;
    this.sceneManager = options.sceneManager;
    this.getName = options.getName ?? (() => 'map');

    this.transform = new TransformControls(this.camera, this.domElement);
    this.transform.setSize(1.25);
    this.sceneManager.scene.add(this.transform.getHelper());
    this.transform.getHelper().visible = false;
    this.transform.addEventListener('dragging-changed', (event) => {
      if (event.value) this.justDragged = true;
    });

    this.hud = this.buildHud();
    document.body.append(this.hud);
    this.setMode('translate');
  }

  enable(): void {
    if (this.enabled) return;
    this.enabled = true;
    this.transform.getHelper().visible = true;
    this.hud.style.display = 'flex';
    this.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.domElement.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
  }

  disable(): void {
    if (!this.enabled) return;
    this.enabled = false;
    this.transform.detach();
    this.transform.getHelper().visible = false;
    this.hud.style.display = 'none';
    this.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.domElement.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
  }

  /** Serializes the current scene and downloads it as a map JSON. */
  save(): void {
    const map = serializeScene(this.sceneManager, this.getName());
    downloadText(`${map.name}.json`, serializeMap(map));
  }

  private buildHud(): HTMLElement {
    const bar = document.createElement('div');
    bar.style.cssText =
      'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);display:none;' +
      'gap:8px;align-items:center;padding:8px 12px;background:#161a23ee;' +
      'border:1px solid #232938;border-radius:10px;font-family:system-ui,sans-serif;z-index:20;';

    const makeButton = (label: string, mode: Mode): HTMLButtonElement => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText =
        'appearance:none;border:1px solid #2c3346;background:#1d2230;color:#e6e9ef;' +
        'padding:6px 12px;border-radius:6px;cursor:pointer;font-size:13px;';
      b.onclick = () => this.setMode(mode);
      this.modeButtons[mode] = b;
      return b;
    };

    const hint = document.createElement('span');
    hint.textContent = 'Left: select/drag · Right: orbit camera · Ctrl+S: save · Esc: deselect';
    hint.style.cssText = 'margin-left:8px;color:#8b93a7;font-size:12px;';

    bar.append(
      makeButton('Move (W)', 'translate'),
      makeButton('Rotate (E)', 'rotate'),
      makeButton('Scale (R)', 'scale'),
      hint,
    );
    return bar;
  }

  private setMode(mode: Mode): void {
    this.transform.setMode(mode);
    for (const m of ['translate', 'rotate', 'scale'] as Mode[]) {
      const b = this.modeButtons[m];
      if (!b) continue;
      const active = m === mode;
      b.style.background = active ? '#4f9dff' : '#1d2230';
      b.style.color = active ? '#06121f' : '#e6e9ef';
    }
  }

  private selectableObjects(): THREE.Object3D[] {
    const objects: THREE.Object3D[] = [];
    for (const id of this.sceneManager.ids()) {
      const object = this.sceneManager.get(id);
      if (object instanceof THREE.Mesh && object.userData['mapType'] !== undefined) {
        objects.push(object);
      }
    }
    return objects;
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.pointerStart.set(event.clientX, event.clientY);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (event.button !== 0) return; // left button only; right/middle drive the camera
    if (this.transform.dragging) return;
    if (this.justDragged) {
      this.justDragged = false; // the gizmo was just released — not a selection click
      return;
    }
    const moved = this.pointerStart.distanceTo(new THREE.Vector2(event.clientX, event.clientY));
    if (moved > DRAG_THRESHOLD_PX) return; // camera drag, not a click

    const rect = this.domElement.getBoundingClientRect();
    const ndc = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((event.clientY - rect.top) / rect.height) * 2 + 1,
    };
    const hit = this.selection.pickAt(ndc, this.camera, this.selectableObjects());
    if (hit) {
      this.selection.select(hit);
      this.transform.attach(hit);
    } else {
      this.selection.deselect();
      this.transform.detach();
    }
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if ((event.ctrlKey || event.metaKey) && event.code === 'KeyS') {
      event.preventDefault();
      this.save();
      return;
    }
    const mode = MODE_KEYS[event.code];
    if (mode) {
      this.setMode(mode);
    } else if (event.code === 'Escape') {
      this.selection.deselect();
      this.transform.detach();
    }
  };
}

function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
