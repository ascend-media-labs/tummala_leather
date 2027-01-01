import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Heart } from 'lucide-react';

const BURST_ANGLES = [0, 60, 120, 180, 240, 300];

export default function WishlistHeartButton({
  isWishlisted = false,
  onClick,
  variant = 'card',
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const prevWishlisted = useRef(isWishlisted);
  const [burstKey, setBurstKey] = useState(0);

  useEffect(() => {
    if (!prevWishlisted.current && isWishlisted) {
      setBurstKey((k) => k + 1);
    }
    prevWishlisted.current = isWishlisted;
  }, [isWishlisted]);

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isWishlisted) {
      setBurstKey((k) => k + 1);
    }
    onClick?.(e);
  };

  const isCard = variant === 'card';
  const baseButtonClasses = isCard
    ? `relative flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-colors duration-300 ${
        isWishlisted
          ? 'bg-[#2C1810] text-[#F4D8C6] ring-1 ring-[#D4A373]/60'
          : 'bg-espresso-900/90 text-ivory-50 hover:bg-espresso-900'
      }`
    : `relative flex items-center justify-center rounded-full border p-2.5 transition-colors duration-300 ${
        isWishlisted
          ? 'border-[#C95B48]/45 bg-[#FDF4F1] text-[#B84A39] shadow-sm'
          : 'border-beige-200 bg-white text-espresso-800 hover:bg-beige-100'
      }`;

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
      aria-pressed={isWishlisted}
      whileTap={prefersReduced ? undefined : { scale: 0.86 }}
      whileHover={prefersReduced ? undefined : { scale: 1.07 }}
      className={`${baseButtonClasses} ${className}`}
    >
      {/* Expanding halo ring + radial golden/rose sparkles on wishlist add */}
      {!prefersReduced && burstKey > 0 && (
        <AnimatePresence>
          <motion.span
            key={`ring-${burstKey}`}
            aria-hidden="true"
            initial={{ scale: 0.55, opacity: 0.85 }}
            animate={{ scale: 2.05, opacity: 0 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0 rounded-full border border-[#D4A373]"
          />
          {BURST_ANGLES.map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const tx = Math.cos(rad) * 18;
            const ty = Math.sin(rad) * 18;
            return (
              <motion.span
                key={`spark-${burstKey}-${deg}`}
                aria-hidden="true"
                initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
                animate={{ x: tx, y: ty, scale: [0.3, 1.15, 0], opacity: [1, 0.95, 0] }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="pointer-events-none absolute h-1.5 w-1.5 rounded-full bg-[#D4A373]"
              />
            );
          })}
        </AnimatePresence>
      )}

      {/* Spring-animated heart icon */}
      <motion.span
        key={isWishlisted ? `filled-${burstKey}` : 'empty'}
        initial={prefersReduced ? false : { scale: isWishlisted ? 0.7 : 1 }}
        animate={
          prefersReduced
            ? undefined
            : isWishlisted
              ? { scale: [0.7, 1.38, 0.92, 1.06, 1] }
              : { scale: 1 }
        }
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex items-center justify-center"
      >
        <Heart
          className={`${isCard ? 'h-4 w-4' : 'h-5 w-5'} transition-colors duration-300 ${
            isWishlisted
              ? isCard
                ? 'fill-[#E06D53] text-[#E06D53]'
                : 'fill-[#B84A39] text-[#B84A39]'
              : ''
          }`}
        />
      </motion.span>
    </motion.button>
  );
}
