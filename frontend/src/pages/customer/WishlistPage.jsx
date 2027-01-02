import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Button } from '../../components/common/index.js';
import { EmptyState } from '../../components/FeedbackStates.jsx';
import {
  useGetWishlistQuery,
  useMoveWishlistToCartMutation,
  useRemoveWishlistItemMutation,
} from '../../features/customer/catalogApi.js';

function formatInr(paise) {
  if (typeof paise !== 'number') return '₹—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export default function WishlistPage() {
  const copy = useStoreCopy('Wishlist');

  const { data, isLoading } = useGetWishlistQuery();
  const [removeItem] = useRemoveWishlistItemMutation();
  const [moveToCart, { isLoading: moving }] = useMoveWishlistToCartMutation();

  const items = data?.data?.items || [];

  const handleRemove = async (productId) => {
    try {
      await removeItem(productId).unwrap();
      toast.success('Removed from wishlist');
    } catch {
      toast.error('Unable to remove item');
    }
  };

  const handleMoveToCart = async (item) => {
    try {
      await moveToCart({
        productId: item.product._id,
        variantSku: item.variantSku,
      }).unwrap();
      toast.success('Moved to your shopping bag');
    } catch (err) {
      toast.error(err?.data?.message || 'Unable to move item to bag');
    }
  };

  return (
    <div>
      <SeoHead title="My Wishlist — Tummala Group" />

      <h1 className="sr-only">{copy.wishlist}</h1>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">{copy.loadingWishlist}</p>
      ) : items.length === 0 ? (
        <div className="py-6">
          <EmptyState
            title={copy.yourWishlistIsEmpty}
            description={copy.tapTheHeartIconOnAny}
            action={
              <Link to="/shop">
                <Button variant="editorial">{copy.exploreCollection}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="account-list">
          {items.map((item) => {
            const prod = item.product;
            const firstVariant = prod?.variants?.[0];
            return (
              <article
                key={prod._id}
                className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:gap-x-5"
              >
                <Link to={`/product/${prod.slug}`} className="group row-span-2 self-start">
                  <div className="aspect-square overflow-hidden rounded-xl bg-[#f8f6f2]">
                    <img
                      src={resolveLeatherImage(prod)}
                      alt={prod.images?.[0]?.alt || prod.name}
                      loading="lazy"
                      decoding="async"
                      onError={({ currentTarget }) => {
                        const fallback = resolveLeatherImage({ slug: prod.slug, name: prod.name });
                        if (currentTarget.getAttribute('src') !== fallback)
                          currentTarget.src = fallback;
                      }}
                      className="h-full w-full object-contain motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                    />
                  </div>
                </Link>
                <div className="min-w-0 sm:row-span-2">
                  <h2 className="text-sm font-semibold sm:text-base">
                    <Link to={`/product/${prod.slug}`} className="hover:underline">
                      {prod.name}
                    </Link>
                  </h2>
                  <p className="mt-1 text-left text-xs text-espresso-700 [overflow-wrap:anywhere]">
                    {prod.leatherMaterial}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold text-espresso-900">
                    {formatInr(firstVariant?.sellingPricePaise)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:row-span-2">
                  <Button
                    variant="editorial"
                    size="sm"
                    className="min-h-9 rounded-full! px-3! text-[11px]! tracking-normal!"
                    isLoading={moving}
                    onClick={() => handleMoveToCart(item)}
                  >
                    <ShoppingBag className="hidden h-3.5 w-3.5 xl:block" />
                    {copy.moveToBag}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleRemove(prod._id)}
                    aria-label={`Remove ${prod.name}`}
                    className="rounded-full p-2.5 text-espresso-700 hover:bg-beige-100 hover:text-pastel-terracotta"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
