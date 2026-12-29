import { Component, Suspense, useLayoutEffect, useMemo, useState, useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { leatherModel } from './atelier';
import { frameModel, grainTexture, lightStudio } from './studio';

// A missing texture, inaccessible GLB or lost WebGL context must leave the
// matching DOM still visible and the category controls usable.
class AssetBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Mounted({ object, slot }) {
  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    slot.object = object;
    slot.sync?.();
    invalidate();
    return () => {
      slot.object = null;
      slot.sync?.();
    };
  }, [slot, object, invalidate]);
  return <primitive object={object} dispose={null} />;
}

function disposeAsset(root) {
  const resources = new Set();
  root?.traverse((child) => {
    if (child.geometry) resources.add(child.geometry);
    for (const mat of [child.material].flat()) {
      if (!mat) continue;
      resources.add(mat);
      for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value);
    }
  });
  resources.forEach((resource) => resource.dispose());
}

function Custom({ url, slot }) {
  const [object, setObject] = useState(null);
  useEffect(() => {
    let active = true,
      asset;
    const draco = new DRACOLoader().setDecoderPath(
      'https://www.gstatic.com/draco/versioned/decoders/1.5.7/'
    );
    const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
    // Keep the DOM photo mounted until a usable model is ready.
    loader
      .loadAsync(url)
      .then(({ scene }) => {
        if (!active) {
          disposeAsset(scene);
          return;
        }
        asset = scene;
        setObject(frameModel(scene));
      })
      .catch((error) => {
        if (active)
          console.warn('Using showroom photo instead of unavailable model', error.message);
      })
      .finally(() => draco.dispose());
    return () => {
      active = false;
      disposeAsset(asset);
    };
  }, [url]);
  return object ? <Mounted object={object} slot={slot} /> : null;
}

function BuiltIn({ item, slot, grain }) {
  const object = useMemo(
    () => frameModel(leatherModel(item.shapePreset, item.leatherColor, grain)),
    [item.shapePreset, item.leatherColor, grain]
  );
  useLayoutEffect(
    () => () =>
      object.traverse((child) => {
        if (child.isMesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      }),
    [object]
  );
  return <Mounted object={object} slot={slot} />;
}

function Studio({ slots, stage, onLost }) {
  const { gl, scene, camera, size, invalidate } = useThree();
  const grain = useMemo(grainTexture, []);
  useLayoutEffect(() => {
    const dispose = lightStudio(gl, scene);
    gl.domElement.addEventListener('webglcontextlost', onLost);
    return () => {
      dispose();
      grain.dispose();
      gl.domElement.removeEventListener('webglcontextlost', onLost);
    };
  }, [gl, scene, grain, onLost]);
  useLayoutEffect(() => {
    stage.invalidate = invalidate;
    stage.draw?.();
    return () => {
      stage.invalidate = null;
    };
  }, [camera, size, stage, invalidate]);
  return slots.map((slot, i) => {
    const item = slot.item;
    if (!item.modelUrl && item.imageUrl) return null;
    return (
      <AssetBoundary key={i + ':' + (item.modelUrl || item.shapePreset)}>
        <Suspense fallback={null}>
          {item.modelUrl ? (
            <Custom url={item.modelUrl} slot={slot} />
          ) : (
            <BuiltIn item={item} slot={slot} grain={grain} />
          )}
        </Suspense>
      </AssetBoundary>
    );
  });
}

export default function LeatherStage(props) {
  return (
    <AssetBoundary>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.6]}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        fallback={<></>}
      >
        <OrthographicCamera makeDefault position={[0, 0, 1800]} near={1} far={4000} zoom={1} />
        <Studio {...props} />
      </Canvas>
    </AssetBoundary>
  );
}
