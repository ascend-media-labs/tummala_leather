import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Float,
  Html,
  Lightformer,
  PresentationControls,
} from '@react-three/drei';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Move3d, Pause, Play, Sparkles } from 'lucide-react';
import * as THREE from 'three';
import { Button } from '../../common/index.js';
import LeatherProductMesh from './LeatherModels3D.jsx';

const FALLBACK_ITEMS = [
  {
    categorySlug: 'leather-bags',
    categoryName: 'Leather Handbags',
    headline: 'Sculpted in Full-Grain Grace',
    tagline: 'Structured pastel & cognac totes hand-finished with solid brass.',
    ctaLabel: 'Shop Handbags',
    ctaLink: '/shop?category=leather-bags',
    shapePreset: 'handbag',
    leatherColor: '#A8795C',
  },
  {
    categorySlug: 'wallets-cardholders',
    categoryName: 'Leather Wallets',
    headline: 'Slim Precision, Built to Patina',
    tagline: 'Hand-stitched bifolds and cardholders in vegetable-tanned hides.',
    ctaLabel: 'Shop Wallets',
    ctaLink: '/shop?category=wallets-cardholders',
    shapePreset: 'wallet',
    leatherColor: '#654536',
  },
  {
    categorySlug: 'leather-belts',
    categoryName: 'Leather Belts',
    headline: 'Timeless Waistline Craft',
    tagline: 'Single-piece saddle leather straps with brushed antique buckles.',
    ctaLabel: 'Shop Belts',
    ctaLink: '/shop?category=leather-belts',
    shapePreset: 'belt',
    leatherColor: '#8C5F44',
  },
  {
    categorySlug: 'leather-backpacks',
    categoryName: 'Leather Backpacks',
    headline: 'Effortless Zero-Gravity Carry',
    tagline: 'Supple full-grain rucksacks engineered for city & studio days.',
    ctaLabel: 'Shop Backpacks',
    ctaLink: '/shop?q=backpack',
    shapePreset: 'backpack',
    leatherColor: '#C59B82',
  },
  {
    categorySlug: 'laptop-bags',
    categoryName: 'Laptop Bags',
    headline: 'Tailored Workday Architecture',
    tagline: 'Padded leather briefcases and sleeves for modern professionals.',
    ctaLabel: 'Shop Laptop Bags',
    ctaLink: '/shop?q=laptop',
    shapePreset: 'laptop_bag',
    leatherColor: '#56392C',
  },
  {
    categorySlug: 'travel-bags',
    categoryName: 'Travel Bags',
    headline: 'Weekenders Made for Journeys',
    tagline: 'Spacious cabin duffels with reinforced handles and brass zips.',
    ctaLabel: 'Shop Travel Bags',
    ctaLink: '/shop?q=travel',
    shapePreset: 'travel_bag',
    leatherColor: '#9C6D50',
  },
  {
    categorySlug: 'leather-footwear',
    categoryName: 'Leather Footwear',
    headline: 'Hand-Lasted Everyday Comfort',
    tagline: 'Breathable leather loafers and mules crafted for Pan-India wear.',
    ctaLabel: 'Shop Footwear',
    ctaLink: '/shop?q=footwear',
    shapePreset: 'footwear',
    leatherColor: '#D6B5A5',
  },
  {
    categorySlug: 'leather-jackets',
    categoryName: 'Leather Jackets',
    headline: 'Heritage Silhouettes, Soft Drape',
    tagline: 'Supple lambskin and full-grain outerwear with bespoke tailoring.',
    ctaLabel: 'Shop Jackets',
    ctaLink: '/shop?q=jacket',
    shapePreset: 'jacket',
    leatherColor: '#3E2A22',
  },
];

function OrbitingProductNode({
  item,
  index,
  activeIndex,
  total,
  rotationSpeed,
  reducedMotion,
  isMobile,
  onSelect,
}) {
  const groupRef = useRef();
  const [hovered, setHovered] = useState(false);
  const isCenter = index === activeIndex;

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    const orbitRadiusX = isMobile ? 2.35 : 3.65;
    const orbitRadiusZ = isMobile ? 1.45 : 2.05;

    let targetX = 0;
    let targetY = 0.24;
    let targetZ = 0.75;
    let targetScale = isMobile ? 1.12 : 1.38;

    if (!isCenter && total > 1) {
      const orbitIdx = index < activeIndex ? index : index - 1;
      const orbitCount = total - 1;
      const baseAngle = (orbitIdx / orbitCount) * Math.PI * 2;
      const orbitSpeed = reducedMotion ? 0 : 0.13;
      const angle = baseAngle + t * orbitSpeed;
      targetX = Math.cos(angle) * orbitRadiusX;
      targetZ = Math.sin(angle) * orbitRadiusZ - 1.35;
      targetY = 0.16 + Math.sin(angle * 2 + t * 0.85) * 0.44;
      targetScale = hovered ? (isMobile ? 0.5 : 0.56) : isMobile ? 0.4 : 0.46;
    } else if (!reducedMotion) {
      targetY = 0.24 + Math.sin(t * 1.15) * 0.1;
    }

    // Smooth damped interpolation with subtle vertical arc when crossing center
    const dist = Math.hypot(
      targetX - groupRef.current.position.x,
      targetZ - groupRef.current.position.z
    );
    const arcLift = Math.min(0.45, dist * 0.12);
    const lerpFactor = Math.min(1, delta * (reducedMotion ? 10 : 3.2));

    groupRef.current.position.x = THREE.MathUtils.lerp(
      groupRef.current.position.x,
      targetX,
      lerpFactor
    );
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY + arcLift,
      lerpFactor
    );
    groupRef.current.position.z = THREE.MathUtils.lerp(
      groupRef.current.position.z,
      targetZ,
      lerpFactor
    );

    const s = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, lerpFactor);
    groupRef.current.scale.setScalar(s);

    if (!reducedMotion) {
      groupRef.current.rotation.y += delta * (isCenter ? rotationSpeed : rotationSpeed * 0.55);
    }
  });

  if (isCenter) {
    return (
      <PresentationControls
        global={false}
        cursor
        snap={false}
        speed={1.6}
        zoom={1}
        polar={[-Math.PI / 3.5, Math.PI / 3.5]}
        azimuth={[-Infinity, Infinity]}
      >
        <group ref={groupRef}>
          <Float
            speed={reducedMotion ? 0 : 1.35}
            rotationIntensity={reducedMotion ? 0 : 0.08}
            floatIntensity={reducedMotion ? 0 : 0.2}
          >
            <LeatherProductMesh item={item} />
          </Float>
        </group>
      </PresentationControls>
    );
  }

  return (
    <group
      ref={groupRef}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (typeof document !== 'undefined') document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
      }}
    >
      <LeatherProductMesh item={item} />
      {hovered && (
        <Html position={[0, 1.05, 0]} center distanceFactor={8} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-beige-300 bg-ivory-50/95 px-2.5 py-1 text-[10px] font-medium tracking-wider text-espresso-900 shadow-sm backdrop-blur-sm">
            {item.categoryName}
          </div>
        </Html>
      )}
    </group>
  );
}

function ShowroomScene({
  items,
  activeIndex,
  rotationSpeed,
  reducedMotion,
  isMobile,
  onSelect,
  pointer,
}) {
  const parallaxRef = useRef();

  useFrame((_, delta) => {
    if (!parallaxRef.current || reducedMotion) return;
    parallaxRef.current.rotation.y = THREE.MathUtils.lerp(
      parallaxRef.current.rotation.y,
      pointer.x * 0.14,
      delta * 2.8
    );
    parallaxRef.current.rotation.x = THREE.MathUtils.lerp(
      parallaxRef.current.rotation.x,
      -pointer.y * 0.08,
      delta * 2.8
    );
  });

  const orbitRingScaleX = isMobile ? 2.35 : 3.65;
  const orbitRingScaleY = isMobile ? 1.45 : 2.05;

  return (
    <>
      <ambientLight intensity={0.7} color="#FAF7F2" />
      <directionalLight
        position={[4.5, 7.5, 5.5]}
        intensity={1.5}
        color="#FFF8EE"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-5, 3, -4]} intensity={0.6} color="#E8D5C4" />
      <pointLight position={[0, -2, 3.2]} intensity={0.45} color="#D6B5A5" />

      {/* Self-contained procedural studio reflections for realistic leather sheen & brass */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#FFF8EE"
          scale={[8, 4, 1]}
          position={[0, 5, 4]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.3}
          color="#F5EBE3"
          scale={[6, 6, 1]}
          position={[-5, 2, -2]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.1}
          color="#D6B5A5"
          scale={4}
          position={[5, 1, -3]}
          target={[0, 0, 0]}
        />
      </Environment>

      <group ref={parallaxRef}>
        {/* Minimal champagne orbital guide ring */}
        <mesh
          position={[0, 0.14, -1.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[orbitRingScaleX, orbitRingScaleY, 1]}
        >
          <ringGeometry args={[0.992, 1.0, 96]} />
          <meshBasicMaterial color="#C59B88" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>

        {items.map((item, idx) => (
          <OrbitingProductNode
            key={item.categorySlug || idx}
            item={item}
            index={idx}
            activeIndex={activeIndex}
            total={items.length}
            rotationSpeed={rotationSpeed}
            reducedMotion={reducedMotion}
            isMobile={isMobile}
            onSelect={onSelect}
          />
        ))}
      </group>

      <ContactShadows
        position={[0, -1.78, 0]}
        opacity={0.28}
        scale={isMobile ? 8 : 12}
        blur={2.8}
        far={4.5}
        color="#654536"
      />
    </>
  );
}

export default function AntigravityHero3D({ hero3d }) {
  const prefersReduced = useReducedMotion();
  const items = useMemo(() => {
    const raw = hero3d?.items?.filter((i) => i.isActive !== false) || [];
    const sorted = [...raw].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    return sorted.length > 0 ? sorted : FALLBACK_ITEMS;
  }, [hero3d]);

  const rotationSpeed = Number(hero3d?.rotationSpeed ?? 0.35);
  const transitionMs = Math.max(2500, Number(hero3d?.transitionDurationMs ?? 5000));

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [webglSupported, setWebglSupported] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  const isPaused = dragging || userPaused;

  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const updateSize = () => setIsMobile(window.innerWidth < 640);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (!dragging || typeof window === 'undefined') return undefined;
    const stopDragging = () => setDragging(false);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);
    return () => {
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, [dragging]);

  useEffect(() => {
    if (prefersReduced || isPaused || items.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, transitionMs);
    return () => clearInterval(timer);
  }, [prefersReduced, isPaused, items.length, transitionMs]);

  const safeIndex = activeIndex % items.length;
  const currentItem = items[safeIndex] || items[0];
  const isFlatPngFallback = Boolean(!currentItem?.modelUrl && currentItem?.imageUrl);

  const handleMouseMove = (e) => {
    if (prefersReduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    setPointer({ x, y });
  };

  return (
    <section
      onMouseMove={handleMouseMove}
      aria-label="Interactive 3D Zero-Gravity Leather Showroom"
      className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden border-b border-beige-200 bg-gradient-to-b from-ivory-100 via-beige-100/60 to-ivory-100"
    >
      {/* Subtle radial showroom glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(214,181,165,0.28),transparent_62%)]"
      />

      {/* Top Editorial Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-beige-300 bg-ivory-50/90 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-leather-600 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" />
          Zero-Gravity Leather Showroom
        </span>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[11px] font-medium text-espresso-700 sm:inline-flex">
            <Move3d className="h-3.5 w-3.5 text-leather-600" />
            {isFlatPngFallback
              ? 'Studio product showcase • Select categories below'
              : 'Drag center piece to rotate 360° • Click orbiting pieces'}
          </span>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? 'Resume auto-rotation' : 'Pause auto-rotation'}
            className="inline-flex items-center gap-1.5 rounded-full border border-beige-300 bg-ivory-50/90 px-3 py-1 text-[11px] font-medium text-espresso-800 transition-colors hover:border-leather-500 hover:bg-beige-100"
          >
            {userPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
          </button>
        </div>
      </div>

      {/* Central 3D Showroom Canvas or Honest Floating PNG Fallback */}
      <div
        onPointerDown={() => setDragging(true)}
        className="relative z-0 mx-auto flex w-full max-w-7xl flex-1 items-center justify-center touch-pan-y"
      >
        {webglSupported && !isFlatPngFallback ? (
          <div className="h-[420px] w-full sm:h-[520px] lg:h-[590px]">
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{
                position: [0, 0.35, isMobile ? 10.2 : 8.2],
                fov: isMobile ? 42 : 38,
              }}
              gl={{ antialias: true, alpha: true }}
            >
              <ShowroomScene
                items={items}
                activeIndex={safeIndex}
                rotationSpeed={rotationSpeed}
                reducedMotion={Boolean(prefersReduced)}
                isMobile={isMobile}
                onSelect={(idx) => setActiveIndex(idx)}
                pointer={pointer}
              />
            </Canvas>
          </div>
        ) : (
          <div className="my-8 flex flex-col items-center justify-center px-4 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentItem?.categorySlug || safeIndex}
                initial={prefersReduced ? false : { opacity: 0, scale: 0.94, y: 14 }}
                animate={
                  prefersReduced
                    ? { opacity: 1, scale: 1 }
                    : {
                        opacity: 1,
                        scale: 1,
                        y: [0, -10, 0],
                        rotateY: pointer.x * 8,
                        rotateX: -pointer.y * 5,
                      }
                }
                exit={prefersReduced ? undefined : { opacity: 0, scale: 0.94, y: -10 }}
                transition={{
                  y: { duration: 4.2, repeat: Infinity, ease: 'easeInOut' },
                  opacity: { duration: 0.35 },
                  scale: { duration: 0.35 },
                }}
                style={{ transformPerspective: 900 }}
                className="relative rounded-3xl border border-beige-200/90 bg-ivory-50/90 p-6 shadow-soft backdrop-blur-sm sm:p-8"
              >
                {currentItem?.imageUrl ? (
                  <img
                    src={currentItem.imageUrl}
                    alt={currentItem.categoryName}
                    className="h-60 w-60 object-contain drop-shadow-md sm:h-76 sm:w-76"
                  />
                ) : (
                  <div className="flex h-60 w-60 flex-col items-center justify-center rounded-2xl bg-beige-100/70 p-6 sm:h-72 sm:w-72">
                    <p className="font-serif text-2xl text-espresso-900">{currentItem?.categoryName}</p>
                    <p className="mt-2 text-xs text-espresso-700">{currentItem?.tagline}</p>
                  </div>
                )}
                <p className="mt-3 text-[10px] font-medium uppercase tracking-[0.2em] text-espresso-600">
                  Studio Product Photograph
                </p>
              </motion.div>
            </AnimatePresence>
            <div
              aria-hidden="true"
              className="mt-4 h-3 w-48 rounded-full bg-espresso-900/10 blur-md"
            />
          </div>
        )}
      </div>

      {/* Bottom Typography & Interactive Category Rail */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-8 sm:px-8">
        <div className="grid items-end gap-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentItem?.categorySlug || safeIndex}
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-leather-600">
                  {currentItem?.categoryName}
                </p>
                <h1 className="mt-1.5 font-serif text-3xl font-semibold leading-tight text-espresso-900 sm:text-5xl">
                  {currentItem?.headline}
                </h1>
                <p className="mt-2 max-w-lg text-sm text-espresso-700 sm:text-base">
                  {currentItem?.tagline}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link to={currentItem?.ctaLink || '/shop'}>
                    <Button variant="editorial" size="lg">
                      {currentItem?.ctaLabel || 'Shop Collection'}
                      <ArrowUpRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/shop">
                    <Button variant="secondary" size="lg">
                      Explore All
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6">
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {items.map((item, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={item.categorySlug || idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative overflow-hidden rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      isActive
                        ? 'border-espresso-900 bg-espresso-900 text-ivory-50 shadow-sm'
                        : 'border-beige-300 bg-ivory-50/85 text-espresso-800 hover:border-leather-500'
                    }`}
                  >
                    {item.categoryName}
                    {isActive && !prefersReduced && !isPaused && (
                      <motion.span
                        key={`progress-${safeIndex}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: transitionMs / 1000, ease: 'linear' }}
                        style={{ transformOrigin: 'left' }}
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-leather-400"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
