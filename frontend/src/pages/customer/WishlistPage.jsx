import { useStoreCopy } from '../../features/customer/useStoreCopy.js';
import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { resolveLeatherImage } from '../../utils/productImageFallback.js';
import SeoHead from '../../components/common/SeoHead.jsx';
import { Breadcrumbs, Button, Card } from '../../components/common/index.js';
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
    <div className="py-8">
      <SeoHead title="My Wishlist — Tummala Group" />
      <Breadcrumbs items={[{ label: copy.home, to: '/' }, { label: copy.wishlist }]} />

      <h1 className="sr-only">{copy.wishlist}</h1>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">{copy.loadingWishlist}</p>
      ) : items.length === 0 ? (
        <div className="py-14">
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
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const prod = item.product;
            const firstVariant = prod?.variants?.[0];
            return (
              <Card key={prod._id} className="relative flex w-full min-w-0 max-w-56 flex-col overflow-hidden">
                <Link
                  to={`/product/${prod.slug}`}
                  className="group block focus-visible:outline-offset-[-3px]"
                >
                  <div className="aspect-[5/4] overflow-hidden bg-[#f8f6f2]">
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
                  <h2 className="px-2.5 pt-2.5 text-sm font-semibold leading-snug text-espresso-900 [overflow-wrap:anywhere] sm:px-3">
                    {prod.name}
                  </h2>
                </Link>
                <div className="flex-1 px-2.5 sm:px-3">
                  <p className="mt-1 text-left text-xs text-espresso-700 [overflow-wrap:anywhere]">{prod.leatherMaterial}</p>
                  <p className="mt-1.5 text-sm font-semibold text-espresso-900">
                    {formatInr(firstVariant?.sellingPricePaise)}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-1.5 px-2.5 pb-2.5 sm:px-3 sm:pb-3">
                  <Button
                    variant="editorial"
                    size="sm"
                    className="min-h-9 min-w-0 flex-1 gap-1! px-1! text-[11px]! tracking-normal!"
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
                    className="absolute right-1 top-1 rounded-full bg-white/95 p-2.5 text-espresso-700 hover:bg-beige-100 hover:text-pastel-terracotta sm:static sm:bg-stone-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
