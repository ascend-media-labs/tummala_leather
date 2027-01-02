import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Badge } from './Card.jsx';
import WishlistHeartButton from './WishlistHeartButton.jsx';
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
  const { buyNow, pendingId } = useAddProduct();

  const prefersReduced = useReducedMotion();
  const primaryImage = resolveLeatherImage(product);
  const inStyleImage = product?.images?.[1]?.url || resolveInStyleImage(product);
  const activeVariant =
    (product?.variants || []).find((v) => availableUnits(v) > 0) || product?.variants?.[0];
  const inStock = availableUnits(activeVariant) > 0;
  const isAdding = pendingId === product?._id;

  return (
    <motion.article
      initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      whileHover={
        prefersReduced
          ? undefined
          : { y: -5, transition: { type: 'spring', stiffness: 260, damping: 20 } }
      }
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col rounded-2xl border border-[#E2D0BC] bg-[#FFFDF9] p-2 shadow-[0_8px_22px_-12px_rgba(58,29,14,0.2)] transition-all duration-300 hover:border-[#8C4A22]/70 hover:shadow-[0_18px_36px_-14px_rgba(58,29,14,0.34)]"
    >
      {/* Saddle-stitch inner leathercraft border */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-1.5 z-10 rounded-[13px] border border-dashed border-[#B67A4B]/30 transition-colors duration-300 group-hover:border-[#8C4A22]/55"
      />

      <div className="relative aspect-square overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_40%,#FFFDF9_0%,#F6EBDC_100%)]">
        <Link to={`/product/${product?.slug || ''}`} className="relative block h-full w-full">
          <img
            src={primaryImage}
            alt={product?.images?.[0]?.alt || product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-contain p-3.5 drop-shadow-[0_10px_14px_rgba(58,29,14,0.12)] transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-0"
          />
          <img
            src={inStyleImage}
            alt={`${product?.name?.replace('[DEV SAMPLE] ', '')} in style`}
            loading="lazy"
            decoding="async"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-all duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
          />
          {/* Subtle warm leather sheen sweep on hover */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-amber-100/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
          />
          <span className="pointer-events-none absolute bottom-3 left-3 translate-y-1 rounded-full border border-[#4F240B] bg-gradient-to-br from-[#5A311B] via-[#3A1D0E] to-[#231007] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#F7E7D4] opacity-0 shadow-sm outline-dashed outline-1 outline-[#F7E7D4]/65 -outline-offset-[3px] transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            {copy.inStyle}
          </span>
        </Link>

        {/* Antique brass corner rivet accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[#F3D59B] to-[#8A5622] opacity-75 shadow-xs"
        />

        <div className="absolute left-2.5 top-2.5 z-20 flex flex-wrap gap-1.5">
          {product?.isBestseller && <Badge variant="leather-dark">{copy.bestseller}</Badge>}
          {product?.isFeatured && !product?.isBestseller && (
            <Badge variant="leather">{copy.featured}</Badge>
          )}
        </div>

        {onWishlistToggle && (
          <div className="absolute right-2.5 top-2.5 z-20">
            <WishlistHeartButton
              isWishlisted={isWishlisted}
              onClick={() => onWishlistToggle(product)}
              variant="card"
            />
          </div>
        )}
      </div>

      <div className="flex items-baseline justify-between gap-2 px-1 pt-2.5">
        <Link
          to={`/product/${product?.slug || ''}`}
          className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-espresso-900 no-underline transition-colors group-hover:text-leather-600 hover:no-underline"
        >
          {product?.name?.replace('[DEV SAMPLE] ', '')}
        </Link>
        <span className="shrink-0 text-xs font-bold text-espresso-900">
          {formatInr(activeVariant?.sellingPricePaise)}
        </span>
      </div>

      <div className="px-0.5 pb-0.5">
        <button
          type="button"
          disabled={!inStock || isAdding}
          onClick={() => buyNow(product, activeVariant)}
          className="mt-2 flex h-9 w-full items-center justify-center bg-[#4F240B] px-2 text-[10px] font-medium uppercase tracking-[0.12em] text-[#FBF5EE] transition-colors hover:bg-[#7A3F1C] disabled:bg-beige-100 disabled:text-espresso-700"
        >
          {inStock ? copy.buyNow : copy.outOfStock}
        </button>
      </div>
    </motion.article>
  );
}
