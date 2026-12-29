import { Component, Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox, useGLTF } from '@react-three/drei';

let cachedLeatherTexture = null;

function getLeatherGrainTexture() {
  if (cachedLeatherTexture || typeof document === 'undefined') {
    return cachedLeatherTexture;
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  // Generate organic multi-scale pebbled full-grain leather texture
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const cell =
        Math.sin(x * 0.45 + Math.cos(y * 0.35) * 1.4) *
        Math.cos(y * 0.45 + Math.sin(x * 0.35) * 1.4);
      const micro = (Math.random() - 0.5) * 28;
      const v = Math.max(70, Math.min(210, Math.floor(138 + cell * 28 + micro)));
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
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
  const normalizedScene = useMemo(() => {
    const cloned = scene.clone(true);
    cloned.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    // Normalize any arbitrary GLB/GLTF scale and center it at origin
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetSize = 1.55;
    const scale = targetSize / maxDim;

    cloned.scale.multiplyScalar(scale);
    cloned.position.sub(center.multiplyScalar(scale));

    return cloned;
  }, [scene]);

  return <primitive object={normalizedScene} />;
}

export function ProceduralLeatherShape({ shapePreset = 'handbag', color = '#A8795C' }) {
  const bumpMap = useMemo(() => getLeatherGrainTexture(), []);

  const leatherMat = useMemo(
    () => ({
      color,
      roughness: 0.52,
      metalness: 0.06,
      bumpMap,
      bumpScale: 0.028,
    }),
    [color, bumpMap]
  );

  const trimColor = useMemo(() => {
    const c = new THREE.Color(color);
    c.multiplyScalar(0.82);
    return `#${c.getHexString()}`;
  }, [color]);

  const trimMat = useMemo(
    () => ({
      color: trimColor,
      roughness: 0.48,
      metalness: 0.08,
      bumpMap,
      bumpScale: 0.018,
    }),
    [trimColor, bumpMap]
  );

  const brassMat = {
    color: '#D8B467',
    roughness: 0.22,
    metalness: 0.88,
  };

  const stitchMat = {
    color: '#F2E7D8',
    roughness: 0.72,
    metalness: 0.02,
  };

  switch (shapePreset) {
    case 'wallet':
      return (
        <group rotation={[0.14, -0.25, 0.06]}>
          {/* Outer bifold body */}
          <RoundedBox args={[1.42, 0.96, 0.19]} radius={0.055} smoothness={5} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Interior card-slot layer edge */}
          <RoundedBox
            args={[1.32, 0.86, 0.21]}
            radius={0.03}
            smoothness={4}
            position={[0, 0.02, 0]}
            castShadow
          >
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Saddle stitch accent */}
          <RoundedBox args={[1.34, 0.88, 0.02]} radius={0.01} position={[0, 0, 0.1]}>
            <meshStandardMaterial {...stitchMat} />
          </RoundedBox>
          {/* Brass crest plaque */}
          <RoundedBox args={[0.24, 0.11, 0.03]} radius={0.012} position={[0.42, -0.24, 0.105]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'belt':
      return (
        <group rotation={[0.38, 0.12, 0.18]}>
          {/* Coiled leather strap */}
          <mesh castShadow receiveShadow>
            <torusGeometry args={[0.72, 0.105, 24, 64]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          {/* Inner bevelled lining */}
          <mesh castShadow>
            <torusGeometry args={[0.68, 0.07, 16, 48]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Leather keeper loop */}
          <RoundedBox args={[0.12, 0.25, 0.24]} radius={0.02} position={[0.58, 0.42, 0]} rotation={[0, 0, -0.6]} castShadow>
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Sculpted antique brass buckle frame */}
          <group position={[0.74, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <RoundedBox args={[0.28, 0.26, 0.05]} radius={0.025} castShadow>
              <meshStandardMaterial {...brassMat} />
            </RoundedBox>
            <mesh position={[0, 0, 0.03]} castShadow>
              <boxGeometry args={[0.18, 0.035, 0.03]} />
              <meshStandardMaterial {...brassMat} />
            </mesh>
          </group>
        </group>
      );

    case 'backpack':
      return (
        <group>
          {/* Main rucksack body */}
          <RoundedBox args={[1.08, 1.36, 0.54]} radius={0.14} smoothness={5} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Rounded top flap */}
          <RoundedBox
            args={[1.06, 0.38, 0.58]}
            radius={0.12}
            smoothness={4}
            position={[0, 0.5, 0.03]}
            castShadow
          >
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Front zippered pocket */}
          <RoundedBox
            args={[0.82, 0.58, 0.16]}
            radius={0.08}
            smoothness={4}
            position={[0, -0.24, 0.29]}
            castShadow
          >
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Top grab handle */}
          <mesh position={[0, 0.72, -0.04]} castShadow>
            <torusGeometry args={[0.19, 0.042, 14, 32, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Twin rear shoulder straps */}
          <RoundedBox args={[0.14, 1.02, 0.06]} radius={0.025} position={[-0.28, -0.05, -0.29]} castShadow>
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          <RoundedBox args={[0.14, 1.02, 0.06]} radius={0.025} position={[0.28, -0.05, -0.29]} castShadow>
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Brass clasp & zipper pull */}
          <RoundedBox args={[0.18, 0.14, 0.05]} radius={0.02} position={[0, 0.26, 0.33]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
          <RoundedBox args={[0.1, 0.06, 0.04]} radius={0.01} position={[0, -0.02, 0.38]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'laptop_bag':
      return (
        <group>
          {/* Slim structured briefcase body */}
          <RoundedBox args={[1.56, 1.06, 0.3]} radius={0.08} smoothness={5} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Front slip panel */}
          <RoundedBox
            args={[1.44, 0.74, 0.06]}
            radius={0.04}
            smoothness={4}
            position={[0, -0.1, 0.15]}
            castShadow
          >
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Twin rolled handles */}
          <mesh position={[0, 0.56, 0.06]} castShadow>
            <torusGeometry args={[0.25, 0.04, 14, 32, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          <mesh position={[0, 0.56, -0.06]} castShadow>
            <torusGeometry args={[0.25, 0.04, 14, 32, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Brass D-rings & zipper */}
          <RoundedBox args={[0.1, 0.18, 0.04]} radius={0.015} position={[-0.46, 0.16, 0.17]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
          <RoundedBox args={[0.1, 0.18, 0.04]} radius={0.015} position={[0.46, 0.16, 0.17]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'travel_bag':
      return (
        <group>
          {/* Cabin duffel barrel */}
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <capsuleGeometry args={[0.52, 0.78, 16, 36]} />
            <meshStandardMaterial {...leatherMat} />
          </mesh>
          {/* Twin wrap-around harness straps */}
          <mesh position={[-0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.535, 0.535, 0.1, 32]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          <mesh position={[0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.535, 0.535, 0.1, 32]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Arched leather handles */}
          <mesh position={[0, 0.52, 0.14]} castShadow>
            <torusGeometry args={[0.27, 0.042, 14, 32, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          <mesh position={[0, 0.52, -0.14]} castShadow>
            <torusGeometry args={[0.27, 0.042, 14, 32, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Brass hardware rings */}
          <RoundedBox args={[0.08, 0.14, 0.08]} radius={0.015} position={[-0.86, 0.05, 0]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
          <RoundedBox args={[0.08, 0.14, 0.08]} radius={0.015} position={[0.86, 0.05, 0]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'footwear':
      return (
        <group rotation={[0.16, -0.35, 0.05]}>
          {/* Contoured sole */}
          <RoundedBox args={[1.38, 0.12, 0.56]} radius={0.05} smoothness={4} position={[0, -0.22, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A22" roughness={0.75} />
          </RoundedBox>
          {/* Stacked heel */}
          <RoundedBox args={[0.38, 0.12, 0.52]} radius={0.03} position={[-0.48, -0.3, 0]} castShadow>
            <meshStandardMaterial color="#2D1E18" roughness={0.7} />
          </RoundedBox>
          {/* Sculpted leather vamp & upper */}
          <RoundedBox args={[1.18, 0.38, 0.5]} radius={0.14} smoothness={5} position={[-0.06, 0.02, 0]} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Penny loafer saddle strap */}
          <RoundedBox args={[0.26, 0.08, 0.52]} radius={0.025} position={[0.14, 0.2, 0]} castShadow>
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Brass bit accent */}
          <RoundedBox args={[0.12, 0.04, 0.24]} radius={0.01} position={[0.14, 0.245, 0]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'jacket':
      return (
        <group>
          {/* Tailored leather torso */}
          <RoundedBox args={[1.04, 1.28, 0.34]} radius={0.12} smoothness={5} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Notched lapel collar */}
          <RoundedBox
            args={[0.42, 0.34, 0.08]}
            radius={0.02}
            position={[-0.22, 0.44, 0.18]}
            rotation={[0, 0, 0.28]}
            castShadow
          >
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          <RoundedBox
            args={[0.42, 0.34, 0.08]}
            radius={0.02}
            position={[0.22, 0.44, 0.18]}
            rotation={[0, 0, -0.28]}
            castShadow
          >
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Contoured sleeves */}
          <RoundedBox
            args={[0.28, 1.04, 0.26]}
            radius={0.09}
            smoothness={4}
            position={[-0.66, 0.1, 0]}
            rotation={[0, 0, 0.22]}
            castShadow
          >
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          <RoundedBox
            args={[0.28, 1.04, 0.26]}
            radius={0.09}
            smoothness={4}
            position={[0.66, 0.1, 0]}
            rotation={[0, 0, -0.22]}
            castShadow
          >
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Asymmetrical brass zipper */}
          <RoundedBox args={[0.045, 1.02, 0.04]} radius={0.01} position={[0.12, -0.02, 0.18]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
        </group>
      );

    case 'handbag':
    default:
      return (
        <group>
          {/* Structured tote/satchel body */}
          <RoundedBox args={[1.38, 1.02, 0.48]} radius={0.11} smoothness={5} position={[0, -0.14, 0]} castShadow receiveShadow>
            <meshStandardMaterial {...leatherMat} />
          </RoundedBox>
          {/* Contoured front flap */}
          <RoundedBox args={[1.34, 0.56, 0.08]} radius={0.06} smoothness={4} position={[0, 0.12, 0.24]} castShadow>
            <meshStandardMaterial {...trimMat} />
          </RoundedBox>
          {/* Twin rolled leather handles */}
          <mesh position={[0, 0.4, 0.08]} castShadow>
            <torusGeometry args={[0.32, 0.048, 16, 40, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          <mesh position={[0, 0.4, -0.08]} castShadow>
            <torusGeometry args={[0.32, 0.048, 16, 40, Math.PI]} />
            <meshStandardMaterial {...trimMat} />
          </mesh>
          {/* Brass turn-lock clasp */}
          <RoundedBox args={[0.18, 0.22, 0.05]} radius={0.02} position={[0, -0.12, 0.29]} castShadow>
            <meshStandardMaterial {...brassMat} />
          </RoundedBox>
          {/* Brass base studs */}
          <mesh position={[-0.48, -0.66, 0.16]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.04, 12]} />
            <meshStandardMaterial {...brassMat} />
          </mesh>
          <mesh position={[0.48, -0.66, 0.16]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.04, 12]} />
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
