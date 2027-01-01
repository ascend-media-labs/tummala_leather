import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Badge } from './Card.jsx';
import WishlistHeartButton from './WishlistHeartButton.jsx';
import AddToCartButton from './AddToCartButton.jsx';
import { resolveInStyleImage, resolveLeatherImage } from '../../utils/productImageFallback.js';
import { availableUnits, useAddProduct } from '../../features/customer/useAddProduct.js';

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
  const { addProduct, pendingId } = useAddProduct();

  const prefersReduced = useReducedMotion();
  const primaryImage = resolveLeatherImage(product);
  const inStyleImage = product?.images?.[1]?.url || resolveInStyleImage(product);
  const activeVariant =
    (product?.variants || []).find((v) => availableUnits(v) > 0) || product?.variants?.[0];
  const inStock = availableUnits(activeVariant) > 0;
  const isAdding = pendingId === product?._id;

  return (
    <motion.article
      whileHover={prefersReduced ? undefined : { y: -2 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col"
    >
      <div className="relative aspect-square overflow-hidden bg-ivory-50">
        <Link to={`/product/${product?.slug || ''}`} className="relative block h-full w-full">
          <img
            src={primaryImage}
            alt={product?.images?.[0]?.alt || product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-3.5 transition-all duration-500 group-hover:scale-105 group-hover:opacity-0"
          />
          <img
            src={inStyleImage}
            alt={`${product?.name?.replace('[DEV SAMPLE] ', '')} in style`}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-500 group-hover:scale-105 group-hover:opacity-100"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-[#4F240B] bg-gradient-to-br from-[#5A311B] via-[#3A1D0E] to-[#231007] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F7E7D4] opacity-0 shadow-sm outline-dashed outline-1 outline-[#F7E7D4]/65 -outline-offset-[3px] transition-opacity duration-300 group-hover:opacity-100">
            {copy.inStyle}
          </span>
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product?.isBestseller && <Badge variant="leather-dark">{copy.bestseller}</Badge>}
          {product?.isFeatured && !product?.isBestseller && (
            <Badge variant="leather">{copy.featured}</Badge>
          )}
        </div>

        {onWishlistToggle && (
          <div className="absolute right-3 top-3">
            <WishlistHeartButton
              isWishlisted={isWishlisted}
              onClick={() => onWishlistToggle(product)}
              variant="card"
            />
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2 pt-2">
        <Link
          to={`/product/${product?.slug || ''}`}
          className="min-w-0 truncate text-[11px] font-medium uppercase tracking-[0.06em] text-espresso-900 no-underline hover:text-leather-600 hover:no-underline"
        >
          {product?.name?.replace('[DEV SAMPLE] ', '')}
        </Link>
        <span className="shrink-0 text-xs font-semibold text-espresso-900">
          {formatInr(activeVariant?.sellingPricePaise)}
        </span>
      </div>

      <AddToCartButton
        variant="card"
        inStock={inStock}
        isAdding={isAdding}
        onAdd={() => (activeVariant ? addProduct(product, activeVariant, 1) : false)}
      />
    </motion.article>
  );
}
