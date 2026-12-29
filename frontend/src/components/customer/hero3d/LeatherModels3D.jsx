import { Component, Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

let cachedLeatherTexture = null;

function getLeatherGrainTexture() {
  if (cachedLeatherTexture || typeof document === 'undefined') {
    return cachedLeatherTexture;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 115 + Math.floor(Math.random() * 36);
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedLeatherTexture = tex;
  return tex;
}

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function GltfModelMesh({ url }) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => scene.clone(), [scene]);
  return <primitive object={cloned} scale={1.15} />;
}

export function ProceduralLeatherShape({ shapePreset = 'handbag', color = '#A8795C' }) {
  const bumpMap = useMemo(() => getLeatherGrainTexture(), []);
  const leatherMat = useMemo(
    () => ({
      color,
      roughness: 0.58,
      metalness: 0.08,
      bumpMap,
      bumpScale: 0.025,
    }),
    [color, bumpMap]
  );

  const brassMat = {
    color: '#D4AF6A',
    roughness: 0.25,
    metalness: 0.85,
  };

  const stitchMat = {
    color: '#EFE5D8',
    roughness: 0.7,
    metalness: 0.05,
  };

  switch (shapePreset) {
    case 'wallet':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.35, 0.9, 0.22]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0, 0.115]} castShadow>
            <boxGeometry args={[1.25, 0.8, 0.02]} />
            <meshStandardMaterial {...stitchMat} />
          </mesh>
          <mesh position={[0.45, 0, 0.13]} castShadow>
            <boxGeometry args={[0.18, 0.18, 0.03]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'belt':
      return (
        <group rotation={[0.35, 0, 0.15]}>
          <mesh castShadow receiveShadow>
            <torusGeometry args={[0.72, 0.11, 20, 48]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0.72, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <boxGeometry args={[0.26, 0.24, 0.08]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'backpack':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 1.32, 0.56]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, -0.22, 0.31]} castShadow>
            <boxGeometry args={[0.78, 0.58, 0.14]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.72, -0.05]} castShadow>
            <torusGeometry args={[0.2, 0.045, 12, 28, Math.PI]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.1, 0.32]} castShadow>
            <boxGeometry args={[0.16, 0.12, 0.05]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'laptop_bag':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.55, 1.05, 0.32]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.6, 0]} castShadow>
            <torusGeometry args={[0.24, 0.045, 12, 28, Math.PI]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[-0.45, 0.1, 0.17]} castShadow>
            <boxGeometry args={[0.1, 0.22, 0.04]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
          <mesh position={[0.45, 0.1, 0.17]} castShadow>
            <boxGeometry args={[0.1, 0.22, 0.04]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'travel_bag':
      return (
        <group>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.56, 0.56, 1.6, 28]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.55, 0]} castShadow>
            <torusGeometry args={[0.28, 0.045, 12, 28, Math.PI]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[-0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.575, 0.575, 0.08, 28]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
          <mesh position={[0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.575, 0.575, 0.08, 28]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'footwear':
      return (
        <group rotation={[0.15, -0.3, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.35, 0.14, 0.56]} />
            <meshStandardMaterial color="#3E2A22" roughness={0.75} />
          </mesh>
          <mesh position={[-0.1, 0.06, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.42, 0.5]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0.15, 0.28, 0]} castShadow>
            <boxGeometry args={[0.22, 0.06, 0.42]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'jacket':
      return (
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[1.05, 1.3, 0.34]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[-0.68, 0.15, 0]} rotation={[0, 0, 0.22]} castShadow>
            <boxGeometry args={[0.3, 1.05, 0.26]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0.68, 0.15, 0]} rotation={[0, 0, -0.22]} castShadow>
            <boxGeometry args={[0.3, 1.05, 0.26]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0.08, 0.05, 0.18]} castShadow>
            <boxGeometry args={[0.04, 1.05, 0.03]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );

    case 'handbag':
    default:
      return (
        <group>
          <mesh position={[0, -0.15, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.38, 1.02, 0.48]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.12, 0.24]} castShadow>
            <boxGeometry args={[1.32, 0.54, 0.06]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <torusGeometry args={[0.34, 0.055, 16, 36, Math.PI]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          <mesh position={[0, -0.12, 0.28]} castShadow>
            <boxGeometry args={[0.18, 0.22, 0.04]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
        </group>
      );
  }
}

export default function LeatherProductMesh({ item }) {
  if (item?.modelUrl) {
    return (
      <ModelErrorBoundary
        fallback={
          <ProceduralLeatherShape
            shapePreset={item?.shapePreset}
            color={item?.leatherColor || '#A8795C'}
          />
        }
      >
        <Suspense
          fallback={
            <ProceduralLeatherShape
              shapePreset={item?.shapePreset}
              color={item?.leatherColor || '#A8795C'}
            />
          }
        >
          <GltfModelMesh url={item.modelUrl} />
        </Suspense>
      </ModelErrorBoundary>
    );
  }

  return (
    <ProceduralLeatherShape
      shapePreset={item?.shapePreset}
      color={item?.leatherColor || '#A8795C'}
    />
  );
}
