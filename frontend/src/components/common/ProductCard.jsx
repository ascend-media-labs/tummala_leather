import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Heart } from 'lucide-react';
import { Badge } from './Card.jsx';
import { resolveInStyleImage, resolveLeatherImage } from '../../utils/productImageFallback.js';

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function ProductCard({ product, onWishlistToggle, isWishlisted = false }) {
  const copy = useStoreCopy('ProductCard');

  const prefersReduced = useReducedMotion();
  const primaryImage = resolveLeatherImage(product);
  const inStyleImage = product?.images?.[1]?.url || resolveInStyleImage(product);
  const firstVariant = product?.variants?.[0];

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -2 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory-50">
        <Link to={`/product/${product?.slug || ''}`} className="relative block h-full w-full">
          <img
            src={primaryImage}
            alt={product?.images?.[0]?.alt || product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-5 transition-all duration-500 group-hover:scale-105 group-hover:opacity-0"
          />
          <img
            src={inStyleImage}
            alt={`${product?.name?.replace('[DEV SAMPLE] ', '')} in style`}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-espresso-900/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-ivory-50 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
            {copy.inStyle}
          </span>
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product?.isBestseller && <Badge variant="espresso">{copy.bestseller}</Badge>}
          {product?.isFeatured && !product?.isBestseller && (
            <Badge variant="rose">{copy.featured}</Badge>
          )}
        </div>

        {onWishlistToggle && (
          <button
            type="button"
            onClick={() => onWishlistToggle(product)}
            aria-label="Toggle wishlist"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-espresso-900 text-ivory-50 shadow-sm transition-transform hover:scale-105"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-ivory-50 text-ivory-50' : ''}`} />
          </button>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-3 pt-2.5">
        <Link
          to={`/product/${product?.slug || ''}`}
          className="min-w-0 truncate text-xs font-medium uppercase tracking-[0.08em] text-espresso-900 hover:text-leather-600"
        >
          {product?.name?.replace('[DEV SAMPLE] ', '')}
        </Link>
        <span className="shrink-0 text-xs font-semibold text-espresso-900">
          {formatInr(firstVariant?.sellingPricePaise)}
        </span>
      </div>
    </motion.article>
  );
}
