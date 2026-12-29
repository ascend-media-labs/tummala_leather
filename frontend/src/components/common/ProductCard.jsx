import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Heart } from 'lucide-react';
import { Badge } from './Card.jsx';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function ProductCard({ product, onWishlistToggle, isWishlisted = false }) {
  const prefersReduced = useReducedMotion();
  const primaryImage = resolveLeatherImage(product);
  const firstVariant = product?.variants?.[0];

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -3 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col border border-beige-200 bg-ivory-50 transition-shadow hover:shadow-card"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-beige-100/60">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product?.images?.[0]?.alt || product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-6 text-center font-serif text-lg text-espresso-700">
            {product?.name || 'Leather Craft'}
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product?.isBestseller && <Badge variant="espresso">Bestseller</Badge>}
          {product?.isFeatured && !product?.isBestseller && <Badge variant="rose">Featured</Badge>}
        </div>

        <div className="absolute right-3 top-3 flex flex-col gap-2">
          {onWishlistToggle && (
            <button
              type="button"
              onClick={() => onWishlistToggle(product)}
              aria-label="Toggle wishlist"
              className="flex h-8 w-8 items-center justify-center bg-ivory-50/90 text-espresso-800 transition-colors hover:bg-ivory-50 hover:text-leather-600"
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-leather-600 text-leather-600' : ''}`} />
            </button>
          )}
          <Link
            to={`/product/${product?.slug || ''}`}
            aria-label={`View ${product?.name}`}
            className="flex h-8 w-8 items-center justify-center bg-beige-100 text-espresso-900 transition-colors hover:bg-leather-600 hover:text-ivory-50"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="flex flex-1 items-end justify-between gap-3 border-t border-beige-200 px-4 py-3.5">
        <div className="min-w-0">
          <Link
            to={`/product/${product?.slug || ''}`}
            className="block truncate font-serif text-base font-semibold text-espresso-900 hover:text-leather-600"
          >
            {product?.name}
          </Link>
          <p className="mt-0.5 truncate text-xs text-espresso-700">
            {product?.leatherMaterial || 'Genuine Leather'}
          </p>
        </div>
        <span className="shrink-0 bg-beige-200/80 px-2.5 py-1 text-xs font-semibold text-espresso-900">
          {formatInr(firstVariant?.sellingPricePaise)}
        </span>
      </div>
    </motion.article>
  );
}
