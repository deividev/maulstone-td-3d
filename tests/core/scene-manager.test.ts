import { beforeEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SceneManager } from '@/core/scene/scene-manager';

describe('SceneManager', () => {
  let sm: SceneManager;

  beforeEach(() => {
    sm = new SceneManager();
  });

  it('adds an object and exposes it through the registry and the scene graph', () => {
    const obj = new THREE.Object3D();
    sm.add('hero', obj);

    expect(sm.has('hero')).toBe(true);
    expect(sm.get('hero')).toBe(obj);
    expect(sm.size).toBe(1);
    expect(sm.scene.children).toContain(obj);
  });

  it('rejects duplicate ids', () => {
    sm.add('box', new THREE.Object3D());
    expect(() => sm.add('box', new THREE.Object3D())).toThrow(/box/);
  });

  it('removes an object from both registry and scene graph', () => {
    const obj = new THREE.Object3D();
    sm.add('box', obj);

    expect(sm.remove('box')).toBe(true);
    expect(sm.has('box')).toBe(false);
    expect(sm.scene.children).not.toContain(obj);
  });

  it('returns false when removing an unknown id', () => {
    expect(sm.remove('ghost')).toBe(false);
  });

  it('returns undefined for an unknown id', () => {
    expect(sm.get('ghost')).toBeUndefined();
  });

  it('clears every tracked object', () => {
    sm.add('a', new THREE.Object3D());
    sm.add('b', new THREE.Object3D());
    sm.clear();

    expect(sm.size).toBe(0);
    expect(sm.scene.children).toHaveLength(0);
  });

  it('lists tracked ids', () => {
    sm.add('a', new THREE.Object3D());
    sm.add('b', new THREE.Object3D());
    expect(sm.ids().sort()).toEqual(['a', 'b']);
  });
});
