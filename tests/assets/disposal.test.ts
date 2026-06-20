import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { disposeObject3D } from '@/assets/disposal';

describe('disposeObject3D', () => {
  it('disposes geometry, material and its textures', () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const mesh = new THREE.Mesh(geometry, material);

    const geo = vi.spyOn(geometry, 'dispose');
    const mat = vi.spyOn(material, 'dispose');
    const tex = vi.spyOn(texture, 'dispose');

    disposeObject3D(mesh);

    expect(geo).toHaveBeenCalledOnce();
    expect(mat).toHaveBeenCalledOnce();
    expect(tex).toHaveBeenCalledOnce();
  });

  it('disposes nested children in the subtree', () => {
    const root = new THREE.Group();
    const childGeo = new THREE.SphereGeometry(0.5);
    const child = new THREE.Mesh(childGeo, new THREE.MeshBasicMaterial());
    root.add(child);

    const spy = vi.spyOn(childGeo, 'dispose');
    disposeObject3D(root);
    expect(spy).toHaveBeenCalledOnce();
  });

  it('handles an array of materials', () => {
    const m1 = new THREE.MeshBasicMaterial();
    const m2 = new THREE.MeshBasicMaterial();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [m1, m2]);

    const s1 = vi.spyOn(m1, 'dispose');
    const s2 = vi.spyOn(m2, 'dispose');
    disposeObject3D(mesh);

    expect(s1).toHaveBeenCalledOnce();
    expect(s2).toHaveBeenCalledOnce();
  });

  it('does nothing for an empty object', () => {
    expect(() => disposeObject3D(new THREE.Object3D())).not.toThrow();
  });
});
