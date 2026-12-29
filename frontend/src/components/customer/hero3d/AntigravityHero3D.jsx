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
import { AnimatePresence, motion, useAnimationFrame, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, Move3d, Pause, Play, Sparkles } from 'lucide-react';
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
    imageUrl: '/images/hero/handbag.jpg',
    openImageUrl: '/images/hero/handbag-open.jpg',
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
    imageUrl: '/images/hero/wallet.jpg',
    openImageUrl: '/images/hero/wallet-open.jpg',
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
    imageUrl: '/images/hero/belt.jpg',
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
    imageUrl: '/images/hero/backpack.jpg',
    openImageUrl: '/images/hero/backpack-open.jpg',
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
    imageUrl: '/images/hero/laptop-bag.jpg',
    openImageUrl: '/images/hero/laptop-bag-open.jpg',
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
    imageUrl: '/images/hero/travel-bag.jpg',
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
    imageUrl: '/images/hero/footwear.jpg',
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
    imageUrl: '/images/hero/jacket.jpg',
  },
];

const cutoutCache = new Map();

function useTransparentCutout(src) {
  const [resolvedSrc, setResolvedSrc] = useState(() => cutoutCache.get(src) || '');

  useEffect(() => {
    if (!src || typeof document === 'undefined') {
      setResolvedSrc('');
      return undefined;
    }
    if (cutoutCache.has(src)) {
      setResolvedSrc(cutoutCache.get(src));
      return undefined;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 640;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Sample 4 corners to get studio ivory/beige background color
        const corners = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + (w - 1)) * 4];
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        for (const c of corners) {
          bgR += data[c];
          bgG += data[c + 1];
          bgB += data[c + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const visited = new Uint8Array(w * h);
        const queue = new Int32Array(w * h);
        let head = 0;
        let tail = 0;

        const isBgPixel = (idx) => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const dr = r - bgR;
          const dg = g - bgG;
          const db = b - bgB;
          const dist = Math.sqrt(dr * dr + dg * dg + db * db);
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          // Remove both uniform studio backdrop and neutral grey-beige floor shadows
          return dist < 64 || (luma > 168 && sat < 28 && dist < 105);
        };

        // Seed flood-fill from all 4 outer edges
        for (let x = 0; x < w; x += 1) {
          const top = x;
          const bot = (h - 1) * w + x;
          if (!visited[top] && isBgPixel(top)) {
            visited[top] = 1;
            queue[tail++] = top;
          }
          if (!visited[bot] && isBgPixel(bot)) {
            visited[bot] = 1;
            queue[tail++] = bot;
          }
        }
        for (let y = 1; y < h - 1; y += 1) {
          const left = y * w;
          const right = y * w + (w - 1);
          if (!visited[left] && isBgPixel(left)) {
            visited[left] = 1;
            queue[tail++] = left;
          }
          if (!visited[right] && isBgPixel(right)) {
            visited[right] = 1;
            queue[tail++] = right;
          }
        }

        while (head < tail) {
          const curr = queue[head++];
          data[curr * 4 + 3] = 0;

          const cx = curr % w;
          const cy = (curr - cx) / w;

          if (cx > 0) {
            const n = curr - 1;
            if (!visited[n] && isBgPixel(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cx < w - 1) {
            const n = curr + 1;
            if (!visited[n] && isBgPixel(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cy > 0) {
            const n = curr - w;
            if (!visited[n] && isBgPixel(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
          if (cy < h - 1) {
            const n = curr + w;
            if (!visited[n] && isBgPixel(n)) {
              visited[n] = 1;
              queue[tail++] = n;
            }
          }
        }

        // Clear trapped bright studio ivory inside top handle loops (top 28% of image)
        const topLimit = Math.floor(h * 0.28);
        for (let y = 1; y < topLimit; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const p = idx * 4;
            const r = data[p];
            const g = data[p + 1];
            const b = data[p + 2];
            const luma = 0.299 * r + 0.587 * g + 0.114 * b;
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);
            if (luma > 205 && sat < 24 && dist < 68) {
              visited[idx] = 1;
              data[p + 3] = 0;
            }
          }
        }

        // Soft 1px edge feathering on pixels adjacent to removed background
        for (let y = 1; y < h - 1; y += 1) {
          for (let x = 1; x < w - 1; x += 1) {
            const idx = y * w + x;
            if (visited[idx]) continue;
            const hasTransparentNeighbor =
              visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w];
            if (hasTransparentNeighbor) {
              const p = idx * 4;
              const dr = data[p] - bgR;
              const dg = data[p + 1] - bgG;
              const db = data[p + 2] - bgB;
              const dist = Math.sqrt(dr * dr + dg * dg + db * db);
              if (dist < 105) {
                data[p + 3] = Math.round(((dist - 42) / 63) * 255);
                if (data[p + 3] < 0) data[p + 3] = 0;
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, outUrl);
        if (!cancelled) setResolvedSrc(outUrl);
      } catch {
        if (!cancelled) setResolvedSrc(src);
      }
    };
    img.src = src;

    return () => {
      cancelled = true;
    };
  }, [src]);

  return resolvedSrc;
}

function OrbitingStudioImageNode({
  item,
  index,
  activeIndex,
  total,
  orbitSpeed,
  reducedMotion,
  isMobile,
  pointer,
  isInteriorOpen,
  onToggleInterior,
  onSelect,
}) {
  const nodeRef = useRef(null);
  const isCenter = index === activeIndex;
  const posRef = useRef({ x: 0, y: 0, scale: 0.3, opacity: 0.85 });
  const [hovered, setHovered] = useState(false);
  const cutoutSrc = useTransparentCutout(item.imageUrl);
  const openCutoutSrc = useTransparentCutout(item.openImageUrl || '');
  const hasOpenImage = Boolean(item.openImageUrl && openCutoutSrc);

  useAnimationFrame((timeMs, deltaMs) => {
    if (!nodeRef.current) return;
    const t = timeMs / 1000;
    const dt = Math.min(0.05, deltaMs / 1000);

    const spacing = isMobile ? 105 : 155;
    const centerClearance = isMobile ? 32 : 52;
    const wrapThreshold = (total * spacing) * 0.5;

    // Signed circular slot relative to activeIndex: 0 is center, negative is left, positive is right
    let slot = (index - activeIndex) % total;
    if (slot > total / 2) slot -= total;
    if (slot < -total / 2) slot += total;

    let targetX = 0;
    let targetY = -10;
    let targetScale = 1.12;
    let targetZIndex = 30;
    let targetOpacity = 1;

    if (!isCenter && total > 1) {
      targetX =
        slot * spacing +
        Math.sign(slot) * centerClearance +
        (reducedMotion ? 0 : pointer.x * 12);
      targetY =
        -4 +
        (reducedMotion ? 0 : Math.sin(slot * 0.9 + t * 1.25) * 8 - pointer.y * 6);

      const absSlot = Math.abs(slot);
      const edgeFade = absSlot >= total / 2 - 0.2 ? 0 : absSlot >= 3 ? 0.45 : 0.74;

      targetScale = hovered ? (isMobile ? 0.54 : 0.62) : isMobile ? 0.4 : 0.46;
      targetZIndex = 20 - Math.round(absSlot);
      targetOpacity = edgeFade;

      // Snap invisibly across the far wrap-around boundary
      if (Math.abs(targetX - posRef.current.x) > wrapThreshold) {
        posRef.current.x = targetX;
        posRef.current.opacity = 0;
      }
    } else if (!reducedMotion) {
      targetX = pointer.x * 10;
      targetY = -12 + Math.sin(t * 1.35) * 9 - pointer.y * 8;
    }

    const lerp = Math.min(1, dt * (reducedMotion ? 18 : 5.5));
    posRef.current.x += (targetX - posRef.current.x) * lerp;
    posRef.current.y += (targetY - posRef.current.y) * lerp;
    posRef.current.scale += (targetScale - posRef.current.scale) * lerp;
    posRef.current.opacity += (targetOpacity - posRef.current.opacity) * lerp;

    const el = nodeRef.current;
    el.style.transform = `translate3d(${posRef.current.x.toFixed(1)}px, ${posRef.current.y.toFixed(1)}px, 0) scale(${posRef.current.scale.toFixed(3)})`;
    el.style.zIndex = String(targetZIndex);
    el.style.opacity = posRef.current.opacity.toFixed(2);
  });

  return (
    <div
      ref={nodeRef}
      onClick={() => {
        if (isCenter) {
          onToggleInterior();
        } else {
          onSelect(index);
        }
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="button"
      tabIndex={0}
      aria-label={
        isCenter
          ? isInteriorOpen
            ? `Close ${item.categoryName} interior`
            : `Open ${item.categoryName} interior`
          : `Focus ${item.categoryName}`
      }
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (isCenter) onToggleInterior();
          else onSelect(index);
        }
      }}
      className="absolute left-1/2 top-1/2 -ml-32 -mt-32 flex h-64 w-64 cursor-pointer select-none flex-col items-center justify-center sm:-ml-36 sm:-mt-36 sm:h-72 sm:w-72 lg:-ml-40 lg:-mt-40 lg:h-80 lg:w-80"
    >
      {/* Strong sunlit spotlight aura & ring behind the zoomed active product */}
      {isCenter && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,252,245,0.96)_0%,rgba(218,176,138,0.52)_42%,transparent_72%)] blur-xl sm:h-96 sm:w-96"
          />
          <motion.div
            aria-hidden="true"
            animate={reducedMotion ? undefined : { scale: [0.96, 1.04, 0.96], opacity: [0.45, 0.8, 0.45] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-leather-400/50 shadow-[0_0_48px_rgba(197,155,130,0.45)] sm:h-72 sm:w-72"
          />
        </>
      )}

      <motion.div
        animate={
          isCenter && !reducedMotion
            ? {
                rotateY: [0, 360],
                rotateX: -pointer.y * 6,
              }
            : { rotateY: 0, rotateX: 0 }
        }
        transition={
          isCenter && !reducedMotion
            ? {
                rotateY: {
                  duration: Math.max(4.5, 9 / Math.max(0.25, orbitSpeed * 2.5)),
                  repeat: Infinity,
                  ease: 'linear',
                },
                rotateX: { type: 'spring', stiffness: 120, damping: 18 },
              }
            : { type: 'spring', stiffness: 120, damping: 18 }
        }
        style={{ transformPerspective: 1000, transformStyle: 'preserve-3d' }}
        className="relative flex h-full w-full items-center justify-center"
      >
        <AnimatePresence mode="wait">
          {isCenter && isInteriorOpen && hasOpenImage ? (
            <motion.img
              key="open-real-image"
              src={openCutoutSrc}
              alt={`${item.categoryName} open view`}
              draggable={false}
              initial={reducedMotion ? false : { opacity: 0, scale: 0.94, rotateX: -12 }}
              animate={{ opacity: 1, scale: 1.08, rotateX: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, rotateX: 10 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="h-[90%] w-[90%] object-contain drop-shadow-[0_24px_30px_rgba(61,40,31,0.22)]"
            />
          ) : cutoutSrc ? (
            <motion.img
              key="closed-exterior"
              src={cutoutSrc}
              alt={item.categoryName}
              draggable={false}
              initial={reducedMotion ? false : { opacity: 0 }}
              animate={
                isCenter && isInteriorOpen && !reducedMotion
                  ? { opacity: 1, scale: 1.07, rotateX: -5, rotateY: 5 }
                  : { opacity: 1, scale: 1, rotateX: 0, rotateY: 0 }
              }
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className={`h-[88%] w-[88%] object-contain transition-all duration-300 ${
                isCenter
                  ? 'brightness-[1.06] contrast-[1.04] drop-shadow-[0_30px_42px_rgba(45,28,18,0.36)]'
                  : 'drop-shadow-[0_14px_20px_rgba(61,40,31,0.14)]'
              }`}
            />
          ) : null}
        </AnimatePresence>
      </motion.div>

      {/* Soft ground shadow beneath the central floating product */}
      {isCenter && (
        <div
          aria-hidden="true"
          className="pointer-events-none -mt-2 h-4 w-44 rounded-full bg-espresso-900/15 blur-lg sm:w-56"
        />
      )}

      {/* Hover category pill for orbiting products */}
      {!isCenter && hovered && (
        <span className="pointer-events-none -mt-4 rounded-full border border-beige-300 bg-ivory-50/95 px-3 py-1 text-[11px] font-medium tracking-wider text-espresso-900 shadow-sm backdrop-blur-sm">
          {item.categoryName}
        </span>
      )}
    </div>
  );
}

function OrbitalStudioImageStage({
  items,
  activeIndex,
  rotationSpeed,
  reducedMotion,
  isMobile,
  pointer,
  isInteriorOpen,
  onToggleInterior,
  onSelect,
}) {
  const orbitSpeed = Math.max(0.08, Math.min(0.35, rotationSpeed * 0.45));

  return (
    <div className="relative flex h-[280px] w-full items-center justify-center overflow-visible sm:h-[340px] lg:h-full lg:max-h-[410px]">
      {/* Delicate horizontal zero-gravity track */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-px w-[92%] max-w-4xl -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-rose-300/45 to-transparent"
      />

      {items.map((item, idx) => (
        <OrbitingStudioImageNode
          key={item.categorySlug || idx}
          item={item}
          index={idx}
          activeIndex={activeIndex}
          total={items.length}
          orbitSpeed={orbitSpeed}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          pointer={pointer}
          isInteriorOpen={isInteriorOpen}
          onToggleInterior={onToggleInterior}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

function OrbitingProductNode3D({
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
      targetScale = hovered ? (isMobile ? 0.58 : 0.68) : isMobile ? 0.48 : 0.58;
    } else if (!reducedMotion) {
      targetY = 0.24 + Math.sin(t * 1.15) * 0.1;
    }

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

function ShowroomScene3D({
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
        <mesh
          position={[0, 0.14, -1.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[orbitRingScaleX, orbitRingScaleY, 1]}
        >
          <ringGeometry args={[0.992, 1.0, 96]} />
          <meshBasicMaterial color="#C59B88" transparent opacity={0.22} side={THREE.DoubleSide} />
        </mesh>

        {items.map((item, idx) => (
          <OrbitingProductNode3D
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
    const fallbackBySlug = new Map(FALLBACK_ITEMS.map((f) => [f.categorySlug, f]));
    const resolved = (sorted.length > 0 ? sorted : FALLBACK_ITEMS).map((item) => {
      const fb = fallbackBySlug.get(item.categorySlug);
      return {
        ...item,
        imageUrl: item.imageUrl || fb?.imageUrl || '',
        openImageUrl: item.openImageUrl || fb?.openImageUrl || '',
      };
    });
    return resolved;
  }, [hero3d]);

  const rotationSpeed = Number(hero3d?.rotationSpeed ?? 0.35);
  const transitionMs = Math.max(2500, Number(hero3d?.transitionDurationMs ?? 5000));

  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteriorOpen, setIsInteriorOpen] = useState(false);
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

  // Open product interior shortly after arriving at center, then close before orbiting out
  useEffect(() => {
    setIsInteriorOpen(false);
    if (prefersReduced || isPaused) return undefined;
    const openAt = Math.min(950, Math.round(transitionMs * 0.2));
    const closeAt = Math.max(openAt + 1200, transitionMs - 950);
    const openTimer = setTimeout(() => setIsInteriorOpen(true), openAt);
    const closeTimer = setTimeout(() => setIsInteriorOpen(false), closeAt);
    return () => {
      clearTimeout(openTimer);
      clearTimeout(closeTimer);
    };
  }, [activeIndex, prefersReduced, isPaused, transitionMs]);

  const safeIndex = activeIndex % items.length;
  const currentItem = items[safeIndex] || items[0];
  const hasAny3dModel = Boolean(currentItem?.modelUrl);
  const useStudioImageOrbital = !hasAny3dModel && Boolean(currentItem?.imageUrl);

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
      aria-label="Interactive Zero-Gravity Leather Showroom"
      className="relative flex min-h-[calc(100svh-104px)] flex-col justify-between overflow-hidden border-b border-beige-200 bg-ivory-100 lg:h-[calc(100svh-106px)] lg:min-h-[460px] lg:max-h-[760px]"
    >
      {/* Sunlit architectural showroom background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/hero/showroom-bg.jpg')" }}
      />
      {/* Subtle readability gradient for top bar and bottom editorial text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ivory-100/35 via-transparent to-ivory-100/85"
      />

      {/* Top Editorial Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-beige-300 bg-ivory-50/90 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-leather-600 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" />
          Zero-Gravity Leather Showroom
        </span>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[11px] font-medium text-espresso-700 sm:inline-flex">
            <Move3d className="h-3.5 w-3.5 text-leather-600" />
            {useStudioImageOrbital
              ? 'Move cursor for 3D depth • Click orbiting pieces'
              : 'Drag center piece to rotate 360° • Click orbiting pieces'}
          </span>
          <button
            type="button"
            onClick={() => setUserPaused((p) => !p)}
            aria-label={userPaused ? 'Resume auto-rotation' : 'Pause auto-rotation'}
            className="inline-flex items-center gap-1.5 rounded-full border border-beige-300 bg-ivory-50/90 px-3 py-1 text-[11px] font-medium text-espresso-800 transition-colors hover:border-leather-500 hover:bg-beige-100"
          >
            {userPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>
              {String(safeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
          </button>
        </div>
      </div>

      {/* Central Zero-Gravity Stage: True 3D Canvas when GLB/GLTF is active, or Real Studio Image Orbital Stage */}
      <div
        onPointerDown={() => {
          if (!useStudioImageOrbital) setDragging(true);
        }}
        className="relative z-0 mx-auto flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center touch-pan-y"
      >
        {webglSupported && !useStudioImageOrbital ? (
          <div className="h-[280px] w-full sm:h-[330px] lg:h-full lg:max-h-[380px]">
            <Canvas
              shadows
              dpr={[1, 2]}
              camera={{
                position: [0, 0.35, isMobile ? 10.2 : 8.2],
                fov: isMobile ? 42 : 38,
              }}
              gl={{ antialias: true, alpha: true }}
            >
              <ShowroomScene3D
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
          <OrbitalStudioImageStage
            items={items}
            activeIndex={safeIndex}
            rotationSpeed={rotationSpeed}
            reducedMotion={Boolean(prefersReduced)}
            isMobile={isMobile}
            pointer={pointer}
            isInteriorOpen={isInteriorOpen}
            onToggleInterior={() => setIsInteriorOpen((prev) => !prev)}
            onSelect={(idx) => setActiveIndex(idx)}
          />
        )}
      </div>

      {/* Bottom Typography & Interactive Category Rail */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-5 sm:px-8">
        <div className="grid items-end gap-4 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentItem?.categorySlug || safeIndex}
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReduced ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-leather-600">
                  {currentItem?.categoryName}
                </p>
                <h1 className="mt-1 font-serif text-2xl font-semibold leading-tight text-espresso-900 sm:text-4xl">
                  {currentItem?.headline}
                </h1>
                <p className="mt-1.5 max-w-lg text-xs text-espresso-700 sm:text-sm">
                  {currentItem?.tagline}
                </p>
                <div className="mt-3.5 flex flex-wrap items-center gap-3">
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
            <div className="flex items-center gap-2 lg:justify-end">
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
                aria-label="Previous category"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-beige-300 bg-ivory-50/90 text-espresso-800 transition-colors hover:border-leather-500 hover:bg-beige-100"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentItem?.categorySlug || safeIndex}
                  initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className="relative overflow-hidden rounded-full border border-espresso-900 bg-espresso-900 px-4 py-1.5 text-xs font-medium text-ivory-50 shadow-sm"
                >
                  <span>{currentItem?.categoryName}</span>
                  {!prefersReduced && !isPaused && (
                    <motion.span
                      key={`progress-${safeIndex}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: transitionMs / 1000, ease: 'linear' }}
                      style={{ transformOrigin: 'left' }}
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-leather-400"
                    />
                  )}
                </motion.div>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
                aria-label="Next category"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-beige-300 bg-ivory-50/90 text-espresso-800 transition-colors hover:border-leather-500 hover:bg-beige-100"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
