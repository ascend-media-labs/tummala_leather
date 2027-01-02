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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-b border-beige-200 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-3xl font-semibold text-espresso-900">{copy.savedWishlist}</h1>
            {!isLoading && (
              <span className="inline-flex items-center rounded-full border border-beige-300 bg-[#FAF6F0] px-2.5 py-0.5 text-xs font-semibold text-espresso-800">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-espresso-700">{copy.yourCuratedLeatherPiecesSavedFor}</p>
        </div>
      </div>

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
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 xl:grid-cols-3">
          {items.map((item) => {
            const prod = item.product;
            const firstVariant = prod?.variants?.[0];
            return (
              <Card key={prod._id} className="flex min-w-0 flex-col overflow-hidden">
                <Link
                  to={`/product/${prod.slug}`}
                  className="group block focus-visible:outline-offset-[-3px]"
                >
                  <div className="aspect-square overflow-hidden bg-[#f8f6f2]">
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
                  <h2 className="px-4 pt-4 font-serif text-lg font-semibold text-espresso-900">
                    {prod.name}
                  </h2>
                </Link>
                <div className="flex-1 px-4">
                  <p className="mt-1 text-xs text-espresso-700">{prod.leatherMaterial}</p>
                  <p className="mt-2 text-sm font-semibold text-espresso-900">
                    {formatInr(firstVariant?.sellingPricePaise)}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2 px-4 pb-4">
                  <Button
                    variant="editorial"
                    size="sm"
                    className="flex-1"
                    isLoading={moving}
                    onClick={() => handleMoveToCart(item)}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {copy.moveToBag}
                  </Button>
                  <button
                    type="button"
                    onClick={() => handleRemove(prod._id)}
                    aria-label={`Remove ${prod.name}`}
                    className="rounded-xl border border-beige-200 p-2 text-espresso-700 hover:bg-beige-100 hover:text-pastel-terracotta"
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
