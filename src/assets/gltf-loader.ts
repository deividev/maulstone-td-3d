import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import type { ModelLoader } from '@/assets/resource-manager';

/**
 * Thin bridge implementing {@link ModelLoader} over Three's GLTFLoader, with a
 * shared LoadingManager (for aggregate progress) and optional Draco decompression.
 * Browser-only (real GL/loaders), so it lives behind the testable ResourceManager.
 */
export class GltfModelLoader implements ModelLoader {
  private readonly loader: GLTFLoader;

  constructor(manager: THREE.LoadingManager = THREE.DefaultLoadingManager) {
    this.loader = new GLTFLoader(manager);
    const draco = new DRACOLoader(manager);
    draco.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
    this.loader.setDRACOLoader(draco);
  }

  async load(url: string): Promise<THREE.Object3D> {
    const gltf = await this.loader.loadAsync(url);
    return gltf.scene;
  }
}
