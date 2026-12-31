import { useStoreCopy } from '../../../features/customer/useStoreCopy.js';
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
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Leaf,
  Move3d,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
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

    const spacing = isMobile ? 105 : 162;
    const centerClearance = isMobile ? 28 : 54;
    const wrapThreshold = total * spacing * 0.5;

    // Signed circular slot relative to activeIndex: 0 is center, negative is left, positive is right
    let slot = (index - activeIndex) % total;
    if (slot > total / 2) slot -= total;
    if (slot < -total / 2) slot += total;

    let targetX = 0;
    let targetY = -8;
    let targetScale = 1.12;
    let targetZIndex = 30;
    let targetOpacity = 1;

    if (!isCenter && total > 1) {
      targetX =
        slot * spacing + Math.sign(slot) * centerClearance + (reducedMotion ? 0 : pointer.x * 12);
      targetY = -4 + (reducedMotion ? 0 : Math.sin(slot * 0.9 + t * 1.25) * 8 - pointer.y * 6);

      const absSlot = Math.abs(slot);
      const edgeFade = absSlot >= 2.6 ? 0 : absSlot >= 2 ? 0.88 : 0.96;

      targetScale = hovered ? (isMobile ? 0.62 : 0.72) : isMobile ? 0.52 : 0.62;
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
      {/* ★ Featured badge + glowing champagne square frame around the zoomed active product */}
      {isCenter && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,252,245,0.94)_0%,rgba(232,190,136,0.45)_45%,transparent_72%)] blur-xl sm:h-96 sm:w-96"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-[1.5px] border-[#F8E2B4]/90 shadow-[0_0_26px_rgba(245,204,132,0.55),inset_0_0_18px_rgba(255,244,220,0.35)] sm:h-56 sm:w-56 lg:h-64 lg:w-64"
          />
          <span className="pointer-events-none absolute top-1 left-1/2 z-30 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#7A4928] px-3.5 py-1 text-[11px] font-semibold tracking-wide text-ivory-50 shadow-md sm:top-2">
            <Star className="h-3 w-3 fill-ivory-50 text-ivory-50" />
            Featured
          </span>
        </>
      )}

      <motion.div
        animate={
          isCenter && !reducedMotion
            ? {
              rotateY: [-16, 16, -16],
              rotateX: [-3 - pointer.y * 5, 3 - pointer.y * 5, -3 - pointer.y * 5],
              rotateZ: [-1.5, 1.5, -1.5],
            }
            : { rotateY: 0, rotateX: 0, rotateZ: 0 }
        }
        transition={
          isCenter && !reducedMotion
            ? {
              rotateY: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
              rotateX: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
              rotateZ: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
            }
            : { type: 'spring', stiffness: 120, damping: 18 }
        }
        style={{ transformPerspective: 1000 }}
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
              className={`h-[90%] w-[90%] object-contain transition-all duration-300 ${isCenter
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
  onPrev,
  onNext,
}) {
  const orbitSpeed = Math.max(0.08, Math.min(0.35, rotationSpeed * 0.45));

  return (
    <div className="relative flex h-[250px] w-full items-center justify-center overflow-visible sm:h-[300px] lg:h-full lg:max-h-[360px]">
      {/* Luminous curved champagne arc beneath the product row */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 110"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-4 left-1/2 h-20 w-[94%] max-w-6xl -translate-x-1/2 sm:bottom-6 sm:h-24"
      >
        <defs>
          <linearGradient id="heroArcGlow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(255,244,220,0)" />
            <stop offset="18%" stopColor="rgba(255,235,198,0.55)" />
            <stop offset="50%" stopColor="rgba(255,248,232,0.95)" />
            <stop offset="82%" stopColor="rgba(255,235,198,0.55)" />
            <stop offset="100%" stopColor="rgba(255,244,220,0)" />
          </linearGradient>
          <filter id="heroArcBlur" x="-10%" y="-40%" width="120%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path
          d="M 40 30 Q 600 105 1160 30"
          fill="none"
          stroke="url(#heroArcGlow)"
          strokeWidth="2.5"
          filter="url(#heroArcBlur)"
        />
      </svg>

      {/* Left & Right Stage Navigation Arrows */}
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous category"
        className="absolute left-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-beige-200 bg-ivory-50/90 text-espresso-800 shadow-md backdrop-blur-sm transition-all hover:scale-105 hover:bg-ivory-50 sm:left-4 sm:h-10 sm:w-10"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next category"
        className="absolute right-2 top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-beige-200 bg-ivory-50/90 text-espresso-800 shadow-md backdrop-blur-sm transition-all hover:scale-105 hover:bg-ivory-50 sm:right-4 sm:h-10 sm:w-10"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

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
  const copy = useStoreCopy('AntigravityHero3D');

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
      className="relative flex min-h-[calc(100svh-114px)] flex-col justify-between overflow-hidden border-b border-beige-200 bg-ivory-100 lg:h-[calc(100svh-114px)] lg:min-h-[460px] lg:max-h-[740px]"
    >
      {/* Sunlit architectural showroom background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url("${copy.imageImagesHeroShowroomBgJpg}")` }}
      />
      {/* Subtle readability gradient for top bar and bottom editorial text */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ivory-100/35 via-transparent to-ivory-100/85"
      />

      {/* Top Editorial Bar */}
      <div className="relative z-10 flex w-full flex-wrap items-center justify-between gap-3 px-4 pt-3 sm:px-6 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-beige-300 bg-ivory-50/90 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.18em] text-leather-600 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5" />
          {copy.zeroGravityLeatherShowroom}
        </span>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-[11px] font-medium text-espresso-700 sm:inline-flex">
            <Move3d className="h-3.5 w-3.5 text-leather-600" />
            {useStudioImageOrbital ? copy.depthHint : copy.rotateHint}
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
        className="relative z-0 flex min-h-0 w-full flex-1 items-center justify-center touch-pan-y"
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
            onPrev={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
            onNext={() => setActiveIndex((prev) => (prev + 1) % items.length)}
          />
        )}
      </div>

      {/* Bottom Typography & Interactive Category Rail */}
      <div className="relative z-10 w-full px-4 pb-4 sm:px-6 lg:px-8">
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
                <div className="mt-3.5 flex flex-nowrap items-center gap-2 sm:gap-3">
                  <Link to={currentItem?.ctaLink || '/shop'} className="min-w-0">
                    <Button
                      variant="editorial"
                      size="lg"
                      className="whitespace-nowrap !px-3.5 !py-2.5 !text-[11px] sm:!px-6 sm:!py-3 sm:!text-sm"
                    >
                      {currentItem?.ctaLabel || 'Shop Collection'}
                      <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    </Button>
                  </Link>
                  <Link to="/shop" className="shrink-0">
                    <Button
                      variant="secondary"
                      size="lg"
                      className="whitespace-nowrap !px-3.5 !py-2.5 !text-[11px] sm:!px-6 sm:!py-3 sm:!text-sm"
                    >
                      {copy.exploreAll}
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6">
            <div className="grid grid-cols-4 divide-x divide-beige-300/70">
              <div className="flex flex-col items-center px-1 py-1 text-center sm:px-3">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-4 w-4 text-espresso-800 sm:h-5 sm:w-5"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M7 4c1.5 1.5 8.5 1.5 10 0l2 3-2 4 2 6-3 3c-2-1.5-6-1.5-8 0l-3-3 2-6-2-4 2-3z"
                  />
                </svg>
                <span className="mt-1 text-[9px] font-medium leading-tight text-espresso-800 sm:mt-1.5 sm:text-[11px]">
                  {copy.genuine}
                  <br />
                  {copy.leather}
                </span>
              </div>
              <div className="flex flex-col items-center px-1 py-1 text-center sm:px-3">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-4 w-4 text-espresso-800 sm:h-5 sm:w-5"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M18 4l-9 9m9-9l-2 5m2-5l-5 2M5 19c2-2 4-1 5-3s0-3 2-5"
                  />
                </svg>
                <span className="mt-1 text-[9px] font-medium leading-tight text-espresso-800 sm:mt-1.5 sm:text-[11px]">
                  {copy.hand}
                  <br />
                  {copy.stitched}
                </span>
              </div>
              <div className="flex flex-col items-center px-1 py-1 text-center sm:px-3">
                <ShieldCheck className="h-4 w-4 stroke-[1.5] text-espresso-800 sm:h-5 sm:w-5" />
                <span className="mt-1 text-[9px] font-medium leading-tight text-espresso-800 sm:mt-1.5 sm:text-[11px]">
                  {copy.durable}
                  <br />
                  {copy.longLasting}
                </span>
              </div>
              <div className="flex flex-col items-center px-1 py-1 text-center sm:px-3">
                <Leaf className="h-4 w-4 stroke-[1.5] text-espresso-800 sm:h-5 sm:w-5" />
                <span className="mt-1 text-[9px] font-medium leading-tight text-espresso-800 sm:mt-1.5 sm:text-[11px]">
                  {copy.ecoFriendly}
                  <br />
                  {copy.tanning}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Center Pagination Dots */}
        <div className="mt-3 flex items-center justify-center gap-2">
          {items.map((dotItem, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={dotItem.categorySlug || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Focus ${dotItem.categoryName}`}
                className={`h-2 rounded-full transition-all ${active
                    ? 'w-5 bg-[#7A4928]'
                    : 'w-2 border border-leather-500/60 bg-transparent hover:bg-leather-400/50'
                  }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
