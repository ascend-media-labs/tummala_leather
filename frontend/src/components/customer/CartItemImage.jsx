import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetProductBySlugQuery } from '../../features/customer/catalogApi.js';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';

export default function CartItemImage({ item, onClose, compact = false, onPreview }) {
  const slug = item.product?.slug || item.productSlug;
  const [failed, setFailed] = useState([]);
  // Older guest carts only stored the product slug and SKU.
  const { currentData } = useGetProductBySlugQuery(slug, {
    skip:
      !slug || Boolean(item.product) || Boolean(item.imageUrl && !failed.includes(item.imageUrl)),
  });
  const product = item.product || currentData?.data?.product;
  const name = product?.name || item.productName || item.variantSku;
  const variant = product?.variants?.find(
    (v) => v.sku?.toUpperCase() === item.variantSku?.toUpperCase()
  );
  const fallback = resolveLeatherImage({ name, slug, category: product?.category });
  const src = [
    variant?.images?.[0]?.url,
    item.imageUrl,
    product?.images?.[0]?.url,
    product?.image?.url,
    product?.imageUrl,
    fallback,
  ].find((url) => url && !failed.includes(url));
  const image = src && (
    <img
      key={src}
      src={src}
      alt={name}
      className="h-full w-full object-contain"
      onError={() => setFailed((previous) => [...previous, src])}
    />
  );
  if (!image) return null;
  if (onPreview) {
    return (
      <button
        type="button"
        aria-label={`Preview ${name}`}
        aria-haspopup="dialog"
        onClick={() => onPreview({ src, name })}
        className="size-12 shrink-0 cursor-zoom-in overflow-hidden rounded-lg bg-stone-100 sm:size-14"
      >
        {image}
      </button>
    );
  }
  const classes =
    'block shrink-0 overflow-hidden rounded-lg bg-stone-100 ' +
    (compact ? 'h-20 w-16' : 'h-24 w-20 sm:h-28 sm:w-24');
  return slug ? (
    <Link to={'/product/' + slug} onClick={onClose} className={classes}>
      {image}
    </Link>
  ) : (
    <span className={classes}>{image}</span>
  );
}
