import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check } from 'lucide-react';
import LeatherIcon from './LeatherIcon.jsx';

export default function AddToCartButton({
  onAdd,
  disabled = false,
  isAdding = false,
  inStock = true,
  variant = 'card',
  addLabel = 'Add to Cart',
  addingLabel = 'Adding...',
  outOfStockLabel = 'Out of Stock',
  addedLabel = 'Added to Bag',
  className = '',
}) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState('idle'); // 'idle' | 'dropping' | 'added'
  const timersRef = useRef([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach(clearTimeout);
    };
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || isAdding || phase !== 'idle') return;

    const ok = await onAdd?.(e);
    if (ok) {
      clearTimers();
      if (prefersReduced) {
        setPhase('added');
        timersRef.current.push(setTimeout(() => setPhase('idle'), 1200));
        return;
      }
      setPhase('dropping');
      timersRef.current.push(
        setTimeout(() => setPhase('added'), 750),
        setTimeout(() => setPhase('idle'), 1850)
      );
    }
  };

  const isCard = variant === 'card';
  const baseClasses = isCard
    ? 'group/btn relative mt-2 inline-flex h-[36px] w-full items-center justify-center gap-2 overflow-hidden border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] no-underline transition-all duration-300 hover:no-underline disabled:cursor-not-allowed disabled:border-beige-300 disabled:bg-beige-100 disabled:text-espresso-700'
    : 'group/btn relative inline-flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-sm font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60';

  const stateClasses =
    phase === 'added'
      ? 'border-[#2E4A36] bg-[#243B2B] text-[#F5EFE6] ring-1 ring-[#D4A373]/70 shadow-sm'
      : phase === 'dropping'
        ? 'border-[#6B3312] bg-gradient-to-r from-[#4F240B] via-[#7A3F1C] to-[#4F240B] text-[#FBF5EE] ring-1 ring-[#D4A373]/60'
        : isCard
          ? 'border-[#4F240B] bg-gradient-to-r from-[#3A1D0E] via-[#4F240B] to-[#3A1D0E] text-[#FBF5EE] hover:border-[#6B3312] hover:from-[#7A3F1C] hover:via-[#9A5226] hover:to-[#6B3312]'
          : 'border-[#4F240B] bg-gradient-to-r from-[#3A1D0E] via-[#4F240B] to-[#3A1D0E] text-[#FBF5EE] hover:from-[#7A3F1C] hover:via-[#9A5226] hover:to-[#6B3312]';

  const iconSize = isCard ? 'h-[18px] w-[18px]' : 'h-5 w-5';
  const dropIconSize = isCard ? 'h-6 w-6' : 'h-7 w-7';
  const checkSize = isCard ? 'h-4 w-4' : 'h-4 w-4';
  const label = !inStock
    ? outOfStockLabel
    : isAdding
      ? addingLabel
      : phase === 'added'
        ? addedLabel
        : addLabel;

  return (
    <motion.button
      type="button"
      disabled={disabled || isAdding || !inStock}
      onClick={handleClick}
      whileTap={prefersReduced || disabled || !inStock ? undefined : { scale: 0.96 }}
      className={`${baseClasses} ${stateClasses} ${className}`}
    >
      {/* Satin golden shimmer sweep on catch & added */}
      {!prefersReduced && phase !== 'idle' && (
        <motion.span
          key={`shimmer-${phase}`}
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0.75 }}
          animate={{ x: '140%', opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#D4A373]/40 to-transparent"
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {phase === 'dropping' ? (
          <motion.span
            key="dropping"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            className="relative z-10 flex w-full items-center justify-center"
          >
            {/* Mini leather parcel dropping into the centered trolley */}
            <motion.span
              aria-hidden="true"
              initial={{ y: -24, x: 1, scale: 1, opacity: 1, rotate: -8 }}
              animate={{
                y: [-24, -5, 3],
                scale: [1, 0.9, 0.4],
                opacity: [1, 1, 0],
                rotate: [-8, 4, 0],
              }}
              transition={{ duration: 0.45, delay: 0.18, ease: 'easeIn' }}
              className="pointer-events-none absolute z-20 h-3 w-3 rounded-[2px] border border-[#4F240B] bg-gradient-to-br from-[#F5D38A] to-[#C87D4B] shadow-xs"
            />

            {/* Stitched leather trolley gliding to center and bouncing on catch */}
            <motion.span
              initial={{ x: -36, rotate: -6, scale: 0.95 }}
              animate={{
                x: [-36, 0, 0],
                rotate: [-6, 4, 0],
                scale: [0.95, 1, 1.25, 0.95, 1.05],
              }}
              transition={{
                x: { duration: 0.28, ease: 'easeOut' },
                rotate: { duration: 0.32, ease: 'easeOut' },
                scale: { duration: 0.42, delay: 0.34, times: [0, 0.25, 0.55, 0.8, 1] },
              }}
              className="inline-flex items-center justify-center"
            >
              <LeatherIcon name="cart" className={dropIconSize} />
            </motion.span>
          </motion.span>
        ) : phase === 'added' ? (
          <motion.span
            key="added"
            initial={prefersReduced ? false : { y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReduced ? undefined : { y: -8, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 inline-flex items-center gap-1.5"
          >
            <motion.span
              initial={prefersReduced ? false : { scale: 0.4, rotate: -20 }}
              animate={{ scale: [0.4, 1.25, 1], rotate: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex"
            >
              <Check className={`${checkSize} text-[#D4A373]`} strokeWidth={2.5} />
            </motion.span>
            <span>{label}</span>
          </motion.span>
        ) : (
          <motion.span
            key={isAdding ? 'adding' : 'idle'}
            initial={prefersReduced ? false : { y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReduced ? undefined : { y: -6, opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="relative z-10 inline-flex items-center gap-1.5"
          >
            <span
              className={`inline-flex transition-transform duration-300 group-hover/btn:translate-x-0.5 ${
                isAdding ? 'animate-pulse' : ''
              }`}
            >
              <LeatherIcon name="cart" className={iconSize} />
            </span>
            <span>{label}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
