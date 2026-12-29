import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function frameModel(object) {
  const bounds = new THREE.Box3().setFromObject(object);
  const size = bounds.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z);
  if (!Number.isFinite(span) || !span) throw new Error('Empty showroom model');
  const root = new THREE.Group();
  root.add(object);
  object.position.sub(bounds.getCenter(new THREE.Vector3()));
  root.scale.setScalar(1 / span);
  return new THREE.Group().add(root);
}

export function grainTexture() {
  const width = 192;
  const pixels = new Uint8Array(width * width * 4);
  let seed = 12;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    pixels.fill(145 + (seed >>> 24) * 0.43, i, i + 3);
    pixels[i + 3] = 255;
  }
  const map = new THREE.DataTexture(pixels, width, width, THREE.RGBAFormat);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.4, 1.4);
  map.generateMipmaps = true;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return map;
}

export function lightStudio(renderer, scene) {
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  const reflection = generator.fromScene(studio, 0.035);
  studio.dispose();
  generator.dispose();
  scene.environment = reflection.texture;
  scene.environmentIntensity = 0.67;
  const lights = new THREE.Group();
  for (const [color, intensity, x, y, z] of [
    [0xfff2dc, 2.14, -4, 5, 4],
    [0xffe3c9, 2.6, 4, 3, -2],
    [0xfff8f3, 0.66, 3, 1, 3],
  ]) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    lights.add(light);
  }
  scene.add(lights);
  return () => {
    scene.remove(lights);
    scene.environment = null;
    reflection.dispose();
  };
}

export { restPose } from './poses';

export { WebGLRenderer, Scene, OrthographicCamera } from 'three';
