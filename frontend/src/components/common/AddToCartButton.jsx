import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ShoppingBag } from 'lucide-react';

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
  const [justAdded, setJustAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled || isAdding) return;

    const ok = await onAdd?.(e);
    if (ok) {
      setJustAdded(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        setJustAdded(false);
      }, 1400);
    }
  };

  const isCard = variant === 'card';
  const baseClasses = isCard
    ? 'group/btn relative mt-2 inline-flex w-full items-center justify-center gap-1.5 overflow-hidden border px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] no-underline transition-all duration-300 hover:no-underline disabled:cursor-not-allowed disabled:border-beige-300 disabled:bg-beige-100 disabled:text-espresso-700'
    : 'group/btn relative inline-flex h-12 flex-1 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-sm font-medium transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-60';

  const stateClasses = justAdded
    ? 'border-[#2E4A36] bg-[#243B2B] text-[#F5EFE6] ring-1 ring-[#D4A373]/70 shadow-sm'
    : isCard
      ? 'border-[#4F240B] bg-gradient-to-r from-[#3A1D0E] via-[#4F240B] to-[#3A1D0E] text-[#FBF5EE] hover:border-[#6B3312] hover:from-[#7A3F1C] hover:via-[#9A5226] hover:to-[#6B3312]'
      : 'border-[#4F240B] bg-gradient-to-r from-[#3A1D0E] via-[#4F240B] to-[#3A1D0E] text-[#FBF5EE] hover:from-[#7A3F1C] hover:via-[#9A5226] hover:to-[#6B3312]';

  const iconSize = isCard ? 'h-3.5 w-3.5' : 'h-4 w-4';
  const label = !inStock
    ? outOfStockLabel
    : isAdding
      ? addingLabel
      : justAdded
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
      {/* Satin golden shimmer sweep on successful add */}
      {!prefersReduced && justAdded && (
        <motion.span
          aria-hidden="true"
          initial={{ x: '-120%', opacity: 0.7 }}
          animate={{ x: '140%', opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#D4A373]/40 to-transparent"
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        {justAdded ? (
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
              <Check className={`${iconSize} text-[#D4A373]`} strokeWidth={2.5} />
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
            <ShoppingBag
              className={`${iconSize} transition-transform duration-300 group-hover/btn:-translate-y-0.5 ${
                isAdding ? 'animate-pulse' : ''
              }`}
            />
            <span>{label}</span>
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
