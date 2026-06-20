import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './ui/ui.css';
import { clamp, GameLoop, SceneManager } from '@/core';
import {
  BindingsManager,
  DEFAULT_ACTIONS,
  GamepadSource,
  InputManager,
  KeyboardMouseSource,
} from '@/input';
import { AudioManager } from '@/audio';
import {
  ElectronPersistence,
  GameStateMachine,
  getElectronApi,
  LocalStoragePersistence,
  SettingsStore,
  type GraphicsSettings,
} from '@/state';
import { MainMenu, OptionsMenu, PauseMenu, UIManager } from '@/ui';
import { buildGameScene, createSteamService } from '@/runtime';

/**
 * Phase 6 bootstrap: wires the engine, input, audio, settings and UI together.
 * Boots into the main menu; Start enters the scene; Options edits graphics/audio/
 * controls; settings persist across reloads.
 */
function bootstrap(): void {
  const container = document.getElementById('app');
  if (!container) throw new Error('#app container not found');

  // --- Settings (persisted: Electron userData when packaged, else localStorage) ---
  const electronApi = getElectronApi();
  const settings = new SettingsStore(
    electronApi ? new ElectronPersistence(electronApi) : new LocalStoragePersistence(),
  );

  // Steam: pluggable; no-op in the browser or when steamworks.js / Steam is absent.
  const steam = createSteamService(electronApi?.steam ?? null);

  // --- Rendering ---
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  container.appendChild(renderer.domElement);

  const scenes = new SceneManager();
  scenes.scene.background = new THREE.Color(0x0b0d12);

  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(5, 4, 6);
  camera.lookAt(0, 0.5, 0);

  // Build the scene from the test map (primitives via the factory) + lights.
  buildGameScene(scenes);
  const hero = scenes.get('hero');

  const applyGraphics = (graphics: GraphicsSettings): void => {
    renderer.setPixelRatio(clamp(window.devicePixelRatio, 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    // In Electron, push resolution + window mode to the native BrowserWindow.
    electronApi?.setWindowMode(
      graphics.windowMode,
      graphics.resolution.width,
      graphics.resolution.height,
    );
  };
  applyGraphics(settings.get().graphics);
  window.addEventListener('resize', () => applyGraphics(settings.get().graphics));

  // --- Play-mode camera (orbit during play; the editor has its own) ---
  const cameraControls = new OrbitControls(camera, renderer.domElement);
  cameraControls.target.set(0, 0.5, 0);
  cameraControls.enableDamping = true;
  cameraControls.enablePan = false;
  cameraControls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
  cameraControls.mouseButtons.MIDDLE = THREE.MOUSE.DOLLY;
  cameraControls.enabled = false; // enabled while Playing (both game and editor)

  // --- Input ---
  const keyboardMouse = new KeyboardMouseSource();
  keyboardMouse.attach();
  const gamepad = new GamepadSource();
  const bindings = new BindingsManager(settings.get().bindings);
  const input = new InputManager({
    bindings,
    actions: DEFAULT_ACTIONS,
    keyboardMouse,
    gamepad,
  });

  // --- Audio (created on first user gesture to satisfy autoplay policy) ---
  let audio: AudioManager | null = null;
  const ensureAudio = (): AudioManager => {
    if (!audio) {
      audio = new AudioManager();
      camera.add(audio.listener);
      audio.applySettings(settings.get().audio);
    }
    return audio;
  };

  // --- State + UI ---
  const stateMachine = new GameStateMachine();

  // The camera works in BOTH modes. In play mode left+right orbit; in the editor
  // the left button is reserved for the gizmo, so the camera orbits with the
  // right button. Active whenever we are Playing (the editor is toggled in play).
  let editorActive = false;
  const updateCameraEnabled = (): void => {
    cameraControls.enabled = stateMachine.is('Playing');
  };
  const updateCameraButtons = (): void => {
    cameraControls.mouseButtons.LEFT = editorActive
      ? (null as unknown as THREE.MOUSE)
      : THREE.MOUSE.ROTATE;
  };
  stateMachine.onChange(updateCameraEnabled);
  const mainMenu = new MainMenu({
    onStart: () => {
      ensureAudio();
      steam.unlockAchievement('GAME_STARTED'); // demo achievement (no-op without Steam)
      stateMachine.transition('Playing');
    },
    onOptions: () => stateMachine.openOptions(),
    onExit: () => (electronApi ? electronApi.quit() : window.close()),
  });
  const options = new OptionsMenu(
    settings,
    bindings,
    {
      onBack: () => stateMachine.closeOptions(),
      onApplyGraphics: (graphics) => applyGraphics(graphics),
      onApplyAudio: (audioSettings) => audio?.applySettings(audioSettings),
    },
    gamepad,
  );
  const pauseMenu = new PauseMenu({
    onResume: () => stateMachine.transition('Playing'),
    onOptions: () => stateMachine.openOptions(),
    onQuitToMenu: () => stateMachine.transition('MainMenu'),
  });
  const ui = new UIManager(stateMachine, { mainMenu, options, pauseMenu });
  ui.mount(container);

  // --- Editor (DEV-only; dropped from the production/Steam build) ---
  if (import.meta.env.DEV) {
    void import('@/editor').then(({ EditorController }) => {
      const editor = new EditorController({
        camera,
        domElement: renderer.domElement,
        sceneManager: scenes,
        getName: () => 'test-map',
      });
      window.addEventListener('keydown', (event) => {
        if (event.code !== 'F2') return;
        editorActive = !editorActive;
        if (editorActive) editor.enable();
        else editor.disable();
        updateCameraButtons();
      });
    });
  }

  // --- Loop ---
  const loop = new GameLoop({
    update: (dt) => {
      input.update();
      if (editorActive) return; // editor drives the camera; pause game logic
      if (stateMachine.is('Playing')) {
        if (input.justPressed('Pause')) {
          stateMachine.transition('Paused');
          return;
        }
        if (hero) hero.rotation.y += dt * 0.9;
      } else if (stateMachine.is('Paused') && input.justPressed('Pause')) {
        stateMachine.transition('Playing');
      }
    },
    render: () => {
      if (cameraControls.enabled) cameraControls.update();
      renderer.render(scenes.scene, camera);
    },
  });
  loop.start();
}

bootstrap();
