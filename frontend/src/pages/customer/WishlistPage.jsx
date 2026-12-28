import { Link } from 'react-router-dom';
import { ShoppingBag, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <SeoHead title="My Wishlist — Tummala Group" />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Wishlist' }]} />

      <div className="mt-4 border-b border-beige-200 pb-5">
        <h1 className="text-3xl font-semibold text-espresso-900">Saved Wishlist</h1>
        <p className="mt-1 text-sm text-espresso-700">
          Your curated leather pieces saved for later.
        </p>
      </div>

      {isLoading ? (
        <p className="py-12 text-center text-sm text-espresso-700">Loading wishlist...</p>
      ) : items.length === 0 ? (
        <div className="py-14">
          <EmptyState
            title="Your wishlist is empty"
            description="Tap the heart icon on any leather piece to save it here."
            action={
              <Link to="/shop">
                <Button variant="editorial">Explore Collection</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const prod = item.product;
            const firstVariant = prod?.variants?.[0];
            return (
              <Card key={prod._id} className="flex flex-col justify-between p-5">
                <div>
                  <Link
                    to={`/product/${prod.slug}`}
                    className="font-serif text-lg font-semibold text-espresso-900 hover:text-leather-600"
                  >
                    {prod.name}
                  </Link>
                  <p className="mt-1 text-xs text-espresso-700">{prod.leatherMaterial}</p>
                  <p className="mt-2 text-sm font-semibold text-espresso-900">
                    {formatInr(firstVariant?.sellingPricePaise)}
                  </p>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <Button
                    variant="editorial"
                    size="sm"
                    className="flex-1"
                    isLoading={moving}
                    onClick={() => handleMoveToCart(item)}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Move to Bag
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
